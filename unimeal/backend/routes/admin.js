const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const auth = require("../middleware/auth");
const { requireMaintainer } = require("../db/access");

// SRS 4.6: PKR price database. Every route here is for data maintainers only (DAT-2).
router.use(auth, requireMaintainer);

const CATEGORIES = ["produce", "meat", "dairy", "pantry", "frozen", "other"];
const UNITS = ["g", "ml", "each"];

async function staleDays() {
  const r = await pool.query("SELECT value FROM app_settings WHERE key = 'stale_price_days'");
  return parseInt(r.rows[0]?.value || "30", 10);
}

async function maintainerName(userId) {
  const r = await pool.query("SELECT display_name FROM users WHERE id = $1", [userId]);
  return r.rows[0]?.display_name || "Data maintainer";
}

// DAT-3: recompute cost per serving for team recipes that use these ingredients.
// Recipes added by students keep the cost their author entered.
async function recomputeTeamRecipeCosts(ingredientId) {
  const result = await pool.query(
    `UPDATE recipes r
        SET cost_per_serving = c.per_serving
       FROM (
         SELECT ri.recipe_id,
                ROUND(SUM(CASE WHEN i.unit = 'each' THEN ri.quantity * i.price_per_unit
                               ELSE ri.quantity / 100.0 * i.price_per_unit END)
                      / NULLIF(MAX(rec.servings), 0)) AS per_serving
           FROM recipe_ingredients ri
           JOIN ingredients i ON i.id = ri.ingredient_id
           JOIN recipes rec   ON rec.id = ri.recipe_id
          WHERE rec.created_by IS NULL
            AND ri.recipe_id IN (SELECT recipe_id FROM recipe_ingredients WHERE ingredient_id = $1)
          GROUP BY ri.recipe_id
       ) c
      WHERE r.id = c.recipe_id AND c.per_serving IS NOT NULL
      RETURNING r.id`,
    [ingredientId]
  );
  return result.rowCount;
}

// ==========================================
// GET /api/admin/ingredients
// Price list with stale prices flagged (DAT-4)
// ==========================================
router.get("/ingredients", async (req, res) => {
  try {
    const days = await staleDays();
    const result = await pool.query(
      `SELECT id, name, category, unit, price_per_unit, verified_by,
              TO_CHAR(price_updated_at, 'YYYY-MM-DD') AS price_updated_at,
              (CURRENT_DATE - price_updated_at) AS age_days,
              (CURRENT_DATE - price_updated_at) > $1 AS is_stale,
              (verified_by IS NULL OR verified_by LIKE 'Seed estimate%') AS is_unverified,
              (SELECT COUNT(*) FROM recipe_ingredients ri WHERE ri.ingredient_id = ingredients.id)::int AS recipe_count
         FROM ingredients
        ORDER BY category, name`,
      [days]
    );
    res.json({ stale_price_days: days, ingredients: result.rows });
  } catch (err) {
    console.error("Admin list ingredients error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// POST /api/admin/ingredients
// Add an ingredient with a dated, verified price (DAT-1)
// ==========================================
router.post("/ingredients", async (req, res) => {
  try {
    const { name, category, unit, price_per_unit } = req.body;
    const price = parseFloat(price_per_unit);
    if (!name || !String(name).trim()) return res.status(400).json({ error: "Name is required." });
    if (!CATEGORIES.includes(category)) return res.status(400).json({ error: "Choose a valid category." });
    if (!UNITS.includes(unit)) return res.status(400).json({ error: "Unit must be g, ml or each." });
    if (!(price > 0)) return res.status(400).json({ error: "Enter a price above zero." });

    const exists = await pool.query("SELECT id FROM ingredients WHERE LOWER(name) = LOWER($1)", [name.trim()]);
    if (exists.rows.length) return res.status(400).json({ error: "An ingredient with this name already exists." });

    const result = await pool.query(
      `INSERT INTO ingredients (name, category, unit, price_per_unit, price_updated_at, verified_by)
       VALUES ($1, $2, $3, $4, CURRENT_DATE, $5) RETURNING *`,
      [name.trim().toLowerCase(), category, unit, price, await maintainerName(req.user.id)]
    );
    res.status(201).json({ message: "Ingredient added.", ingredient: result.rows[0] });
  } catch (err) {
    console.error("Admin add ingredient error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// PATCH /api/admin/ingredients/:id
// Update a price. Saves today's date and the maintainer's name (DAT-1),
// then recomputes team recipe costs (DAT-3).
// ==========================================
router.patch("/ingredients/:id", async (req, res) => {
  try {
    const price = parseFloat(req.body.price_per_unit);
    if (!(price > 0)) return res.status(400).json({ error: "Enter a price above zero." });

    const result = await pool.query(
      `UPDATE ingredients
          SET price_per_unit = $1, price_updated_at = CURRENT_DATE, verified_by = $2
        WHERE id = $3 RETURNING *`,
      [price, await maintainerName(req.user.id), req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: "Ingredient not found." });

    const recipesUpdated = await recomputeTeamRecipeCosts(req.params.id);
    res.json({ message: "Price saved.", ingredient: result.rows[0], recipes_updated: recipesUpdated });
  } catch (err) {
    console.error("Admin update price error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// POST /api/admin/ingredients/:id/verify
// Confirm the current price is still right: re-dates it and records who checked it.
// ==========================================
router.post("/ingredients/:id/verify", async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE ingredients SET price_updated_at = CURRENT_DATE, verified_by = $1
        WHERE id = $2 RETURNING *`,
      [await maintainerName(req.user.id), req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: "Ingredient not found." });
    res.json({ message: "Price verified.", ingredient: result.rows[0] });
  } catch (err) {
    console.error("Admin verify price error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// GET /api/admin/overview
// Maintainer console home: what needs attention in the price database (DAT-4)
// and what has changed recently (DAT-1).
// ==========================================
router.get("/overview", async (req, res) => {
  try {
    const days = await staleDays();
    const UNVERIFIED = "(i.verified_by IS NULL OR i.verified_by LIKE 'Seed estimate%')";
    const [counts, recipes, users, recent, oldest] = await Promise.all([
      pool.query(
        `SELECT COUNT(*)::int AS ingredients,
                COUNT(*) FILTER (WHERE CURRENT_DATE - i.price_updated_at > $1)::int AS stale,
                COUNT(*) FILTER (WHERE ${UNVERIFIED})::int AS unverified
           FROM ingredients i`, [days]),
      pool.query(
        `SELECT COUNT(*) FILTER (WHERE r.created_by IS NULL)::int AS team,
                COUNT(*) FILTER (WHERE r.created_by IS NOT NULL)::int AS student,
                COUNT(*) FILTER (WHERE r.created_by IS NULL AND EXISTS (
                   SELECT 1 FROM recipe_ingredients ri JOIN ingredients i ON i.id = ri.ingredient_id
                    WHERE ri.recipe_id = r.id AND (CURRENT_DATE - i.price_updated_at > $1 OR ${UNVERIFIED})))::int AS team_needing_check
           FROM recipes r`, [days]),
      pool.query(`SELECT COUNT(*) FILTER (WHERE role = 'maintainer')::int AS maintainers,
                         COUNT(*) FILTER (WHERE role IS DISTINCT FROM 'maintainer')::int AS students
                    FROM users`),
      pool.query(
        `SELECT i.id, i.name, i.unit, i.price_per_unit, i.verified_by,
                TO_CHAR(i.price_updated_at, 'YYYY-MM-DD') AS price_updated_at
           FROM ingredients i
          WHERE NOT ${UNVERIFIED}
          ORDER BY i.price_updated_at DESC, i.id DESC
          LIMIT 6`),
      pool.query(
        `SELECT i.id, i.name, i.unit, i.price_per_unit, (CURRENT_DATE - i.price_updated_at) AS age_days,
                (SELECT COUNT(*) FROM recipe_ingredients ri WHERE ri.ingredient_id = i.id)::int AS recipe_count
           FROM ingredients i
          WHERE ${UNVERIFIED} OR CURRENT_DATE - i.price_updated_at > $1
          ORDER BY recipe_count DESC, i.price_updated_at ASC
          LIMIT 6`, [days]),
    ]);
    res.json({
      stale_price_days: days,
      ingredients: counts.rows[0],
      recipes: recipes.rows[0],
      users: users.rows[0],
      recent_updates: recent.rows,
      check_next: oldest.rows,
    });
  } catch (err) {
    console.error("Admin overview error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// GET /api/admin/recipes
// Team recipes with how trustworthy their cost is: how many of their
// ingredients have out-of-date or unverified prices (DAT-2, DAT-3).
// ==========================================
router.get("/recipes", async (req, res) => {
  try {
    const days = await staleDays();
    const result = await pool.query(
      `SELECT r.id, r.title, r.cuisine, r.servings, r.cost_per_serving, r.image_url,
              COUNT(ri.id)::int AS ingredient_count,
              COUNT(ri.id) FILTER (WHERE CURRENT_DATE - i.price_updated_at > $1)::int AS stale_count,
              COUNT(ri.id) FILTER (WHERE i.verified_by IS NULL OR i.verified_by LIKE 'Seed estimate%')::int AS unverified_count,
              TO_CHAR(MIN(i.price_updated_at), 'YYYY-MM-DD') AS oldest_price
         FROM recipes r
         LEFT JOIN recipe_ingredients ri ON ri.recipe_id = r.id
         LEFT JOIN ingredients i ON i.id = ri.ingredient_id
        WHERE r.created_by IS NULL
        GROUP BY r.id
        ORDER BY r.title`,
      [days]
    );
    res.json({ stale_price_days: days, recipes: result.rows });
  } catch (err) {
    console.error("Admin list recipes error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

module.exports = router;
