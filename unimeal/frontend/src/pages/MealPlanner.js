import React, { useState, useEffect } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import Footer from "../components/Footer";
import LoadingScreen from "../components/LoadingScreen";
import { useEatingOutPrice, formatPriceDate } from "../config/pricing";

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const DAY_LABELS = { monday: "Mon", tuesday: "Tue", wednesday: "Wed", thursday: "Thu", friday: "Fri", saturday: "Sat", sunday: "Sun" };
const MEALS = ["breakfast", "lunch", "dinner"];
const MEAL_COLORS = { breakfast: "#C1440E", lunch: "#DDA528", dinner: "#7E8C5E" };
const MEAL_LABELS = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner" };

function MealPlanner() {
  const { token, user, formatPrice } = useAuth();
  const { addToast } = useToast();
  const eatingOut = useEatingOutPrice();
  const [plan, setPlan] = useState(null);
  const [entries, setEntries] = useState({});
  const [recipes, setRecipes] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [modalSlot, setModalSlot] = useState(null);
  const [modalSearch, setModalSearch] = useState("");
  const [weekOffset, setWeekOffset] = useState(0);
  const [confirmRemove, setConfirmRemove] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCalModal, setShowCalModal] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [undoClearedEntries, setUndoClearedEntries] = useState(null);
  const undoTimerRef = React.useRef(null);

  useEffect(() => {
    if (token) { fetchPlan(); fetchRecipes(); }
    else setLoading(false);
  }, [token, weekOffset]);

  const getWeekStart = () => {
    const now = new Date();
    const day = now.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diff + weekOffset * 7);
    return monday.toISOString().split("T")[0];
  };

  const getWeekLabel = () => {
    const weekStart = getWeekStart();
    const monday = new Date(weekStart + "T00:00:00");
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const fmt = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    return `${fmt(monday)} — ${fmt(sunday)}`;
  };

  const fetchPlan = async () => {
    const weekStart = getWeekStart();
    try {
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/meal-plans/${weekStart}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPlan(res.data);
      const lookup = {};
      if (res.data.entries) {
        res.data.entries.forEach(e => { lookup[`${e.day_of_week}-${e.meal_slot}`] = e; });
      }
      setEntries(lookup);
    } catch (err) {
      setPlan(null);
      setEntries({});
    }
    setLoading(false);
  };

  const fetchRecipes = async () => {
    try {
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/recipes`);
      setRecipes(res.data);
    } catch (err) { console.error(err); }
  };

  const ensurePlan = async () => {
    if (plan && plan.id) return plan.id;
    const weekStart = getWeekStart();
    try {
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/meal-plans`, {
        week_start: weekStart
      }, { headers: { Authorization: `Bearer ${token}` } });
      const newPlan = res.data.meal_plan;
      setPlan({ ...newPlan, entries: [] });
      return newPlan.id;
    } catch (err) { console.error("Could not create plan:", err); return null; }
  };

  const openModal = (day, meal) => {
    setModalSlot({ day, meal });
    setModalSearch("");
    setShowModal(true);
  };

  const selectRecipe = async (recipe) => {
    try {
      const planId = await ensurePlan();
      if (!planId) { addToast("Could not create meal plan", "error"); return; }
      await axios.post(`${process.env.REACT_APP_API_URL}/api/meal-plans/${planId}/entries`, {
        recipe_id: recipe.id,
        day_of_week: modalSlot.day,
        meal_slot: modalSlot.meal,
      }, { headers: { Authorization: `Bearer ${token}` } });
      setShowModal(false);
      addToast(`${recipe.title} added to ${MEAL_LABELS[modalSlot.meal]}`, "success");
      fetchPlan();
    } catch (err) { addToast("Could not add meal", "error"); }
  };

  // MES-1: mark the selected slot as a meal eaten at the hostel mess
  const markMess = async () => {
    try {
      const planId = await ensurePlan();
      if (!planId) { addToast("Could not create meal plan", "error"); return; }
      await axios.post(`${process.env.REACT_APP_API_URL}/api/meal-plans/${planId}/entries`, {
        is_mess: true,
        day_of_week: modalSlot.day,
        meal_slot: modalSlot.meal,
      }, { headers: { Authorization: `Bearer ${token}` } });
      setShowModal(false);
      addToast(`${DAY_LABELS[modalSlot.day]} ${MEAL_LABELS[modalSlot.meal].toLowerCase()} marked as a mess meal`, "success");
      fetchPlan();
    } catch (err) { addToast("Could not mark as mess meal", "error"); }
  };

  const removeEntry = (day, meal) => {
    const key = `${day}-${meal}`;
    const entry = entries[key];
    if (!entry || !plan) return;
    setConfirmRemove({ entry, mealName: entry.is_mess ? "this mess meal" : (entry.title || "this meal") });
  };

  const confirmRemoveEntry = async () => {
    if (!confirmRemove) return;
    try {
      await axios.delete(`${process.env.REACT_APP_API_URL}/api/meal-plans/${plan.id}/entries/${confirmRemove.entry.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      addToast("Meal removed", "info");
      fetchPlan();
    } catch (err) { addToast("Could not remove meal", "error"); }
    setConfirmRemove(null);
  };

  const clearWeek = async () => {
    if (!plan || !plan.id) return;
    setClearing(true);
    const savedEntries = { ...entries };
    try {
      const deletePromises = Object.values(entries).map(entry =>
        axios.delete(`${process.env.REACT_APP_API_URL}/api/meal-plans/${plan.id}/entries/${entry.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      );
      await Promise.all(deletePromises);
      setEntries({});
      setUndoClearedEntries(savedEntries);
      addToast("Week cleared", "info", 6000, () => undoClear(savedEntries), "Undo");
      // Auto-clear undo state after 6s
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      undoTimerRef.current = setTimeout(() => setUndoClearedEntries(null), 6000);
    } catch (err) {
      addToast("Could not clear week", "error");
    }
    setClearing(false);
    setShowClearModal(false);
  };

  const undoClear = async (savedEntries) => {
    if (!plan || !plan.id || !savedEntries) return;
    try {
      const restorePromises = Object.values(savedEntries).map(entry =>
        axios.post(`${process.env.REACT_APP_API_URL}/api/meal-plans/${plan.id}/entries`, entry.is_mess
          ? { is_mess: true, day_of_week: entry.day_of_week, meal_slot: entry.meal_slot }
          : { recipe_id: entry.recipe_id, day_of_week: entry.day_of_week, meal_slot: entry.meal_slot },
          { headers: { Authorization: `Bearer ${token}` } })
      );
      await Promise.all(restorePromises);
      setUndoClearedEntries(null);
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      addToast("Meals restored!", "success");
      fetchPlan();
    } catch (err) {
      addToast("Could not restore meals", "error");
    }
  };

  const fillEmptySlots = async () => {
    if (recipes.length === 0) { addToast("No recipes available", "info"); return; }
    let filled = 0;
    const planId = await ensurePlan();
    if (!planId) return;
    for (const day of DAYS) {
      for (const meal of MEALS) {
        const key = `${day}-${meal}`;
        if (!entries[key]) {
          // Pick a random recipe
          const pick = recipes[Math.floor(Math.random() * recipes.length)];
          try {
            await axios.post(`${process.env.REACT_APP_API_URL}/api/meal-plans/${planId}/entries`, {
              recipe_id: pick.id, day_of_week: day, meal_slot: meal,
            }, { headers: { Authorization: `Bearer ${token}` } });
            filled++;
          } catch {}
        }
      }
    }
    if (filled > 0) {
      addToast(`Filled ${filled} empty slot${filled > 1 ? "s" : ""}!`, "success");
      fetchPlan();
    } else {
      addToast("All slots are already filled", "info");
    }
  };

  // MES-2: mess meals are not counted in the total, the budget or the list
  const cookedEntries = Object.values(entries).filter(e => !e.is_mess);
  const weekTotal  = cookedEntries.reduce((sum, e) => sum + (e.cost_per_serving ? parseFloat(e.cost_per_serving) : 0), 0);
  const mealCount = Object.keys(entries).length;
  const cookedCount = cookedEntries.length;
  const messCount = mealCount - cookedCount;
  // BUD-4: estimated savings compared with eating out for the same meals
  const eatingOutTotal = cookedCount * eatingOut.median;
  const savings = eatingOutTotal - weekTotal;
  const filteredRecipes = recipes.filter(r => r.title.toLowerCase().includes(modalSearch.toLowerCase()));

  if (loading) return <LoadingScreen message="Opening your planner..." />;

  if (!token) {
    return (
      <div className="um-inner-page">
        <div className="um-section um-bg-paper">
          <div className="um-container um-empty-state">
            <div className="um-empty-icon">📅</div>
            <h3>Sign in to use the Planner</h3>
            <p>Plan your meals for the week and stay on budget.</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="um-inner-page">

      <div className="um-page-banner um-bg-ink">
        <div className="um-container um-page-banner-inner">
          <p className="um-script um-script-light">chapter three</p>
          <h1 className="um-page-banner-title">Your Weekly Planner</h1>
          <p className="um-page-banner-sub">Plan your week, stay on budget</p>
        </div>
      </div>

      <div className="um-section um-bg-paper">
        <div className="um-container">

          {/* Week navigation */}
          <div className="um-week-nav">
            <button className="um-btn um-btn-outline um-btn-sm" onClick={() => setWeekOffset(weekOffset - 1)}>← Prev</button>
            <span className="um-week-label">{getWeekLabel()}</span>
            <button className="um-btn um-btn-outline um-btn-sm" onClick={() => setWeekOffset(weekOffset + 1)}>Next →</button>
            {weekOffset !== 0 && (
              <button className="um-btn um-btn-sm" style={{ background: "var(--um-mustard)", color: "var(--um-ink)", border: "none" }} onClick={() => setWeekOffset(0)}>
                This Week
              </button>
            )}
            {/* GCal — greyed out with "Coming Soon" badge */}
            <div style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
              <button
                className="um-btn um-btn-sm um-gcal-btn"
                disabled
                title="Google Calendar sync is coming soon"
                style={{ opacity: 0.5, cursor: "not-allowed", pointerEvents: "none" }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: 6 }}>
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
                Google Calendar
              </button>
              <span style={{ position: "absolute", top: "-8px", right: "-8px", background: "var(--um-mustard)", color: "var(--um-ink)", fontSize: "0.55rem", fontWeight: 700, padding: "0.1rem 0.4rem", borderRadius: "999px", letterSpacing: "0.08em", textTransform: "uppercase", whiteSpace: "nowrap" }}>
                Soon
              </span>
            </div>
            {/* Fill empty slots */}
            <button
              className="um-btn um-btn-sm"
              style={{ background: "rgba(42,30,18,0.08)", color: "var(--um-ink)", border: "1px solid rgba(42,30,18,0.2)" }}
              onClick={fillEmptySlots}
            >
              ✨ Fill Empty Slots
            </button>
            {mealCount > 0 && (
              <button
                className="um-btn um-btn-sm"
                style={{ background: "rgba(193,68,14,0.12)", color: "var(--um-terracotta)", border: "1px solid rgba(193,68,14,0.3)", marginLeft: "0.5rem" }}
                onClick={() => setShowClearModal(true)}
              >
                🗑 Clear Week
              </button>
            )}
          </div>

          {/* Live budget bar */}
          {user?.weekly_budget && (
            (() => {
              const budget = parseFloat(user.weekly_budget);
              const pct    = Math.min((weekTotal / budget) * 100, 100);
              const over   = weekTotal > budget;
              const barColor = pct < 70 ? "#7E8C5E" : pct < 100 ? "#DDA528" : "#C1440E";
              return (
                <div style={{ marginBottom: "1.5rem", padding: "1rem 1.25rem", background: "var(--um-paper-deep)", borderRadius: "12px", border: `1px solid ${over ? "rgba(193,68,14,0.3)" : "var(--um-border, rgba(42,30,18,0.12))"}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem", fontSize: "0.85rem", color: "var(--um-ink-muted)", fontFamily: "var(--um-sans)" }}>
                    <span>Weekly budget</span>
                    <span style={{ fontFamily: "var(--um-font-serif)", color: over ? "var(--um-terracotta)" : "var(--um-ink)", fontWeight: 700 }}>
                      {formatPrice(weekTotal)} / {formatPrice(budget)} {over && "⚠ Over budget!"}
                    </span>
                  </div>
                  <div style={{ height: "8px", background: "rgba(42,30,18,0.12)", borderRadius: "999px", overflow: "hidden" }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: barColor, borderRadius: "999px", transition: "width 0.4s ease" }} />
                  </div>
                </div>
              );
            })()
          )}

          {/* Planner grid */}
          <div className="um-planner-wrap">
            <div className="um-planner-grid">
              <div className="um-planner-corner" />
              {DAYS.map(day => (
                <div key={day} className="um-planner-day-header">{DAY_LABELS[day]}</div>
              ))}

              {MEALS.map(meal => (
                <React.Fragment key={meal}>
                  <div className="um-planner-meal-label" style={{ borderLeftColor: MEAL_COLORS[meal] }}>
                    {MEAL_LABELS[meal]}
                  </div>
                  {DAYS.map(day => {
                    const key = `${day}-${meal}`;
                    const entry = entries[key];
                    return (
                      <div
                        key={key}
                        className={`um-planner-cell ${entry ? "um-planner-cell-filled" : "um-planner-cell-empty"}`}
                        onClick={() => !entry && openModal(day, meal)}
                        style={entry?.is_mess ? { background: "rgba(126,140,94,0.12)", border: "1.5px dashed var(--um-sage, #7E8C5E)" } : undefined}
                      >
                        {entry?.is_mess ? (
                          <div className="um-planner-entry">
                            <span className="um-planner-entry-name" style={{ fontStyle: "italic", color: "#5C6B45" }}>🍛 Mess</span>
                            <span className="um-planner-entry-cost" style={{ color: "#5C6B45" }}>not counted</span>
                            <button
                              className="um-planner-remove-btn"
                              onClick={e => { e.stopPropagation(); removeEntry(day, meal); }}
                              aria-label="Remove mess meal"
                              title="Remove mess meal"
                            >
                              ✕
                            </button>
                          </div>
                        ) : entry ? (
                          <div className="um-planner-entry">
                            <span className="um-planner-entry-name">{entry.title}</span>
                            {entry.cost_per_serving && (
                              <span className="um-planner-entry-cost">
                                {formatPrice(entry.cost_per_serving)}
                              </span>
                            )}
                            {/* Better visible remove button */}
                            <button
                              className="um-planner-remove-btn"
                              onClick={e => { e.stopPropagation(); removeEntry(day, meal); }}
                              aria-label="Remove meal"
                              title="Remove meal"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <span className="um-planner-add">+</span>
                        )}
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>

            <div className="um-planner-summary">
              <div className="um-planner-total">
                Weekly total: <strong>{formatPrice(weekTotal)}</strong>
                <span style={{ display: "block", fontSize: "0.78rem", color: "var(--um-ink-muted)", fontWeight: 400, marginTop: "0.2rem" }}>
                  Estimated prices{plan?.prices_updated_at ? `, last updated ${formatPriceDate(plan.prices_updated_at)}` : ""}
                </span>
              </div>
              <div className="um-planner-count">
                {cookedCount}/21 meals planned{messCount > 0 && ` · ${messCount} at the mess`}
              </div>
            </div>
            {cookedCount > 0 && (
              <p style={{ margin: "0.75rem 0 0", fontSize: "0.9rem", color: "var(--um-ink-muted)", fontFamily: "var(--um-sans)" }}>
                {savings > 0
                  ? <>Eating out for these {cookedCount} meals would cost about {formatPrice(eatingOutTotal)}, so cooking saves you about <strong style={{ color: "#5C6B45" }}>{formatPrice(savings)}</strong> this week.</>
                  : <>Eating out for these {cookedCount} meals would cost about {formatPrice(eatingOutTotal)}.</>}
                {" "}(Based on {formatPrice(eatingOut.median)} per meal eaten out{eatingOut.sample_size > 0 ? `, the middle price of ${eatingOut.sample_size} meals on GIKI restaurant menus` : ""}.)
              </p>
            )}
          </div>

        </div>
      </div>

      {/* Add meal modal */}
      {showModal && (
        <div className="um-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="um-modal-box" onClick={e => e.stopPropagation()}>
            <h3 className="um-modal-title">
              Add {MEAL_LABELS[modalSlot.meal]} — {DAY_LABELS[modalSlot.day]}
            </h3>
            <button
              type="button"
              className="um-btn um-btn-outline"
              style={{ width: "100%", marginBottom: "0.75rem", borderStyle: "dashed" }}
              onClick={markMess}
            >
              🍛 I’ll eat this meal at the mess
            </button>
            <input
              className="um-modal-search"
              placeholder="Search recipes..."
              value={modalSearch}
              onChange={e => setModalSearch(e.target.value)}
              autoFocus
            />
            <div className="um-modal-recipe-list">
              {filteredRecipes.length === 0 ? (
                <p className="um-modal-empty">No recipes found</p>
              ) : (
                filteredRecipes.map(r => (
                  <div key={r.id} className="um-modal-recipe-item" onClick={() => selectRecipe(r)}>
                    <div>
                      <div className="um-modal-recipe-name">{r.title}</div>
                      <div className="um-modal-recipe-meta">{r.cuisine} · {r.prep_time} min · {r.difficulty}</div>
                    </div>
                    <span className="um-modal-recipe-cost">{formatPrice(r.cost_per_serving)}</span>
                  </div>
                ))
              )}
            </div>
            <button className="um-btn um-btn-outline" style={{ width: "100%", marginTop: "0.75rem" }} onClick={() => setShowModal(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Remove confirm */}
      {confirmRemove && (
        <div className="um-modal-overlay" onClick={() => setConfirmRemove(null)}>
          <div className="um-modal-box" onClick={e => e.stopPropagation()}>
            <h3 className="um-modal-title">Remove meal?</h3>
            <p className="um-modal-body">Remove <strong>{confirmRemove.mealName}</strong> from your plan?</p>
            <div className="um-modal-actions">
              <button className="um-btn um-btn-outline" onClick={() => setConfirmRemove(null)}>Cancel</button>
              <button className="um-btn um-btn-danger" onClick={confirmRemoveEntry}>Remove</button>
            </div>
          </div>
        </div>
      )}

      {/* Google Calendar — removed (button is now greyed-out with "Coming Soon" badge) */}

      {/* Clear week confirm */}
      {showClearModal && (
        <div className="um-modal-overlay" onClick={() => setShowClearModal(false)}>
          <div className="um-modal-box" onClick={e => e.stopPropagation()}>
            <h3 className="um-modal-title">Clear the whole week?</h3>
            <p className="um-modal-body">
              This will remove all <strong>{mealCount} slot{mealCount !== 1 ? "s" : ""}</strong> from your plan for {getWeekLabel()}. You'll have a few seconds to undo.
            </p>
            <div className="um-modal-actions">
              <button className="um-btn um-btn-outline" onClick={() => setShowClearModal(false)}>
                Keep meals
              </button>
              <button
                className="um-btn um-btn-danger"
                onClick={clearWeek}
                disabled={clearing}
              >
                {clearing ? "Clearing..." : "Yes, clear week"}
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default MealPlanner;
