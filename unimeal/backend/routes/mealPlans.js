const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const auth = require("../middleware/auth");
const { findAccessiblePlan } = require("../db/access");
const { syncSlotChange } = require("../db/shoppingSync");

// All meal plan routes require login
router.use(auth);

// ==========================================
// POST /api/meal-plans
// Create a new meal plan for a specific week
// ==========================================
router.post("/", async (req, res) => {
  try {
    const { week_start } = req.body; // expects "2026-02-23" (a Monday)

    // Check if a plan already exists for this week
    const existing = await pool.query(
      "SELECT * FROM meal_plans WHERE user_id = $1 AND week_start = $2",
      [req.user.id, week_start]
    );

    if (existing.rows.length > 0) {
      return res.json({ message: "Plan already exists for this week.", meal_plan: existing.rows[0] });
    }

    const result = await pool.query(
      "INSERT INTO meal_plans (user_id, week_start) VALUES ($1, $2) RETURNING *",
      [req.user.id, week_start]
    );

    res.status(201).json({ message: "Meal plan created.", meal_plan: result.rows[0] });
  } catch (err) {
    console.error("Create meal plan error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// GET /api/meal-plans/:week_start
// Get a meal plan with all its entries
// ==========================================
router.get("/:week_start", async (req, res) => {
  try {
    const { week_start } = req.params;

    // Get the meal plan
    const planResult = await pool.query(
      "SELECT * FROM meal_plans WHERE user_id = $1 AND week_start = $2",
      [req.user.id, week_start]
    );

    if (planResult.rows.length === 0) {
      return res.status(404).json({ error: "No meal plan found for this week." });
    }

    const plan = planResult.rows[0];

    // Get all entries with recipe details (mess meals have no recipe: MES-1)
    const entriesResult = await pool.query(
      `SELECT mpe.id, mpe.day_of_week, mpe.meal_slot, mpe.is_mess,
              r.id as recipe_id, r.title, r.cost_per_serving, r.prep_time, r.difficulty, r.image_url
       FROM meal_plan_entries mpe
       LEFT JOIN recipes r ON mpe.recipe_id = r.id
       WHERE mpe.meal_plan_id = $1
       ORDER BY
         CASE mpe.day_of_week
           WHEN 'monday' THEN 1 WHEN 'tuesday' THEN 2 WHEN 'wednesday' THEN 3
           WHEN 'thursday' THEN 4 WHEN 'friday' THEN 5 WHEN 'saturday' THEN 6 WHEN 'sunday' THEN 7
         END,
         CASE mpe.meal_slot
           WHEN 'breakfast' THEN 1 WHEN 'lunch' THEN 2 WHEN 'dinner' THEN 3
         END`,
      [plan.id]
    );

    // Weekly total in PKR; mess meals are not counted (MES-2)
    const totalCost = entriesResult.rows
      .filter(entry => !entry.is_mess)
      .reduce((sum, entry) => sum + parseFloat(entry.cost_per_serving || 0), 0);

    // DAT-5: totals are estimates, shown with the date prices last changed
    const pricesResult = await pool.query(
      "SELECT TO_CHAR(MAX(price_updated_at), 'YYYY-MM-DD') AS prices_updated_at FROM ingredients"
    );

    res.json({
      ...plan,
      entries: entriesResult.rows,
      total_cost: Math.round(totalCost),
      prices_updated_at: pricesResult.rows[0].prices_updated_at,
    });
  } catch (err) {
    console.error("Get meal plan error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// POST /api/meal-plans/:id/entries
// Add a recipe to a meal plan slot, or mark the slot as a mess meal
// Body: { recipe_id, day_of_week, meal_slot } or { is_mess: true, day_of_week, meal_slot }
// ==========================================
router.post("/:id/entries", async (req, res) => {
  try {
    const meal_plan_id = req.params.id;
    const { day_of_week, meal_slot } = req.body;
    const is_mess = req.body.is_mess === true;
    const recipe_id = is_mess ? null : req.body.recipe_id;

    if (!is_mess && !recipe_id) {
      return res.status(400).json({ error: "Choose a recipe or mark the slot as a mess meal." });
    }

    // Verify the plan is this user's own, or their group's shared plan (SEC-3, GRP-2)
    const plan = await findAccessiblePlan(meal_plan_id, req.user.id);
    if (!plan) {
      return res.status(404).json({ error: "Meal plan not found." });
    }

    // Change the slot and the week's shopping list together, with the plan
    // row locked so two group members editing at once stay consistent
    const client = await pool.connect();
    let created = false;
    try {
      await client.query("BEGIN");
      await client.query("SELECT id FROM meal_plans WHERE id = $1 FOR UPDATE", [plan.id]);
      const existing = await client.query(
        "SELECT id, recipe_id FROM meal_plan_entries WHERE meal_plan_id = $1 AND day_of_week = $2 AND meal_slot = $3",
        [plan.id, day_of_week, meal_slot]
      );
      if (existing.rows.length > 0) {
        // Replace the existing entry
        await client.query(
          "UPDATE meal_plan_entries SET recipe_id = $1, is_mess = $2 WHERE id = $3",
          [recipe_id, is_mess, existing.rows[0].id]
        );
      } else {
        await client.query(
          "INSERT INTO meal_plan_entries (meal_plan_id, recipe_id, day_of_week, meal_slot, is_mess) VALUES ($1, $2, $3, $4, $5)",
          [plan.id, recipe_id, day_of_week, meal_slot, is_mess]
        );
        created = true;
      }
      // SHP-1: the list follows the planner
      await syncSlotChange(plan, existing.rows[0]?.recipe_id || null, recipe_id || null, client);
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK").catch(() => {});
      throw e;
    } finally {
      client.release();
    }

    if (!created) res.json({ message: "Meal slot updated." });
    else res.status(201).json({ message: is_mess ? "Marked as a mess meal." : "Recipe added to meal plan." });
  } catch (err) {
    console.error("Add entry error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// DELETE /api/meal-plans/:id/entries/:entryId
// Remove a recipe from a meal plan slot
// ==========================================
router.delete("/:id/entries/:entryId", async (req, res) => {
  try {
    const { id, entryId } = req.params;

    // Verify the plan is this user's own, or their group's shared plan (SEC-3, GRP-2)
    const plan = await findAccessiblePlan(id, req.user.id);
    if (!plan) {
      return res.status(404).json({ error: "Meal plan not found." });
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT id FROM meal_plans WHERE id = $1 FOR UPDATE", [plan.id]);
      const removed = await client.query(
        "DELETE FROM meal_plan_entries WHERE id = $1 AND meal_plan_id = $2 RETURNING recipe_id",
        [entryId, plan.id]
      );
      // SHP-1: the meal's ingredients come off the list too
      if (removed.rows.length) await syncSlotChange(plan, removed.rows[0].recipe_id, null, client);
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK").catch(() => {});
      throw e;
    } finally {
      client.release();
    }
    res.json({ message: "Entry removed." });
  } catch (err) {
    console.error("Delete entry error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

module.exports = router;
