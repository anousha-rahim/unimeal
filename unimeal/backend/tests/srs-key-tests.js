// Key SRS test cases (see the "Test results" slide of the SRS presentation).
//
// Runs 13 end-to-end checks against a running UniMeal API, each tied to a
// requirement ID in the SRS. It creates two throwaway users
// (tc-a-<time>@test.local, tc-b-<time>@test.local) and deletes them at the end.
//
// Usage: start the backend (npm start), then in another terminal
//   npm run test:srs
// The API address comes from API_URL, or else http://localhost:<PORT>/api
// with PORT from backend/.env (default 5000). Needs Node 18 or later.

const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const BASE = process.env.API_URL || `http://localhost:${process.env.PORT || 5000}/api`;

const call = async (method, url, body, token) => {
  const t0 = performance.now();
  const res = await fetch(BASE + url, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json;
  try { json = await res.json(); } catch { json = null; }
  return { s: res.status, j: json, ms: Math.round(performance.now() - t0) };
};

const results = [];
const tc = (id, req, desc, expected, actual, pass) => {
  results.push({ id, req, pass });
  console.log(`${pass ? "PASS" : "FAIL"} ${id} [${req}] ${desc}\n     expected: ${expected}\n     actual:   ${actual}`);
};
const msg = (r) => `${r.s} “${r.j?.error || r.j?.message || ""}”`;

// Monday of the current week, as YYYY-MM-DD
function thisMonday() {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const stamp = Date.now();
const userA = { email: `tc-a-${stamp}@test.local`, password: "secret1" };
const userB = { email: `tc-b-${stamp}@test.local`, password: "secret2" };
const WEEK = thisMonday();
const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const SLOTS = ["breakfast", "lunch", "dinner"];

async function run() {
  let r = await call("POST", "/auth/register", { email: userA.email, password: userA.password, display_name: "TC A" });
  tc("TC-01", "SEC-6", "Sign up without agreeing to the privacy policy and terms", "refused (400)", msg(r), r.s === 400);

  r = await call("POST", "/auth/register", { email: userA.email, password: "123", display_name: "TC A", accepted_terms: true });
  tc("TC-02", "ACC-2", "Sign up with a 3-character password", "refused (400)", msg(r), r.s === 400);

  const a = await call("POST", "/auth/register", { email: userA.email, password: userA.password, display_name: "TC A", accepted_terms: true });
  const b = await call("POST", "/auth/register", { email: userB.email, password: userB.password, display_name: "TC B", accepted_terms: true });
  r = await call("POST", "/auth/register", { email: userA.email, password: userA.password, display_name: "dup", accepted_terms: true });
  tc("TC-03", "ACC-1", "Sign up, then sign up again with the same email", "first 201, second refused", `${a.s}, then ${msg(r)}`, a.s === 201 && r.s >= 400);
  userA.token = a.j?.token;
  userB.token = b.j?.token;
  if (!userA.token || !userB.token) throw new Error("Could not create the test users; is the backend running at " + BASE + "?");

  r = await call("POST", "/auth/login", { email: userA.email, password: "wrong99" });
  tc("TC-04", "ACC-3", "Log in with the wrong password", "refused with “Invalid email or password.”", msg(r),
     r.s >= 400 && /Invalid email or password/.test(r.j?.error || r.j?.message || ""));

  r = await call("GET", `/meal-plans/${WEEK}`);
  tc("TC-05", "SEC-2", "Open a meal plan with no login token", "401 “Please log in.”", msg(r), r.s === 401);

  r = await call("GET", "/recipes?search=chicken");
  tc("TC-06", "PER-1", "Search recipes for “chicken”", "results in under 2 s", `${r.j?.length} recipes in ${r.ms} ms`, r.s === 200 && r.ms < 2000);

  const recipes = (await call("GET", "/recipes")).j;
  const plan = (await call("POST", "/meal-plans", { week_start: WEEK }, userA.token)).j.meal_plan;
  const add = (body) => call("POST", `/meal-plans/${plan.id}/entries`, body, userA.token);
  const getPlan = async () => (await call("GET", `/meal-plans/${WEEK}`, null, userA.token)).j;

  await add({ recipe_id: recipes[0].id, day_of_week: "monday", meal_slot: "dinner" });
  await add({ recipe_id: recipes[1].id, day_of_week: "monday", meal_slot: "dinner" });
  let got = await getPlan();
  const slot = got.entries.filter((e) => e.day_of_week === "monday" && e.meal_slot === "dinner");
  tc("TC-07", "BR-3", "Add two recipes to the same slot (Monday dinner)", "slot holds one recipe, the latest",
     `${slot.length} entry: ${slot[0]?.title}`, slot.length === 1 && slot[0]?.recipe_id === recipes[1].id);

  await add({ recipe_id: recipes[2].id, day_of_week: "tuesday", meal_slot: "lunch" });
  await add({ is_mess: true, day_of_week: "wednesday", meal_slot: "lunch" });
  got = await getPlan();
  const cooked = got.entries.filter((e) => !e.is_mess).reduce((s, e) => s + Number(e.cost_per_serving || 0), 0);
  tc("TC-08", "MES-2", "Mark Wednesday lunch as a mess meal", "mess meal adds Rs 0 to the week total",
     `total Rs ${Number(got.total_cost).toFixed(2)} = cooked meals Rs ${cooked.toFixed(2)}`, Math.abs(Number(got.total_cost) - cooked) < 0.01);

  // Fill all 21 slots for the shopping-list checks
  let k = 0;
  for (const day of DAYS) for (const meal of SLOTS) {
    await add({ recipe_id: recipes[k % recipes.length].id, day_of_week: day, meal_slot: meal });
    k += 3;
  }
  got = await getPlan();
  r = await call("POST", `/shopping-lists/generate/${plan.id}`, null, userA.token);
  tc("TC-09", "PER-3", "Build the shopping list for a full 21-meal week", "built in under 3 s",
     `${got.entries.length} meals, built in ${r.ms} ms`, r.s < 300 && r.ms < 3000 && got.entries.length === 21);

  const list = (await call("GET", `/shopping-lists/${plan.id}`, null, userA.token)).j;
  const diff = Math.abs(Number(list.estimated_total) - Number(got.total_cost));
  tc("TC-10", "COR-1", "Compare the list total with the planner’s week total", "equal, within Rs 1 of rounding",
     `list Rs ${Number(list.estimated_total).toFixed(2)} vs planner Rs ${Number(got.total_cost).toFixed(2)}`, diff <= 1);

  const keys = list.items.map((i) => `${i.ingredient_id ?? i.name}|${i.unit}`);
  const merged = keys.length === new Set(keys).size;
  tc("TC-11", "SHP-2", "Check the list for repeated ingredients", "each ingredient + unit appears once",
     `${list.items.length} lines, ${merged ? "no repeats" : "repeats found"}`, merged);

  r = await call("PATCH", `/shopping-lists/items/${list.items[0].id}/check`, null, userB.token);
  const r2 = await call("GET", `/shopping-lists/${plan.id}`, null, userB.token);
  tc("TC-12", "SEC-3", "Another student tries to tick and open this student’s list", "refused",
     `tick ${r.s}, open ${r2.s}`, r.s >= 400 && r2.s >= 400);

  r = await call("DELETE", "/auth/account", { password: userA.password }, userA.token);
  const after = await call("POST", "/auth/login", { email: userA.email, password: userA.password });
  tc("TC-13", "ACC-8", "Delete the account, then try to log in", "account and data gone; login refused",
     `delete ${r.s}, then login refused (${after.s})`, r.s === 200 && after.s >= 400);
  if (r.s === 200) userA.token = null;
}

(async () => {
  console.log(`UniMeal key SRS tests against ${BASE} (week of ${WEEK})\n`);
  let crashed = null;
  try {
    await run();
  } catch (err) {
    crashed = err;
  } finally {
    // Remove the test users even if a test failed part-way
    for (const u of [userA, userB]) {
      if (u.token) await call("DELETE", "/auth/account", { password: u.password }, u.token).catch(() => {});
    }
  }
  if (crashed) {
    console.error("\nERROR:", crashed.message);
    process.exit(1);
  }
  const passed = results.filter((x) => x.pass).length;
  console.log(`\n${passed}/${results.length} passed`);
  process.exit(passed === results.length ? 0 : 1);
})();
