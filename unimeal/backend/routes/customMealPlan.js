const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const auth = require("../middleware/auth");

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const ALL_SLOTS = ["breakfast", "lunch", "dinner"];

// Shuffle array (Fisher-Yates)
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ==========================================
// POST /api/meal-plans/custom
// Generate a custom meal plan based on user preferences
// Body: { budget, is_vegetarian, is_vegan, is_gluten_free, max_prep_time, meal_slots }
// meal_slots: array e.g. ["breakfast","lunch","dinner"]
// ==========================================
router.post("/", auth, async (req, res) => {
  try {
    const {
      budget = 100000, // max PKR per serving
      is_vegetarian = false,
      is_vegan = false,
      is_gluten_free = false,
      max_prep_time = 999,
      meal_slots = ["breakfast", "lunch", "dinner"],
    } = req.body;

    // Build recipe filter query
    let query = "SELECT * FROM recipes WHERE cost_per_serving <= $1 AND prep_time <= $2";
    const params = [parseFloat(budget), parseInt(max_prep_time)];
    let p = 2;

    if (is_vegan) {
      p++; query += ` AND is_vegan = $${p}`; params.push(true);
    } else if (is_vegetarian) {
      p++; query += ` AND is_vegetarian = $${p}`; params.push(true);
    }
    if (is_gluten_free) {
      p++; query += ` AND is_gluten_free = $${p}`; params.push(true);
    }

    const recipesResult = await pool.query(query, params);
    const recipes = recipesResult.rows;

    if (recipes.length === 0) {
      return res.status(400).json({
        error: "No recipes match your preferences. Try relaxing some filters.",
      });
    }

    // Work out the current week Monday
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0=Sun
    const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diff);
    const weekStart = monday.toISOString().split("T")[0];

    // Get or create the meal plan for this week
    let planId;
    const existing = await pool.query(
      "SELECT id FROM meal_plans WHERE user_id = $1 AND week_start = $2",
      [req.user.id, weekStart]
    );

    if (existing.rows.length > 0) {
      planId = existing.rows[0].id;
      // Clear existing entries so we start fresh
      await pool.query("DELETE FROM meal_plan_entries WHERE meal_plan_id = $1", [planId]);
    } else {
      const created = await pool.query(
        "INSERT INTO meal_plans (user_id, week_start) VALUES ($1, $2) RETURNING id",
        [req.user.id, weekStart]
      );
      planId = created.rows[0].id;
    }

    // Validate meal_slots
    const validSlots = meal_slots.filter(s => ALL_SLOTS.includes(s));
    if (validSlots.length === 0) {
      return res.status(400).json({ error: "Please select at least one meal slot." });
    }

    // Assign recipes — shuffle and cycle through the pool
    const shuffled = shuffle(recipes);
    let idx = 0;
    const entries = [];

    for (const day of DAYS) {
      for (const slot of validSlots) {
        const recipe = shuffled[idx % shuffled.length];
        idx++;
        entries.push({ day, slot, recipe_id: recipe.id });
      }
    }

    // Bulk insert entries
    for (const entry of entries) {
      await pool.query(
        `INSERT INTO meal_plan_entries (meal_plan_id, recipe_id, day_of_week, meal_slot)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (meal_plan_id, day_of_week, meal_slot) DO UPDATE SET recipe_id = EXCLUDED.recipe_id, is_mess = FALSE`,
        [planId, entry.recipe_id, entry.day, entry.slot]
      );
    }

    res.json({
      message: "Custom meal plan created.",
      week_start: weekStart,
      plan_id: planId,
      total_entries: entries.length,
    });

  } catch (err) {
    console.error("Custom meal plan error:", err.message);
    res.status(500).json({ error: "Server error generating meal plan." });
  }
});

module.exports = router;
