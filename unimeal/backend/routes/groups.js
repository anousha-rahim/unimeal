const express = require("express");
const crypto = require("crypto");
const router = express.Router();
const pool = require("../config/db");
const auth = require("../middleware/auth");
const { rebuildGroupLists } = require("../db/shoppingSync");

const MAX_MEMBERS = 6; // GRP-1: groups of 2 to 6

// Invite codes are 6 characters, easy to read out or type:
// no 0/O, 1/I/L. Stored in upper case.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function newInviteCode() {
  let code = "";
  const bytes = crypto.randomBytes(6);
  for (const b of bytes) code += CODE_ALPHABET[b % CODE_ALPHABET.length];
  return code;
}

// Accepts a bare code ("k7p2qx") or a whole invite link.
function normaliseCode(input) {
  const raw = String(input || "").trim();
  const fromLink = raw.match(/\/group\/join\/([^/?#\s]+)/);
  return (fromLink ? fromLink[1] : raw).replace(/[^A-Za-z0-9_-]/g, "").toUpperCase();
}

async function findGroupByCode(input) {
  const code = normaliseCode(input);
  if (!code) return null;
  const r = await pool.query("SELECT * FROM groups WHERE UPPER(invite_code) = $1", [code]);
  return r.rows[0] || null;
}

// ==========================================
// GET /api/groups/invite/:code   (no login needed)
// Preview an invite, so someone opening the link while logged out
// can see which group it is before logging in or signing up.
// Shows only the group name and how many places are taken.
// ==========================================
router.get("/invite/:code", async (req, res) => {
  try {
    const group = await findGroupByCode(req.params.code);
    if (!group) return res.status(404).json({ error: "No group has this invite code." });
    const n = await pool.query("SELECT COUNT(*)::int AS n FROM group_members WHERE group_id = $1", [group.id]);
    res.json({ group: { id: group.id, name: group.name }, member_count: n.rows[0].n, max_members: MAX_MEMBERS });
  } catch (err) {
    console.error("Invite preview error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
});

// Everything below needs a logged-in user.
router.use(auth);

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
    let g = null;
    for (let attempt = 0; attempt < 5 && !g; attempt++) {
      const r = await client.query(
        `INSERT INTO groups (name, created_by, invite_code) VALUES ($1, $2, $3)
         ON CONFLICT (invite_code) DO NOTHING RETURNING *`,
        [name, req.user.id, newInviteCode()]
      );
      g = r.rows.length ? r : null;
    }
    if (!g) throw new Error("Could not generate a unique invite code");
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
// POST /api/groups/join/:code
// GRP-1: join a group through its invite link
// ==========================================
// POST /api/groups/join  { code }  — the "enter a code" form
router.post("/join", (req, res) => joinGroup(req.body.code, req, res));
router.post("/join/:code", (req, res) => joinGroup(req.params.code, req, res));

async function joinGroup(codeInput, req, res) {
  try {
    const group = await findGroupByCode(codeInput);
    if (!group) return res.status(404).json({ error: "No group has this invite code. Check it and try again." });

    const current = await groupOfUser(req.user.id);
    if (current && current.id === group.id) return res.json({ message: "You are already in this group.", group });
    if (current) return res.status(400).json({ error: "You are already in another group. Leave it first." });

    const members = await membersOf(group.id);
    if (members.length >= MAX_MEMBERS) return res.status(400).json({ error: `This group is full (${MAX_MEMBERS} members).` });

    await pool.query("INSERT INTO group_members (group_id, user_id) VALUES ($1, $2)", [group.id, req.user.id]);
    // One more person eats each shared meal: the shared lists grow to match
    await rebuildGroupLists(group.id);
    // The unique index on group_members(user_id) also stops a race
    // where the same person joins two groups at once.
    res.status(201).json({ message: `You joined ${group.name}.`, group });
  } catch (err) {
    if (err.code === "23505") return res.status(400).json({ error: "You are already in a group. Leave it first." });
    console.error("Join group error:", err.message);
    res.status(500).json({ error: "Server error." });
  }
}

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
    // One fewer person eats each shared meal
    await rebuildGroupLists(groupId);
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
        `SELECT sli.id, sli.total_quantity, sli.unit, sli.estimated_cost, sli.is_checked, sli.custom_quantity,
                COALESCE(i.name, sli.custom_name) AS name,
                CASE WHEN sli.ingredient_id IS NULL THEN 'custom' ELSE i.category END AS category
           FROM shopping_list_items sli LEFT JOIN ingredients i ON i.id = sli.ingredient_id
          WHERE sli.shopping_list_id = $1 ORDER BY category, name`,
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
