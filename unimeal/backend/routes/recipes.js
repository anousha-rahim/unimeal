const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const auth = require("../middleware/auth");
const { isMaintainer } = require("../db/access");

// ==========================================
// GET /api/recipes/saved/list
// IMPORTANT: This must be BEFORE /:id route
// otherwise Express thinks "saved" is an id
// ==========================================
router.get("/saved/list", auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, sr.saved_at
       FROM saved_recipes sr
       JOIN recipes r ON sr.recipe_id = r.id
       WHERE sr.user_id = $1
       ORDER BY sr.saved_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error("Get saved recipes error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// GET /api/recipes
// Browse all recipes with optional filters
// ==========================================
router.get("/", async (req, res) => {
  try {
    const { cuisine, difficulty, max_cost, max_time, is_vegetarian, is_vegan, is_gluten_free, is_high_protein, meal_type, search, min_rating } = req.query;

    let query = `SELECT r.*,
      COALESCE((SELECT AVG(rating) FROM recipe_ratings WHERE recipe_id = r.id), 0)::numeric(3,1) AS avg_rating,
      (SELECT COUNT(*) FROM recipe_ratings WHERE recipe_id = r.id) AS ratings_count
      FROM recipes r WHERE 1=1`;
    const params = [];
    let paramCount = 0;

    if (search) {
      paramCount++;
      query += ` AND (LOWER(title) LIKE $${paramCount} OR LOWER(description) LIKE $${paramCount})`;
      params.push(`%${search.toLowerCase()}%`);
    }

    if (cuisine) {
      paramCount++;
      query += ` AND LOWER(cuisine) = $${paramCount}`;
      params.push(cuisine.toLowerCase());
    }

    if (difficulty) {
      paramCount++;
      query += ` AND difficulty = $${paramCount}`;
      params.push(difficulty);
    }

    if (max_cost) {
      paramCount++;
      query += ` AND cost_per_serving <= $${paramCount}`;
      params.push(parseFloat(max_cost));
    }

    if (max_time) {
      paramCount++;
      query += ` AND prep_time <= $${paramCount}`;
      params.push(parseInt(max_time));
    }

    if (is_vegetarian === "true") {
      query += " AND is_vegetarian = TRUE";
    }

    if (is_vegan === "true") {
      query += " AND is_vegan = TRUE";
    }

    if (is_gluten_free === "true") {
      query += " AND is_gluten_free = TRUE";
    }

    if (is_high_protein === "true") {
      query += " AND is_high_protein = TRUE";
    }

    if (meal_type) {
      const types = meal_type.split(",").map(t => t.trim().toLowerCase()).filter(Boolean);
      if (types.length > 0) {
        const placeholders = types.map((_, i) => `$${paramCount + 1 + i}`).join(", ");
        query += ` AND LOWER(meal_type) IN (${placeholders})`;
        types.forEach(t => { paramCount++; params.push(t); });
      }
    }

        if (min_rating) {
      paramCount++;
      query += ` AND avg_rating >= $${paramCount}`;
      params.push(parseFloat(min_rating));
    }

    query += " ORDER BY created_at DESC";

    const result = await pool.query(query, params);

    // Attach ingredients to each recipe for flip card previews
    const recipes = result.rows;
    if (recipes.length > 0) {
      const ids = recipes.map(r => r.id);
      const ingResult = await pool.query(
        `SELECT ri.recipe_id, ri.quantity, ri.unit, i.name, i.category
         FROM recipe_ingredients ri
         JOIN ingredients i ON ri.ingredient_id = i.id
         WHERE ri.recipe_id = ANY($1)
         ORDER BY i.category, i.name`,
        [ids]
      );
      // Group by recipe_id
      const ingMap = {};
      ingResult.rows.forEach(ing => {
        if (!ingMap[ing.recipe_id]) ingMap[ing.recipe_id] = [];
        ingMap[ing.recipe_id].push(ing);
      });
      recipes.forEach(r => { r.ingredients = ingMap[r.id] || []; r.avg_rating = parseFloat(r.avg_rating) || 0; });
    }

    res.json(recipes);
  } catch (err) {
    console.error("Get recipes error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// GET /api/recipes/:id
// Get a single recipe with its ingredients
// ==========================================
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const recipeResult = await pool.query("SELECT * FROM recipes WHERE id = $1", [id]);
    if (recipeResult.rows.length === 0) {
      return res.status(404).json({ error: "Recipe not found." });
    }

    const ingredientsResult = await pool.query(
      `SELECT ri.quantity, ri.unit, i.name, i.category, i.calories, i.protein, i.carbs, i.fat, i.fibre, i.price_per_unit
       FROM recipe_ingredients ri
       JOIN ingredients i ON ri.ingredient_id = i.id
       WHERE ri.recipe_id = $1
       ORDER BY i.category, i.name`,
      [id]
    );

    const recipe = recipeResult.rows[0];
    recipe.ingredients = ingredientsResult.rows;

    // Use author-supplied nutrition if available, otherwise calculate from ingredients
    if (recipe.nutrition_data && Object.keys(recipe.nutrition_data).length > 0) {
      recipe.nutrition = recipe.nutrition_data;
    } else {
      let totalCalories = 0, totalProtein = 0, totalCarbs = 0, totalFat = 0;
      ingredientsResult.rows.forEach((ing) => {
        const factor = ing.unit === "g" || ing.unit === "ml" ? ing.quantity / 100 : 1;
        totalCalories += (ing.calories || 0) * factor;
        totalProtein += (ing.protein || 0) * factor;
        totalCarbs += (ing.carbs || 0) * factor;
        totalFat += (ing.fat || 0) * factor;
      });
      const hasCalcData = totalCalories > 0 || totalProtein > 0 || totalCarbs > 0 || totalFat > 0;
      recipe.nutrition = hasCalcData ? {
        calories: Math.round(totalCalories),
        protein: Math.round(totalProtein * 10) / 10,
        carbs: Math.round(totalCarbs * 10) / 10,
        fat: Math.round(totalFat * 10) / 10,
      } : null;
    }
    delete recipe.nutrition_data;

    // Check if the current user has saved this recipe
    const authHeader = req.headers["authorization"];
    if (authHeader) {
      try {
        const jwt = require("jsonwebtoken");
        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const savedCheck = await pool.query(
          "SELECT id FROM saved_recipes WHERE user_id = $1 AND recipe_id = $2",
          [decoded.id, id]
        );
        recipe.is_saved = savedCheck.rows.length > 0;
      } catch {
        recipe.is_saved = false;
      }
    } else {
      recipe.is_saved = false;
    }

    res.json(recipe);
  } catch (err) {
    console.error("Get recipe error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// POST /api/recipes
// Create a new recipe (logged-in users only)
// ==========================================
router.post("/", auth, async (req, res) => {
  try {
    const {
      title, description, instructions, cost_per_serving,
      prep_time, difficulty, cuisine, servings,
      is_vegetarian, is_vegan, is_gluten_free, image_url, ingredients, nutrition
    } = req.body;

    // Ensure the nutrition_data column exists (safe to run repeatedly)
    await pool.query(`
      ALTER TABLE recipes ADD COLUMN IF NOT EXISTS nutrition_data JSONB;
    `).catch(() => {});

    const recipeResult = await pool.query(
      `INSERT INTO recipes (title, description, instructions, cost_per_serving, prep_time, difficulty, cuisine, servings, is_vegetarian, is_vegan, is_gluten_free, image_url, created_by, nutrition_data)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       RETURNING *`,
      [title, description, instructions, cost_per_serving, prep_time, difficulty, cuisine, servings || 2,
       is_vegetarian || false, is_vegan || false, is_gluten_free || false, image_url || null,
       req.user.id, nutrition ? JSON.stringify(nutrition) : null]
    );

    const recipe = recipeResult.rows[0];

    if (ingredients && ingredients.length > 0) {
      for (const ing of ingredients) {
        let ingredientResult = await pool.query(
          "SELECT id FROM ingredients WHERE LOWER(name) = $1",
          [ing.name.toLowerCase()]
        );

        let ingredient_id;
        if (ingredientResult.rows.length === 0) {
          const newIng = await pool.query(
            "INSERT INTO ingredients (name, category) VALUES ($1, $2) RETURNING id",
            [ing.name, ing.category || null]
          );
          ingredient_id = newIng.rows[0].id;
        } else {
          ingredient_id = ingredientResult.rows[0].id;
        }

        await pool.query(
          "INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit) VALUES ($1, $2, $3, $4)",
          [recipe.id, ingredient_id, ing.quantity, ing.unit]
        );
      }
    }

    res.status(201).json({ message: "Recipe created.", recipe });
  } catch (err) {
    console.error("Create recipe error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// POST /api/recipes/:id/save
// Save/unsave a recipe (toggle favourite)
// ==========================================
router.post("/:id/save", auth, async (req, res) => {
  try {
    const recipe_id = req.params.id;
    const user_id = req.user.id;

    const existing = await pool.query(
      "SELECT id FROM saved_recipes WHERE user_id = $1 AND recipe_id = $2",
      [user_id, recipe_id]
    );

    if (existing.rows.length > 0) {
      await pool.query("DELETE FROM saved_recipes WHERE user_id = $1 AND recipe_id = $2", [user_id, recipe_id]);
      res.json({ message: "Recipe removed from saved.", saved: false });
    } else {
      await pool.query("INSERT INTO saved_recipes (user_id, recipe_id) VALUES ($1, $2)", [user_id, recipe_id]);
      res.json({ message: "Recipe saved.", saved: true });
    }
  } catch (err) {
    console.error("Save recipe error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});


// ==========================================
// PUT /api/recipes/:id
// Edit a recipe (only the user who created it)
// ==========================================
router.put("/:id", auth, async (req, res) => {
  try {
    const { id } = req.params;
    const recipe = await pool.query("SELECT * FROM recipes WHERE id = $1", [id]);
    if (recipe.rows.length === 0) return res.status(404).json({ error: "Recipe not found." });
    // REC-7: only the creator; DAT-2: team recipes (no creator) only by data maintainers
    const owner = recipe.rows[0].created_by;
    const allowed = owner === req.user.id || (owner === null && await isMaintainer(req.user.id));
    if (!allowed) return res.status(403).json({ error: "You can only edit recipes you created." });

    const { title, description, instructions, cost_per_serving, prep_time, difficulty, cuisine, servings, is_vegetarian, is_vegan, is_gluten_free } = req.body;
    await pool.query(
      `UPDATE recipes SET
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        instructions = COALESCE($3, instructions),
        cost_per_serving = COALESCE($4, cost_per_serving),
        prep_time = COALESCE($5, prep_time),
        difficulty = COALESCE($6, difficulty),
        cuisine = COALESCE($7, cuisine),
        servings = COALESCE($8, servings),
        is_vegetarian = COALESCE($9, is_vegetarian),
        is_vegan = COALESCE($10, is_vegan),
        is_gluten_free = COALESCE($11, is_gluten_free)
      WHERE id = $12`,
      [title, description, instructions, cost_per_serving, prep_time, difficulty, cuisine, servings, is_vegetarian, is_vegan, is_gluten_free, id]
    );
    res.json({ message: "Recipe updated." });
  } catch (err) {
    console.error("Edit recipe error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});


// ==========================================
// DELETE /api/recipes/:id
// Delete a recipe (only the user who created it)
// ==========================================
router.delete("/:id", auth, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if recipe exists and belongs to this user
    const recipe = await pool.query(
      "SELECT * FROM recipes WHERE id = $1",
      [id]
    );

    if (recipe.rows.length === 0) {
      return res.status(404).json({ error: "Recipe not found." });
    }

    // REC-7: only the creator; DAT-2: team recipes (no creator) only by data maintainers
    const owner = recipe.rows[0].created_by;
    const allowed = owner === req.user.id || (owner === null && await isMaintainer(req.user.id));
    if (!allowed) {
      return res.status(403).json({ error: "You can only delete recipes you created." });
    }

    // Delete related data first (foreign keys)
    await pool.query("DELETE FROM saved_recipes WHERE recipe_id = $1", [id]);
    await pool.query("DELETE FROM recipe_ingredients WHERE recipe_id = $1", [id]);
    await pool.query("DELETE FROM recipes WHERE id = $1", [id]);

    res.json({ message: "Recipe deleted." });
  } catch (err) {
    console.error("Delete recipe error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});



module.exports = router;


// ==========================================
// POST /api/recipes/:id/ratings
// Submit a rating and review for a recipe
// ==========================================
router.post("/:id/ratings", auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, review } = req.body;
    const user_id = req.user.id;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: "Rating must be between 1 and 5." });
    }

    // Ensure recipe_ratings table exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS recipe_ratings (
        id SERIAL PRIMARY KEY,
        recipe_id INTEGER REFERENCES recipes(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
        review TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Upsert: one rating per user per recipe
    await pool.query(`
      INSERT INTO recipe_ratings (recipe_id, user_id, rating, review)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (recipe_id, user_id) DO UPDATE SET rating = $3, review = $4, created_at = NOW()
    `, [id, user_id, rating, review || ""]);

    // Get the user's display name
    const userRes = await pool.query("SELECT display_name FROM users WHERE id = $1", [user_id]);
    const username = userRes.rows[0]?.display_name || "Anonymous cook";

    res.status(201).json({ message: "Rating submitted.", username, rating, review });
  } catch (err) {
    console.error("Submit rating error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// GET /api/recipes/:id/ratings
router.get("/:id/ratings", async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query(`CREATE TABLE IF NOT EXISTS recipe_ratings (
      id SERIAL PRIMARY KEY,
      recipe_id INTEGER REFERENCES recipes(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      review TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(recipe_id, user_id)
    )`);
    const result = await pool.query(
      `SELECT rr.rating, rr.review, rr.created_at, u.display_name as username
       FROM recipe_ratings rr
       JOIN users u ON rr.user_id = u.id
       WHERE rr.recipe_id = $1
       ORDER BY rr.created_at DESC`, [id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Server error." });
  }
});
