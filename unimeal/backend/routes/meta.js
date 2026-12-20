const express = require("express");
const router = express.Router();
const pool = require("../config/db");

// ==========================================
// GET /api/meta/eating-out
// BUD-4 / TBD-1: reference price of one meal eaten out at GIKI,
// the median of single-person meals from the campus restaurant menus.
// Public: no personal data.
// ==========================================
router.get("/eating-out", async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY price))::int AS median,
              COUNT(*)::int AS sample_size,
              STRING_AGG(DISTINCT restaurant, ', ' ORDER BY restaurant) AS restaurants,
              TO_CHAR(MAX(collected_on), 'YYYY-MM-DD') AS collected_on
         FROM eating_out_prices`
    );
    res.json(r.rows[0]);
  } catch (err) {
    console.error("Eating-out price error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

module.exports = router;
