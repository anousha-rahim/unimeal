const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const auth = require("../middleware/auth");
const { findAccessiblePlan, planAccessSql } = require("../db/access");

// All shopping list routes require login
router.use(auth);

const {
  round2, portionsFor, ensureList, recomputeTotal, applyLines, planLines,
} = require("../db/shoppingSync");
const addIngredientLines = (listId, rows) => applyLines(listId, rows, 1);

// ==========================================
// POST /api/shopping-lists/generate/:mealPlanId
// SHP-1: build the list from the week's plan, replacing any old list.
// Each planned (non-mess) meal adds one serving per person (MES-2).
// ==========================================
router.post("/generate/:mealPlanId", async (req, res) => {
  try {
    const { mealPlanId } = req.params;

    // Verify the plan is this user's own, or their group's shared plan (SEC-3, GRP-2)
    const plan = await findAccessiblePlan(mealPlanId, req.user.id);
    if (!plan) {
      return res.status(404).json({ error: "Meal plan not found." });
    }
    const portions = await portionsFor(plan);

    const ingredientsResult = { rows: await planLines(mealPlanId, portions) };

    if (ingredientsResult.rows.length === 0) {
      return res.status(400).json({ error: "No recipes in this meal plan yet." });
    }

    // Regenerate: the old list (and its items) is replaced
    await pool.query("DELETE FROM shopping_lists WHERE meal_plan_id = $1", [mealPlanId]);
    const list = await ensureList(mealPlanId);
    await addIngredientLines(list.id, ingredientsResult.rows);
    await recomputeTotal(list.id);

    res.status(201).json({ message: "Shopping list generated.", shopping_list_id: list.id });
  } catch (err) {
    console.error("Generate shopping list error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// PATCH /api/shopping-lists/items/:itemId/check
// SHP-5: toggle an item as checked/unchecked
// ==========================================
router.patch("/items/:itemId/check", async (req, res) => {
  try {
    const { itemId } = req.params;

    // SEC-3: only toggle items on this user's list, or their group's shared list
    const result = await pool.query(
      `UPDATE shopping_list_items sli
          SET is_checked = NOT sli.is_checked
         FROM shopping_lists sl
         JOIN meal_plans mp ON mp.id = sl.meal_plan_id
        WHERE sli.id = $1
          AND sli.shopping_list_id = sl.id
          AND ${planAccessSql(2)}
        RETURNING sli.*`,
      [itemId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Item not found." });
    }

    res.json({ message: "Item updated.", item: result.rows[0] });
  } catch (err) {
    console.error("Check item error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// GET /api/shopping-lists/:mealPlanId
// Get the shopping list for a meal plan
// ==========================================
router.get("/:mealPlanId", async (req, res) => {
  try {
    const { mealPlanId } = req.params;

    const plan = await findAccessiblePlan(mealPlanId, req.user.id);
    if (!plan) {
      return res.status(404).json({ error: "Meal plan not found." });
    }

    const listResult = await pool.query(
      "SELECT * FROM shopping_lists WHERE meal_plan_id = $1",
      [mealPlanId]
    );

    if (listResult.rows.length === 0) {
      return res.status(404).json({ error: "No shopping list generated yet. Generate one first." });
    }

    const list = listResult.rows[0];

    const itemsResult = await pool.query(
      `SELECT sli.*, COALESCE(i.name, sli.custom_name) AS name,
              CASE WHEN sli.ingredient_id IS NULL THEN 'custom' ELSE i.category END AS category
         FROM shopping_list_items sli
         LEFT JOIN ingredients i ON sli.ingredient_id = i.id
        WHERE sli.shopping_list_id = $1
        ORDER BY category, name`,
      [list.id]
    );

    list.items = itemsResult.rows;

    // DAT-5: show the total as an estimate with the date prices last changed
    const pricesResult = await pool.query(
      `SELECT TO_CHAR(MAX(i.price_updated_at), 'YYYY-MM-DD') AS prices_updated_at
         FROM shopping_list_items sli JOIN ingredients i ON i.id = sli.ingredient_id
        WHERE sli.shopping_list_id = $1`,
      [list.id]
    );
    list.prices_updated_at = pricesResult.rows[0].prices_updated_at;
    list.portions = await portionsFor(plan);

    res.json(list);
  } catch (err) {
    console.error("Get shopping list error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// DELETE /api/shopping-lists/:mealPlanId
// SHP-7: clear the list (the page offers Undo before calling this)
// ==========================================
router.delete("/:mealPlanId", async (req, res) => {
  try {
    const plan = await findAccessiblePlan(req.params.mealPlanId, req.user.id);
    if (!plan) return res.status(404).json({ error: "Meal plan not found." });
    await pool.query("DELETE FROM shopping_lists WHERE meal_plan_id = $1", [plan.id]);
    res.json({ message: "Shopping list cleared." });
  } catch (err) {
    console.error("Clear shopping list error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// POST /api/shopping-lists/:mealPlanId/recipes   { recipe_ids: [..] }
// SHP-6: add the ingredients of selected recipes (one serving per
// person each, like a planned meal), merged into the list
// ==========================================
router.post("/:mealPlanId/recipes", async (req, res) => {
  try {
    const plan = await findAccessiblePlan(req.params.mealPlanId, req.user.id);
    if (!plan) return res.status(404).json({ error: "Meal plan not found." });

    const ids = (Array.isArray(req.body.recipe_ids) ? req.body.recipe_ids : [])
      .map((x) => parseInt(x, 10)).filter(Number.isInteger);
    if (!ids.length) return res.status(400).json({ error: "Select at least one recipe." });

    const portions = await portionsFor(plan);
    // unnest keeps a recipe picked twice as two servings
    const rows = await pool.query(
      `SELECT ri.ingredient_id, i.price_per_unit, ri.unit,
              SUM(ri.quantity * $2::numeric / GREATEST(r.servings, 1)) AS total_quantity
         FROM unnest($1::int[]) AS picked(recipe_id)
         JOIN recipes r             ON r.id = picked.recipe_id
         JOIN recipe_ingredients ri ON ri.recipe_id = r.id
         JOIN ingredients i         ON i.id = ri.ingredient_id
        GROUP BY ri.ingredient_id, i.price_per_unit, ri.unit`,
      [ids, portions]
    );
    if (!rows.rows.length) return res.status(400).json({ error: "Those recipes have no ingredients listed." });

    const list = await ensureList(plan.id);
    await addIngredientLines(list.id, rows.rows);
    await recomputeTotal(list.id);
    res.status(201).json({ message: "Ingredients added.", shopping_list_id: list.id });
  } catch (err) {
    console.error("Add recipes to list error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// POST /api/shopping-lists/:mealPlanId/custom   { items: [{ name, quantity, price }] }
// SHP-6: custom items with optional quantity and price
// ==========================================
router.post("/:mealPlanId/custom", async (req, res) => {
  try {
    const plan = await findAccessiblePlan(req.params.mealPlanId, req.user.id);
    if (!plan) return res.status(404).json({ error: "Meal plan not found." });

    const items = (Array.isArray(req.body.items) ? req.body.items : [])
      .map((it) => ({
        name: String(it?.name || "").trim().slice(0, 100),
        quantity: it?.quantity == null ? "" : String(it.quantity).trim().slice(0, 50),
        price: it?.price === "" || it?.price == null ? null : Number(it.price),
      }))
      .filter((it) => it.name);
    if (!items.length) return res.status(400).json({ error: "Add at least one item name." });
    if (items.some((it) => it.price != null && (!Number.isFinite(it.price) || it.price < 0))) {
      return res.status(400).json({ error: "Prices must be numbers of 0 or more." });
    }

    const list = await ensureList(plan.id);
    for (const it of items) {
      await pool.query(
        `INSERT INTO shopping_list_items (shopping_list_id, custom_name, custom_quantity, estimated_cost)
         VALUES ($1, $2, $3, $4)`,
        [list.id, it.name, it.quantity || null, it.price == null ? null : round2(it.price)]
      );
    }
    await recomputeTotal(list.id);
    res.status(201).json({ message: "Items added.", shopping_list_id: list.id });
  } catch (err) {
    console.error("Add custom items error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

module.exports = router;
