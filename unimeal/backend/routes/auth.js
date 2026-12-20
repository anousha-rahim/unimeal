const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const auth = require("../middleware/auth");

// ==========================================
// POST /api/auth/register
// Creates a new user account
// ==========================================
router.post("/register", async (req, res) => {
  try {
    const { email, password, display_name, is_vegetarian, is_vegan, is_gluten_free, accepted_terms } = req.body;

    // ACC-1 / ACC-2: required fields and a minimum password length, checked on the server too
    if (!email || !password || !display_name) {
      return res.status(400).json({ error: "Name, email and password are required." });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }
    // SEC-6: the user must agree to the privacy policy and terms of use
    if (accepted_terms !== true) {
      return res.status(400).json({ error: "Please agree to the privacy policy and terms of use." });
    }

    // Check if email already exists
    const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: "An account with this email already exists." });
    }

    // Hash the password (never store plain text!)
    // The 10 is the "salt rounds" - how many times it scrambles the password
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    // Insert the new user
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, display_name, is_vegetarian, is_vegan, is_gluten_free, accepted_terms_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       RETURNING id, email, display_name, is_vegetarian, is_vegan, is_gluten_free`,
      [email, password_hash, display_name, is_vegetarian || false, is_vegan || false, is_gluten_free || false]
    );

    const user = result.rows[0];

    // Create a JWT token so the user is logged in immediately after registering
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      message: "Account created successfully.",
      token,
      user: {
        id: user.id,
        email: user.email,
        display_name: user.display_name,
        is_vegetarian: user.is_vegetarian,
        is_vegan: user.is_vegan,
        is_gluten_free: user.is_gluten_free,
      },
    });
  } catch (err) {
    console.error("Register error:", err.message);
    res.status(500).json({ error: "Server error. Please try again." });
  }
});

// ==========================================
// POST /api/auth/login
// Logs in an existing user
// ==========================================
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find the user by email
    const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
    if (result.rows.length === 0) {
      return res.status(400).json({ error: "Invalid email or password." });
    }

    const user = result.rows[0];

    // Compare the provided password with the stored hash
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(400).json({ error: "Invalid email or password." });
    }

    // Create a JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      message: "Logged in successfully.",
      token,
      user: {
        id: user.id,
        email: user.email,
        display_name: user.display_name,
        is_vegetarian: user.is_vegetarian,
        is_vegan: user.is_vegan,
        is_gluten_free: user.is_gluten_free,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Login error:", err.message);
    res.status(500).json({ error: "Server error. Please try again." });
  }
});

// ==========================================
// GET /api/auth/me
// Returns the current logged-in user's info
// Protected route (requires token)
// ==========================================
router.get("/me", auth, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, email, display_name, bio, is_vegetarian, is_vegan, is_gluten_free, weekly_budget, role, created_at FROM users WHERE id = $1",
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found." });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Get user error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// PATCH /api/auth/profile
// Updates user profile fields
// ==========================================
router.patch("/profile", auth, async (req, res) => {
  try {
    // Ensure weekly_budget column exists
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS weekly_budget NUMERIC(8,2) DEFAULT NULL`).catch(() => {});
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT DEFAULT NULL`).catch(() => {});

    const { display_name, bio, is_vegetarian, is_vegan, is_gluten_free, weekly_budget } = req.body;

    const result = await pool.query(
      `UPDATE users SET
        display_name   = COALESCE($1, display_name),
        bio            = COALESCE($2, bio),
        is_vegetarian  = COALESCE($3, is_vegetarian),
        is_vegan       = COALESCE($4, is_vegan),
        is_gluten_free = COALESCE($5, is_gluten_free),
        weekly_budget  = CASE WHEN $6::text IS NOT NULL THEN $6::numeric ELSE weekly_budget END
       WHERE id = $7
       RETURNING id, email, display_name, bio, is_vegetarian, is_vegan, is_gluten_free, weekly_budget`,
      [
        display_name || null,
        bio !== undefined ? bio : null,
        is_vegetarian !== undefined ? is_vegetarian : null,
        is_vegan !== undefined ? is_vegan : null,
        is_gluten_free !== undefined ? is_gluten_free : null,
        weekly_budget !== undefined ? String(weekly_budget) : null,
        req.user.id,
      ]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: "User not found." });
    res.json({ message: "Profile updated.", user: result.rows[0] });
  } catch (err) {
    console.error("Profile update error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// PATCH /api/auth/password
// Changes user password
// ==========================================
router.patch("/password", auth, async (req, res) => {
  try {
    const { old_password, new_password } = req.body;
    if (!old_password || !new_password) return res.status(400).json({ error: "Both passwords required." });
    if (new_password.length < 6) return res.status(400).json({ error: "New password must be at least 6 characters." });

    const result = await pool.query("SELECT password_hash FROM users WHERE id = $1", [req.user.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: "User not found." });

    const valid = await bcrypt.compare(old_password, result.rows[0].password_hash);
    if (!valid) return res.status(400).json({ error: "Current password is incorrect." });

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(new_password, salt);
    await pool.query("UPDATE users SET password_hash = $1 WHERE id = $2", [hash, req.user.id]);
    res.json({ message: "Password updated." });
  } catch (err) {
    console.error("Password update error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// DELETE /api/auth/account
// ACC-8: deletes the account and all personal data.
// Plans, entries, shopping lists, saved recipes and ratings are removed by
// ON DELETE CASCADE (OTH-1); recipes the user created stay in the catalogue
// without an author (created_by is set to NULL).
// Body: { password } to confirm.
// ==========================================
router.delete("/account", auth, async (req, res) => {
  try {
    const { password } = req.body || {};
    if (!password) return res.status(400).json({ error: "Enter your password to confirm." });

    const result = await pool.query("SELECT password_hash FROM users WHERE id = $1", [req.user.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: "User not found." });

    const valid = await bcrypt.compare(password, result.rows[0].password_hash);
    if (!valid) return res.status(400).json({ error: "Password is incorrect." });

    // Groups this user created pass to the longest-standing other member,
    // so roommates keep their shared plan (GRP-5). Empty groups are removed.
    await pool.query(
      `UPDATE groups g
          SET created_by = (SELECT gm.user_id FROM group_members gm
                             WHERE gm.group_id = g.id AND gm.user_id <> $1
                             ORDER BY gm.joined_at, gm.user_id LIMIT 1)
        WHERE g.created_by = $1
          AND EXISTS (SELECT 1 FROM group_members gm WHERE gm.group_id = g.id AND gm.user_id <> $1)`,
      [req.user.id]
    );

    await pool.query("DELETE FROM users WHERE id = $1", [req.user.id]);
    res.json({ message: "Your account and personal data have been deleted." });
  } catch (err) {
    console.error("Delete account error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

module.exports = router;
