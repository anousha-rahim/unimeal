const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const auth = require("../middleware/auth");
const { findAccessiblePlan, planAccessSql } = require("../db/access");

// All shopping list routes require login
router.use(auth);

// ==========================================
// POST /api/shopping-lists/generate/:mealPlanId
// Generate a shopping list from a meal plan
// This is the key feature - it aggregates all
// ingredients from all recipes in the plan
// ==========================================
router.post("/generate/:mealPlanId", async (req, res) => {
  try {
    const { mealPlanId } = req.params;

    // Verify the plan is this user's own, or their group's shared plan (SEC-3, GRP-2)
    const plan = await findAccessiblePlan(mealPlanId, req.user.id);
    if (!plan) {
      return res.status(404).json({ error: "Meal plan not found." });
    }

    // Delete existing shopping list for this plan (regenerate)
    await pool.query("DELETE FROM shopping_lists WHERE meal_plan_id = $1", [mealPlanId]);

    // Get all ingredients from all recipes in this meal plan
    // This query aggregates quantities for the same ingredient
    const ingredientsResult = await pool.query(
      `SELECT
         ri.ingredient_id,
         i.name,
         i.category,
         i.price_per_unit,
         ri.unit,
         SUM(ri.quantity) as total_quantity
       FROM meal_plan_entries mpe
       JOIN recipe_ingredients ri ON mpe.recipe_id = ri.recipe_id
       JOIN ingredients i ON ri.ingredient_id = i.id
       WHERE mpe.meal_plan_id = $1
       GROUP BY ri.ingredient_id, i.name, i.category, i.price_per_unit, ri.unit
       ORDER BY i.category, i.name`,
      [mealPlanId]
    );

    if (ingredientsResult.rows.length === 0) {
      return res.status(400).json({ error: "No recipes in this meal plan yet." });
    }

    // Calculate estimated total cost
    // For g/ml: price_per_unit is per 100g/ml, so cost = (quantity / 100) * price
    // For each: price_per_unit is per item, so cost = quantity * price
    let estimatedTotal = 0;
    ingredientsResult.rows.forEach((item) => {
      if (item.price_per_unit) {
        const cost = item.unit === "each"
          ? item.total_quantity * item.price_per_unit
          : (item.total_quantity / 100) * item.price_per_unit;
        estimatedTotal += cost;
      }
    });

    // Create the shopping list
    const listResult = await pool.query(
      "INSERT INTO shopping_lists (meal_plan_id, estimated_total) VALUES ($1, $2) RETURNING *",
      [mealPlanId, Math.round(estimatedTotal * 100) / 100]
    );

    const shoppingList = listResult.rows[0];

    // Insert all the items
    for (const item of ingredientsResult.rows) {
      const estimatedCost = item.price_per_unit
        ? Math.round(
            (item.unit === "each"
              ? item.total_quantity * item.price_per_unit
              : (item.total_quantity / 100) * item.price_per_unit) * 100
          ) / 100
        : null;

      await pool.query(
        `INSERT INTO shopping_list_items (shopping_list_id, ingredient_id, total_quantity, unit, estimated_cost)
         VALUES ($1, $2, $3, $4, $5)`,
        [shoppingList.id, item.ingredient_id, item.total_quantity, item.unit, estimatedCost]
      );
    }

    res.status(201).json({ message: "Shopping list generated.", shopping_list_id: shoppingList.id });
  } catch (err) {
    console.error("Generate shopping list error:", err.message);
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

    // Verify the plan is this user's own, or their group's shared plan (SEC-3, GRP-2)
    const plan = await findAccessiblePlan(mealPlanId, req.user.id);
    if (!plan) {
      return res.status(404).json({ error: "Meal plan not found." });
    }

    // Get the shopping list
    const listResult = await pool.query(
      "SELECT * FROM shopping_lists WHERE meal_plan_id = $1",
      [mealPlanId]
    );

    if (listResult.rows.length === 0) {
      return res.status(404).json({ error: "No shopping list generated yet. Generate one first." });
    }

    const list = listResult.rows[0];

    // Get all items grouped by category
    const itemsResult = await pool.query(
      `SELECT sli.*, i.name, i.category
       FROM shopping_list_items sli
       JOIN ingredients i ON sli.ingredient_id = i.id
       WHERE sli.shopping_list_id = $1
       ORDER BY i.category, i.name`,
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

    res.json(list);
  } catch (err) {
    console.error("Get shopping list error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// PATCH /api/shopping-lists/items/:itemId/check
// Toggle an item as checked/unchecked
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

module.exports = router;


// ==========================================
// POST /api/shopping-lists/generate-for-recipe/:recipeId
// Generate a shopping list for a single recipe
// ==========================================
router.post("/generate-for-recipe/:recipeId", async (req, res) => {
  try {
    const { recipeId } = req.params;

    const ingredientsResult = await pool.query(
      `SELECT
         i.name,
         i.category,
         i.price_per_unit,
         ri.unit,
         ri.quantity as total_quantity
       FROM recipe_ingredients ri
       JOIN ingredients i ON ri.ingredient_id = i.id
       WHERE ri.recipe_id = $1
       ORDER BY i.category, i.name`,
      [recipeId]
    );

    if (ingredientsResult.rows.length === 0) {
      return res.status(404).json({ error: "Recipe not found or has no ingredients." });
    }

    let estimatedTotal = 0;
    const items = ingredientsResult.rows.map(item => {
      let estimatedCost = null;
      if (item.price_per_unit) {
        estimatedCost = item.unit === "each"
          ? Math.round(item.total_quantity * item.price_per_unit * 100) / 100
          : Math.round((item.total_quantity / 100) * item.price_per_unit * 100) / 100;
        estimatedTotal += estimatedCost;
      }
      return {
        id: Math.random(),
        name: item.name,
        category: item.category || "other",
        unit: item.unit,
        total_quantity: item.total_quantity,
        estimated_cost: estimatedCost,
        is_checked: false,
      };
    });

    res.json({
      items,
      estimated_total: Math.round(estimatedTotal * 100) / 100,
    });
  } catch (err) {
    console.error("Generate recipe shopping list error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});
