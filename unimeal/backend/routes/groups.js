const express = require("express");
const crypto = require("crypto");
const router = express.Router();
const pool = require("../config/db");
const auth = require("../middleware/auth");

// SRS 4.8 Group Kitchen. All routes need a logged-in user.
router.use(auth);

const MAX_MEMBERS = 6; // GRP-1: groups of 2 to 6

// GRP-3: split a total (whole rupees) equally. Any remainder goes one rupee
// at a time to the longest-standing members, so the shares always add up
// exactly to the total.
function splitEvenly(total, members) {
  const rupees = Math.round(Number(total) || 0);
  const n = members.length;
  if (n === 0) return [];
  const base = Math.floor(rupees / n);
  const remainder = rupees - base * n;
  return members.map((m, i) => ({ user_id: m.id, display_name: m.display_name, share: base + (i < remainder ? 1 : 0) }));
}

async function membersOf(groupId) {
  const r = await pool.query(
    `SELECT u.id, u.display_name, gm.joined_at, (g.created_by = u.id) AS is_creator
       FROM group_members gm
       JOIN users u  ON u.id = gm.user_id
       JOIN groups g ON g.id = gm.group_id
      WHERE gm.group_id = $1
      ORDER BY gm.joined_at, u.id`,
    [groupId]
  );
  return r.rows;
}

async function groupOfUser(userId) {
  const r = await pool.query(
    `SELECT g.* FROM groups g JOIN group_members gm ON gm.group_id = g.id WHERE gm.user_id = $1`,
    [userId]
  );
  return r.rows[0] || null;
}

// ==========================================
// GET /api/groups/mine
// The user's group (or null), with members and invite code
// ==========================================
router.get("/mine", async (req, res) => {
  try {
    const group = await groupOfUser(req.user.id);
    if (!group) return res.json({ group: null });
    res.json({ group, members: await membersOf(group.id), max_members: MAX_MEMBERS });
  } catch (err) {
    console.error("Get group error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// POST /api/groups
// GRP-1: create a group; the creator is its first member
// ==========================================
router.post("/", async (req, res) => {
  const client = await pool.connect();
  try {
    const name = String(req.body.name || "").trim();
    if (!name) return res.status(400).json({ error: "Give your group a name." });
    if (name.length > 100) return res.status(400).json({ error: "Keep the group name under 100 characters." });
    if (await groupOfUser(req.user.id)) {
      return res.status(400).json({ error: "You are already in a group. Leave it first." });
    }

    await client.query("BEGIN");
    const inviteCode = crypto.randomBytes(9).toString("base64url");
    const g = await client.query(
      "INSERT INTO groups (name, created_by, invite_code) VALUES ($1, $2, $3) RETURNING *",
      [name, req.user.id, inviteCode]
    );
    await client.query("INSERT INTO group_members (group_id, user_id) VALUES ($1, $2)", [g.rows[0].id, req.user.id]);
    await client.query("COMMIT");

    res.status(201).json({ message: "Group created. Invite your roommates with the link.", group: g.rows[0] });
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Create group error:", err.message);
    res.status(500).json({ error: "Server error." });
  } finally {
    client.release();
  }
});

// ==========================================
// GET /api/groups/invite/:code
// Preview an invite before joining
// ==========================================
router.get("/invite/:code", async (req, res) => {
  try {
    const g = await pool.query("SELECT id, name FROM groups WHERE invite_code = $1", [req.params.code]);
    if (g.rows.length === 0) return res.status(404).json({ error: "This invite link is not valid." });
    const members = await membersOf(g.rows[0].id);
    res.json({ group: g.rows[0], member_count: members.length, max_members: MAX_MEMBERS });
  } catch (err) {
    console.error("Invite preview error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// POST /api/groups/join/:code
// GRP-1: join a group through its invite link
// ==========================================
router.post("/join/:code", async (req, res) => {
  try {
    const g = await pool.query("SELECT * FROM groups WHERE invite_code = $1", [req.params.code]);
    if (g.rows.length === 0) return res.status(404).json({ error: "This invite link is not valid." });
    const group = g.rows[0];

    const current = await groupOfUser(req.user.id);
    if (current && current.id === group.id) return res.json({ message: "You are already in this group.", group });
    if (current) return res.status(400).json({ error: "You are already in another group. Leave it first." });

    const members = await membersOf(group.id);
    if (members.length >= MAX_MEMBERS) return res.status(400).json({ error: `This group is full (${MAX_MEMBERS} members).` });

    await pool.query("INSERT INTO group_members (group_id, user_id) VALUES ($1, $2)", [group.id, req.user.id]);
    res.status(201).json({ message: `You joined ${group.name}.`, group });
  } catch (err) {
    console.error("Join group error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// DELETE /api/groups/:id/members/:userId
// GRP-5: a member leaves, or the creator removes a member.
// If the creator leaves, the longest-standing member becomes creator;
// if nobody is left, the group and its shared plans are deleted.
// ==========================================
router.delete("/:id/members/:userId", async (req, res) => {
  try {
    const groupId = parseInt(req.params.id, 10);
    const targetId = parseInt(req.params.userId, 10);
    const g = await pool.query("SELECT * FROM groups WHERE id = $1", [groupId]);
    if (g.rows.length === 0) return res.status(404).json({ error: "Group not found." });
    const group = g.rows[0];

    const members = await membersOf(groupId);
    if (!members.some((m) => m.id === req.user.id)) return res.status(404).json({ error: "Group not found." });
    if (!members.some((m) => m.id === targetId)) return res.status(404).json({ error: "That person is not in this group." });

    const leaving = targetId === req.user.id;
    if (!leaving && group.created_by !== req.user.id) {
      return res.status(403).json({ error: "Only the group creator can remove members." });
    }

    await pool.query("DELETE FROM group_members WHERE group_id = $1 AND user_id = $2", [groupId, targetId]);

    const remaining = members.filter((m) => m.id !== targetId);
    if (remaining.length === 0) {
      await pool.query("DELETE FROM groups WHERE id = $1", [groupId]);
      return res.json({ message: "You left the group. It had no other members, so it was deleted." });
    }
    if (targetId === group.created_by) {
      await pool.query("UPDATE groups SET created_by = $1 WHERE id = $2", [remaining[0].id, groupId]);
    }
    res.json({ message: leaving ? "You left the group." : "Member removed." });
  } catch (err) {
    console.error("Leave group error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// ==========================================
// GET /api/groups/:id/plan/:week_start
// GRP-2: the group's shared plan for a week (created if needed),
// with its shopping list and each member's share (GRP-3).
// ==========================================
router.get("/:id/plan/:week_start", async (req, res) => {
  try {
    const groupId = parseInt(req.params.id, 10);
    const { week_start } = req.params;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(week_start)) return res.status(400).json({ error: "Invalid week." });

    const members = await membersOf(groupId);
    if (!members.some((m) => m.id === req.user.id)) return res.status(404).json({ error: "Group not found." });

    await pool.query(
      `INSERT INTO meal_plans (group_id, week_start) VALUES ($1, $2)
       ON CONFLICT (group_id, week_start) DO NOTHING`,
      [groupId, week_start]
    );
    const plan = (await pool.query(
      "SELECT * FROM meal_plans WHERE group_id = $1 AND week_start = $2", [groupId, week_start]
    )).rows[0];

    const entries = (await pool.query(
      `SELECT mpe.id, mpe.day_of_week, mpe.meal_slot, mpe.is_mess,
              r.id AS recipe_id, r.title, r.cost_per_serving, r.servings
         FROM meal_plan_entries mpe
         LEFT JOIN recipes r ON r.id = mpe.recipe_id
        WHERE mpe.meal_plan_id = $1`,
      [plan.id]
    )).rows;

    const list = (await pool.query("SELECT * FROM shopping_lists WHERE meal_plan_id = $1", [plan.id])).rows[0] || null;
    let items = [];
    let pricesUpdatedAt = null;
    if (list) {
      items = (await pool.query(
        `SELECT sli.id, sli.total_quantity, sli.unit, sli.estimated_cost, sli.is_checked, i.name, i.category
           FROM shopping_list_items sli JOIN ingredients i ON i.id = sli.ingredient_id
          WHERE sli.shopping_list_id = $1 ORDER BY i.category, i.name`,
        [list.id]
      )).rows;
      pricesUpdatedAt = (await pool.query(
        `SELECT TO_CHAR(MAX(i.price_updated_at), 'YYYY-MM-DD') AS d
           FROM shopping_list_items sli JOIN ingredients i ON i.id = sli.ingredient_id
          WHERE sli.shopping_list_id = $1`, [list.id]
      )).rows[0].d;
    }
    const listTotal = list ? Math.round(Number(list.estimated_total) || 0) : 0;

    res.json({
      plan,
      members,
      entries,
      shopping_list: list ? { id: list.id, estimated_total: listTotal, items, prices_updated_at: pricesUpdatedAt } : null,
      split: list ? splitEvenly(listTotal, members) : [],
    });
  } catch (err) {
    console.error("Group plan error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

module.exports = router;
module.exports.splitEvenly = splitEvenly;
