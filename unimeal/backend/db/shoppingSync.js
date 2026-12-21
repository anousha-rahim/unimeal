const pool = require("../config/db");

// Keeps a week's shopping list in step with its meal plan (SHP-1, GRP-3).
// Adding a meal to the planner adds that meal's ingredients to the list;
// removing it takes them off again. Custom items, recipes added on the
// Shopping page and ticks are left alone.

// SHP-3: (quantity ÷ 100) × price per 100 g/ml, or quantity × price per item
function itemCost(quantity, unit, pricePerUnit) {
  if (pricePerUnit == null) return null;
  const q = Number(quantity) || 0;
  const p = Number(pricePerUnit);
  const cost = unit === "each" ? q * p : (q / 100) * p;
  return Math.round(cost * 100) / 100;
}

const round2 = (n) => Math.round(Number(n) * 100) / 100;

// How many people eat each planned meal: 1 for a personal plan, every
// member for a Group Kitchen plan. Each planned meal puts that many
// servings of the recipe on the list, so the list total matches the
// planner's weekly total (sum of cost per serving, PLN-7).
async function portionsFor(plan, db = pool) {
  if (!plan.group_id) return 1;
  const r = await db.query("SELECT COUNT(*)::int AS n FROM group_members WHERE group_id = $1", [plan.group_id]);
  return Math.max(1, r.rows[0].n);
}

// The plan's list, created empty if there is none yet
async function ensureList(planId, db = pool) {
  await db.query(
    "INSERT INTO shopping_lists (meal_plan_id, estimated_total) VALUES ($1, 0) ON CONFLICT (meal_plan_id) DO NOTHING",
    [planId]
  );
  const r = await db.query("SELECT * FROM shopping_lists WHERE meal_plan_id = $1", [planId]);
  return r.rows[0];
}

// SHP-3: the list total is the sum of the item costs
async function recomputeTotal(listId, db = pool) {
  await db.query(
    `UPDATE shopping_lists
        SET estimated_total = COALESCE((SELECT SUM(estimated_cost) FROM shopping_list_items WHERE shopping_list_id = $1), 0)
      WHERE id = $1`,
    [listId]
  );
}

// Add (sign 1) or take off (sign -1) ingredient lines, merging with lines
// of the same ingredient and unit already on the list (SHP-2). A line
// that drops to nothing is removed.
async function applyLines(listId, rows, sign = 1, db = pool) {
  for (const row of rows) {
    const qty = round2(row.total_quantity) * sign;
    const existing = await db.query(
      "SELECT id, total_quantity FROM shopping_list_items WHERE shopping_list_id = $1 AND ingredient_id = $2 AND unit = $3",
      [listId, row.ingredient_id, row.unit]
    );
    if (existing.rows.length) {
      const newQty = round2(Number(existing.rows[0].total_quantity) + qty);
      if (newQty <= 0.01) {
        await db.query("DELETE FROM shopping_list_items WHERE id = $1", [existing.rows[0].id]);
      } else {
        await db.query(
          "UPDATE shopping_list_items SET total_quantity = $1, estimated_cost = $2 WHERE id = $3",
          [newQty, itemCost(newQty, row.unit, row.price_per_unit), existing.rows[0].id]
        );
      }
    } else if (qty > 0) {
      await db.query(
        `INSERT INTO shopping_list_items (shopping_list_id, ingredient_id, total_quantity, unit, estimated_cost)
         VALUES ($1, $2, $3, $4, $5)`,
        [listId, row.ingredient_id, qty, row.unit, itemCost(qty, row.unit, row.price_per_unit)]
      );
    }
  }
}

// Ingredient lines for one serving per person of one recipe
async function recipeLines(recipeId, portions, db = pool) {
  const r = await db.query(
    `SELECT ri.ingredient_id, i.price_per_unit, ri.unit,
            SUM(ri.quantity * $2::numeric / GREATEST(r.servings, 1)) AS total_quantity
       FROM recipes r
       JOIN recipe_ingredients ri ON ri.recipe_id = r.id
       JOIN ingredients i         ON i.id = ri.ingredient_id
      WHERE r.id = $1
      GROUP BY ri.ingredient_id, i.price_per_unit, ri.unit`,
    [recipeId, portions]
  );
  return r.rows;
}

// Ingredient lines for every planned (non-mess) meal of a plan (SHP-1, MES-2)
async function planLines(planId, portions, db = pool) {
  const r = await db.query(
    `SELECT ri.ingredient_id, i.price_per_unit, ri.unit,
            SUM(ri.quantity * $2::numeric / GREATEST(r.servings, 1)) AS total_quantity
       FROM meal_plan_entries mpe
       JOIN recipes r             ON r.id = mpe.recipe_id
       JOIN recipe_ingredients ri ON ri.recipe_id = mpe.recipe_id
       JOIN ingredients i         ON i.id = ri.ingredient_id
      WHERE mpe.meal_plan_id = $1 AND NOT COALESCE(mpe.is_mess, FALSE)
      GROUP BY ri.ingredient_id, i.price_per_unit, ri.unit`,
    [planId, portions]
  );
  return r.rows;
}

// A list with nothing on it is removed, so the page shows "nothing planned"
async function dropIfEmpty(listId, db = pool) {
  const n = await db.query("SELECT COUNT(*)::int AS n FROM shopping_list_items WHERE shopping_list_id = $1", [listId]);
  if (n.rows[0].n === 0) await db.query("DELETE FROM shopping_lists WHERE id = $1", [listId]);
}

// A planner slot changed from oldRecipeId to newRecipeId (either may be
// null: an empty slot or a mess meal). Move the list along with it.
async function syncSlotChange(plan, oldRecipeId, newRecipeId, db = pool) {
  if ((oldRecipeId || null) === (newRecipeId || null)) return;
  const portions = await portionsFor(plan, db);
  let list = (await db.query("SELECT * FROM shopping_lists WHERE meal_plan_id = $1", [plan.id])).rows[0];
  if (!list && !newRecipeId) return; // nothing to take off
  if (!list) list = await ensureList(plan.id, db);
  if (oldRecipeId) await applyLines(list.id, await recipeLines(oldRecipeId, portions, db), -1, db);
  if (newRecipeId) await applyLines(list.id, await recipeLines(newRecipeId, portions, db), 1, db);
  await recomputeTotal(list.id, db);
  await dropIfEmpty(list.id, db);
}

// Rebuild the planned-meal lines of a list from its plan, keeping custom
// items and keeping the tick on any ingredient still on the list. Used
// when the number of people changes (a member joins or leaves).
async function rebuildFromPlan(plan, db = pool) {
  const list = (await db.query("SELECT * FROM shopping_lists WHERE meal_plan_id = $1", [plan.id])).rows[0];
  const portions = await portionsFor(plan, db);
  const lines = await planLines(plan.id, portions, db);
  if (!list && !lines.length) return;
  const target = list || (await ensureList(plan.id, db));
  const ticked = new Set(
    (await db.query(
      "SELECT ingredient_id, unit FROM shopping_list_items WHERE shopping_list_id = $1 AND is_checked AND ingredient_id IS NOT NULL",
      [target.id]
    )).rows.map((r) => `${r.ingredient_id}|${r.unit}`)
  );
  await db.query("DELETE FROM shopping_list_items WHERE shopping_list_id = $1 AND ingredient_id IS NOT NULL", [target.id]);
  await applyLines(target.id, lines, 1, db);
  for (const key of ticked) {
    const [ingredientId, unit] = key.split("|");
    await db.query(
      "UPDATE shopping_list_items SET is_checked = TRUE WHERE shopping_list_id = $1 AND ingredient_id = $2 AND unit = $3",
      [target.id, ingredientId, unit]
    );
  }
  await recomputeTotal(target.id, db);
  await dropIfEmpty(target.id, db);
}

// Every list of a group's shared plans, after its member count changed
async function rebuildGroupLists(groupId, db = pool) {
  const plans = await db.query("SELECT * FROM meal_plans WHERE group_id = $1", [groupId]);
  for (const plan of plans.rows) await rebuildFromPlan(plan, db);
}

module.exports = {
  itemCost, round2, portionsFor, ensureList, recomputeTotal, applyLines,
  recipeLines, planLines, syncSlotChange, rebuildFromPlan, rebuildGroupLists,
};
