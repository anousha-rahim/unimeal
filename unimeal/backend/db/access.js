const pool = require("../config/db");

// SEC-3 / GRP-2: a user may use a meal plan if it is their own,
// or if it is the shared plan of the group they belong to.
// Returns the plan row, or null if the user may not use it.
async function findAccessiblePlan(planId, userId) {
  const result = await pool.query(
    `SELECT mp.*
       FROM meal_plans mp
      WHERE mp.id = $1
        AND (mp.user_id = $2
             OR mp.group_id IN (SELECT group_id FROM group_members WHERE user_id = $2))`,
    [planId, userId]
  );
  return result.rows[0] || null;
}

// SQL fragment for the same rule, for queries that join meal_plans as "mp".
// The user id must be passed as the parameter numbered paramIndex.
function planAccessSql(paramIndex) {
  return `(mp.user_id = $${paramIndex}
           OR mp.group_id IN (SELECT group_id FROM group_members WHERE user_id = $${paramIndex}))`;
}

// DAT-2: data maintainers only
async function isMaintainer(userId) {
  const result = await pool.query("SELECT role FROM users WHERE id = $1", [userId]);
  return result.rows[0]?.role === "maintainer";
}

function requireMaintainer(req, res, next) {
  isMaintainer(req.user.id)
    .then((ok) => (ok ? next() : res.status(403).json({ error: "Only data maintainers can do this." })))
    .catch(() => res.status(500).json({ error: "Server error." }));
}

module.exports = { findAccessiblePlan, planAccessSql, isMaintainer, requireMaintainer };
