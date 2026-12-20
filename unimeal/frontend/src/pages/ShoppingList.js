import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import Footer from "../components/Footer";
import LoadingScreen from "../components/LoadingScreen";
import { formatPriceDate } from "../config/pricing";
import { CATEGORY_META, itemQuantityText } from "../config/shopping";


function ShoppingList() {
  const { token, formatPrice } = useAuth();
  const { addToast } = useToast();
  const [items, setItems] = useState([]);
  const [estimatedTotal, setEstimatedTotal] = useState(0);
  const [pricesUpdatedAt, setPricesUpdatedAt] = useState(null);
  const [planId, setPlanId] = useState(null);
  const [shoppingListId, setShoppingListId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  // Recipe picker — now supports MULTIPLE recipes
  const [allRecipes, setAllRecipes] = useState([]);
  const [selectedRecipes, setSelectedRecipes] = useState([]); // array of ids
  const [recipeSearch, setRecipeSearch] = useState("");
  const [showRecipePicker, setShowRecipePicker] = useState(false);

  // Clear list undo
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearedSnapshot, setClearedSnapshot] = useState(null);
  const [showUndoClear, setShowUndoClear] = useState(false);
  const undoClearTimer = useRef(null);
  const pendingClearPlan = useRef(null); // plan whose list is deleted once Undo expires
  const [portions, setPortions] = useState(1);

  // Custom items
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customRows, setCustomRows] = useState([{ name: "", quantity: "", price: "" }]);
  // Sort + completion celebration
  const [sortAZ, setSortAZ] = useState(false);
  const [showDone, setShowDone] = useState(false);

  useEffect(() => {
    if (token) {
      findPlanAndFetchList();
      fetchAllRecipes();
    } else {
      setLoading(false);
    }
  }, [token]);

  const getWeekStart = () => {
    const now = new Date();
    const day = now.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diff);
    return monday.toISOString().split("T")[0];
  };

  const findPlanAndFetchList = async () => {
    try {
      const weekStart = getWeekStart();
      const planRes = await axios.get(
        `${process.env.REACT_APP_API_URL}/api/meal-plans/${weekStart}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const id = planRes.data?.id;
      if (id) {
        setPlanId(id);
        await fetchShoppingList(id);
      } else {
        setItems([]);
      }
    } catch {
      setItems([]);
    }
    setLoading(false);
  };

  const fetchShoppingList = async (id) => {
    try {
      const res = await axios.get(
        `${process.env.REACT_APP_API_URL}/api/shopping-lists/${id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setItems(res.data.items || []);
      setEstimatedTotal(res.data.estimated_total || 0);
      setPricesUpdatedAt(res.data.prices_updated_at || null);
      setShoppingListId(res.data.id);
      setPortions(res.data.portions || 1);
    } catch {
      setItems([]);
      setEstimatedTotal(0);
    }
  };

  const fetchAllRecipes = async () => {
    try {
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/recipes`);
      setAllRecipes(res.data);
    } catch {}
  };

  const regenerate = async () => {
    setGenerating(true);
    try {
      await commitPendingClear(); // a pending clear must not delete the new list
      let id = planId;
      if (!id) {
        const weekStart = getWeekStart();
        try {
          const planRes = await axios.get(
            `${process.env.REACT_APP_API_URL}/api/meal-plans/${weekStart}`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          id = planRes.data?.id;
          setPlanId(id);
        } catch {
          addToast("No meal plan found for this week. Add meals to your Planner first.", "error");
          setGenerating(false);
          return;
        }
      }
      await axios.post(
        `${process.env.REACT_APP_API_URL}/api/shopping-lists/generate/${id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      addToast("Shopping list generated!", "success");
      await fetchShoppingList(id);
    } catch (err) {
      addToast(err.response?.data?.error || "Could not generate list.", "error");
    }
    setGenerating(false);
  };

  // This week's plan id, creating an empty plan if there is none yet,
  // so recipes and custom items can be saved to a list (SHP-6)
  const ensurePlanId = async () => {
    if (planId) return planId;
    const headers = { Authorization: `Bearer ${token}` };
    const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/meal-plans`, { week_start: getWeekStart() }, { headers });
    const id = res.data?.meal_plan?.id;
    setPlanId(id);
    return id;
  };

  // SHP-6: add the ingredients of the selected recipes to the saved list
  const generateForRecipes = async () => {
    if (selectedRecipes.length === 0) { addToast("Select at least one recipe", "info"); return; }
    setGenerating(true);
    try {
      await commitPendingClear();
      const id = await ensurePlanId();
      await axios.post(
        `${process.env.REACT_APP_API_URL}/api/shopping-lists/${id}/recipes`,
        { recipe_ids: selectedRecipes },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchShoppingList(id);
      addToast(`Ingredients added for ${selectedRecipes.length} recipe${selectedRecipes.length > 1 ? "s" : ""}!`, "success");
      setShowRecipePicker(false);
      setSelectedRecipes([]);
    } catch (err) {
      addToast(err.response?.data?.error || "Could not add those recipes.", "error");
    }
    setGenerating(false);
  };

  const toggleCheck = async (itemId) => {
    let updatedItems;
    setItems(prev => {
      updatedItems = prev.map(item => item.id === itemId ? { ...item, is_checked: !item.is_checked } : item);
      return updatedItems;
    });
    // Small delay to let state settle, then check if all done
    setTimeout(() => {
      setItems(current => {
        const allDone = current.length > 0 && current.every(i => i.is_checked);
        if (allDone) { setShowDone(true); setTimeout(() => setShowDone(false), 5000); }
        return current;
      });
    }, 50);
    try {
      await axios.patch(
        `${process.env.REACT_APP_API_URL}/api/shopping-lists/items/${itemId}/check`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch {}
  };

  // SHP-7: clear the list. It disappears at once; the server copy is
  // deleted when the 6-second Undo runs out (or sooner if the page closes).
  const commitPendingClear = async () => {
    const id = pendingClearPlan.current;
    if (!id) return;
    pendingClearPlan.current = null;
    if (undoClearTimer.current) clearTimeout(undoClearTimer.current);
    setShowUndoClear(false);
    setClearedSnapshot(null);
    try {
      await axios.delete(`${process.env.REACT_APP_API_URL}/api/shopping-lists/${id}`,
        { headers: { Authorization: `Bearer ${token}` } });
    } catch {
      addToast("Could not clear the list. Please try again.", "error");
      fetchShoppingList(id);
    }
  };

  const handleClearConfirmed = () => {
    setShowClearConfirm(false);
    setClearedSnapshot({ items: [...items], total: estimatedTotal });
    setItems([]);
    setEstimatedTotal(0);
    pendingClearPlan.current = planId;
    setShowUndoClear(true);
    if (undoClearTimer.current) clearTimeout(undoClearTimer.current);
    undoClearTimer.current = setTimeout(commitPendingClear, 6000);
  };

  const undoClear = () => {
    if (!clearedSnapshot) return;
    pendingClearPlan.current = null;
    if (undoClearTimer.current) clearTimeout(undoClearTimer.current);
    setItems(clearedSnapshot.items);
    setEstimatedTotal(clearedSnapshot.total);
    setClearedSnapshot(null);
    setShowUndoClear(false);
  };

  // Leaving the page during the Undo window still clears the list
  const commitRef = useRef(commitPendingClear);
  commitRef.current = commitPendingClear;
  useEffect(() => () => { commitRef.current(); }, []);

  // Add custom items to list
  const addCustomItems = async () => {
    const valid = customRows.filter(r => r.name.trim());
    if (!valid.length) { addToast("Add at least one item name", "info"); return; }
    try {
      await commitPendingClear();
      const id = await ensurePlanId();
      await axios.post(
        `${process.env.REACT_APP_API_URL}/api/shopping-lists/${id}/custom`,
        { items: valid.map(r => ({ name: r.name.trim(), quantity: r.quantity, price: r.price })) },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchShoppingList(id);
      setCustomRows([{ name: "", quantity: "", price: "" }]);
      setShowCustomForm(false);
      addToast(`${valid.length} custom item${valid.length > 1 ? "s" : ""} added!`, "success");
    } catch (err) {
      addToast(err.response?.data?.error || "Could not add those items.", "error");
    }
  };

  const grouped = {};
  items.forEach(item => {
    const cat = item.category || "other";
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(item);
  });
  // Apply A-Z sort within each category if enabled
  if (sortAZ) {
    Object.keys(grouped).forEach(cat => {
      grouped[cat].sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    });
  }

  const totalItems = items.length;
  const checkedCount = items.filter(i => i.is_checked).length;
  const progress = totalItems > 0 ? (checkedCount / totalItems) * 100 : 0;

  const filteredRecipes = allRecipes.filter(r =>
    r.title.toLowerCase().includes(recipeSearch.toLowerCase())
  );

  if (loading) return <LoadingScreen message="Checking the pantry..." />;

  const inputStyle = {
    background: "var(--um-paper)", border: "1.5px solid rgba(42,30,18,0.15)",
    borderRadius: "6px", padding: "0.55rem 0.75rem",
    fontFamily: "var(--um-sans)", fontSize: "0.9rem", color: "var(--um-ink)",
    outline: "none", width: "100%", boxSizing: "border-box",
  };

  return (
    <div className="um-inner-page">

      {/* Banner */}
      <div className="um-page-banner um-bg-ink">
        <div className="um-container um-page-banner-inner">
          <p className="um-script um-script-light">chapter four</p>
          <h1 className="um-page-banner-title">Shopping List</h1>
          {items.length > 0 && (
            <p className="um-page-banner-sub">
              {totalItems} items · Est. {formatPrice(estimatedTotal)} total
            </p>
          )}
        </div>
      </div>

      <div className="um-section um-bg-warm-white">
        <div className="um-container" style={{ maxWidth: 720 }}>

          {/* Action buttons */}
          <div style={{ display: "flex", justifyContent: "center", gap: "0.65rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
            <button className="um-btn um-btn-primary" onClick={regenerate} disabled={generating}>
              {generating ? "⏳ Generating…" : "📋 Generate from Planner"}
            </button>
            <button className="um-btn um-btn-outline" onClick={() => { setShowRecipePicker(s => !s); setShowCustomForm(false); }}>
              🍽 List for Recipes
            </button>
            <button className="um-btn um-btn-outline" onClick={() => { setShowCustomForm(s => !s); setShowRecipePicker(false); }}>
              ✏️ Custom Items
            </button>
            {items.length > 0 && (
              <button className="um-btn um-btn-outline" onClick={() => window.print()}>
                🖨 Print List
              </button>
            )}
            {items.length > 0 && (
              <button
                className="um-btn um-btn-outline"
                style={{ borderColor: "rgba(185,90,58,0.4)", color: "var(--um-terracotta)" }}
                onClick={() => setShowClearConfirm(true)}
              >
                🗑 Clear List
              </button>
            )}
          </div>

          {/* Completion celebration */}
          {showDone && (
            <div style={{ textAlign: "center", padding: "1.25rem", background: "rgba(126,140,94,0.15)", border: "1.5px solid rgba(126,140,94,0.4)", borderRadius: "14px", marginBottom: "1.5rem", animation: "um-fade-in 0.4s ease" }}>
              <div style={{ fontSize: "2rem", marginBottom: "0.4rem" }}>🎉</div>
              <p style={{ fontFamily: "var(--um-font-serif)", fontSize: "1.15rem", color: "#5c7a3e", fontWeight: 700, margin: 0 }}>You're ready to shop!</p>
              <p style={{ fontSize: "0.88rem", color: "rgba(42,30,18,0.6)", margin: "0.2rem 0 0" }}>Every item is checked off. Happy shopping!</p>
            </div>
          )}

          {/* Progress bar + sort toggle */}
          {totalItems > 0 && (
            <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", maxWidth: 400, margin: "0 auto 0.4rem" }}>
                <p className="um-shopping-progress-label" style={{ margin: 0 }}>
                  {checkedCount}/{totalItems} items checked — {Math.round(progress)}%
                </p>
                <button
                  onClick={() => setSortAZ(s => !s)}
                  style={{ background: "none", border: "1px solid rgba(42,30,18,0.2)", borderRadius: "999px", padding: "0.2rem 0.65rem", fontSize: "0.75rem", cursor: "pointer", color: "var(--um-ink-muted)", fontFamily: "var(--um-sans)", transition: "all 0.15s" }}
                  title="Sort items A–Z within categories"
                >
                  {sortAZ ? "A–Z ✓" : "A–Z"}
                </button>
              </div>
              <div className="um-shopping-progress-track" style={{ maxWidth: 400, margin: "0 auto" }}>
                <div className="um-shopping-progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {/* ── CLEAR CONFIRM MODAL ── */}
          {showClearConfirm && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(42,30,18,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 5000 }} onClick={() => setShowClearConfirm(false)}>
              <div style={{ background: "var(--um-cream)", borderRadius: "16px", padding: "2rem", maxWidth: 380, width: "90%", boxShadow: "0 16px 48px rgba(0,0,0,0.25)" }} onClick={e => e.stopPropagation()}>
                <h3 style={{ fontFamily: "var(--um-serif)", fontSize: "1.4rem", color: "var(--um-ink)", margin: "0 0 0.75rem" }}>Clear your list?</h3>
                <p style={{ color: "var(--um-ink-mute)", margin: "0 0 1.5rem", lineHeight: 1.6 }}>
                  Are you sure you want to clear your shopping list? You'll have 6 seconds to undo.
                </p>
                <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
                  <button onClick={() => setShowClearConfirm(false)} className="um-btn um-btn-outline">Cancel</button>
                  <button onClick={handleClearConfirmed} style={{ padding: "0.6rem 1.4rem", borderRadius: "999px", background: "#c0392b", color: "white", border: "none", fontWeight: 600, cursor: "pointer" }}>Yes, clear it</button>
                </div>
              </div>
            </div>
          )}

          {/* ── RECIPE PICKER (multi-select) ── */}
          {showRecipePicker && (
            <div className="um-recipe-picker-card" style={{ marginBottom: "1.5rem", padding: "1.25rem", borderRadius: "12px", background: "var(--um-paper)", border: "1.5px solid rgba(42,30,18,0.1)" }}>
              <h4 style={{ fontFamily: "var(--um-serif)", fontSize: "1.1rem", color: "var(--um-ink)", margin: "0 0 0.3rem" }}>Select recipes</h4>
              <p style={{ fontSize: "0.8rem", color: "var(--um-ink-mute)", margin: "0 0 0.85rem" }}>Pick one or more — ingredients will be added to your list.</p>
              <input
                className="um-modal-search"
                placeholder="Search recipes…"
                value={recipeSearch}
                onChange={e => setRecipeSearch(e.target.value)}
                style={{ width: "100%", boxSizing: "border-box", marginBottom: "0.75rem", ...inputStyle }}
              />
              <div style={{ maxHeight: 220, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.4rem", marginBottom: "0.85rem" }}>
                {filteredRecipes.map(r => {
                  const sel = selectedRecipes.includes(String(r.id));
                  return (
                    <label key={r.id} style={{
                      display: "flex", alignItems: "center", gap: "0.75rem",
                      padding: "0.55rem 0.75rem", borderRadius: "8px", cursor: "pointer",
                      background: sel ? "rgba(185,90,58,0.12)" : "transparent",
                      border: `1.5px solid ${sel ? "var(--um-terracotta)" : "transparent"}`,
                      transition: "all 0.15s",
                    }}>
                      <input type="checkbox" checked={sel}
                        onChange={() => setSelectedRecipes(prev =>
                          prev.includes(String(r.id)) ? prev.filter(x => x !== String(r.id)) : [...prev, String(r.id)]
                        )}
                        style={{ accentColor: "var(--um-terracotta)", width: 16, height: 16, flexShrink: 0 }}
                      />
                      <span style={{ flex: 1, fontFamily: "var(--um-serif)", fontSize: "0.95rem", color: "var(--um-ink)" }}>{r.title}</span>
                      <span style={{ fontSize: "0.8rem", color: "var(--um-terracotta)", fontWeight: 600, flexShrink: 0 }}>{formatPrice(r.cost_per_serving || 0)}</span>
                    </label>
                  );
                })}
              </div>
              <div style={{ display: "flex", gap: "0.65rem", alignItems: "center" }}>
                <button
                  className="um-btn um-btn-primary"
                  onClick={generateForRecipes}
                  disabled={generating || selectedRecipes.length === 0}
                >
                  {generating ? "Adding…" : `Add ${selectedRecipes.length > 0 ? `${selectedRecipes.length} ` : ""}recipe${selectedRecipes.length !== 1 ? "s" : ""} to list`}
                </button>
                <button className="um-btn um-btn-outline" onClick={() => { setShowRecipePicker(false); setSelectedRecipes([]); setRecipeSearch(""); }}>
                  Cancel
                </button>
                {selectedRecipes.length > 0 && (
                  <span style={{ fontSize: "0.8rem", color: "var(--um-ink-mute)", marginLeft: "auto" }}>
                    {selectedRecipes.length} selected
                  </span>
                )}
              </div>
            </div>
          )}

          {/* ── CUSTOM ITEMS FORM ── */}
          {showCustomForm && (
            <div style={{ marginBottom: "1.5rem", padding: "1.25rem", borderRadius: "12px", background: "var(--um-paper)", border: "1.5px solid rgba(42,30,18,0.1)" }}>
              <h4 style={{ fontFamily: "var(--um-serif)", fontSize: "1.1rem", color: "var(--um-ink)", margin: "0 0 0.3rem" }}>Add custom items</h4>
              <p style={{ fontSize: "0.8rem", color: "var(--um-ink-mute)", margin: "0 0 1rem" }}>
                Add extra groceries manually. These will {items.length > 0 ? "be added to your existing list" : "appear in your list"}.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", marginBottom: "0.85rem" }}>
                {customRows.map((row, i) => (
                  <div key={i} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr auto", gap: "0.5rem", alignItems: "center" }}>
                    <input
                      placeholder="Item name *"
                      value={row.name}
                      onChange={e => setCustomRows(prev => prev.map((r, j) => j === i ? { ...r, name: e.target.value } : r))}
                      style={inputStyle}
                    />
                    <input
                      placeholder="Qty"
                      value={row.quantity}
                      onChange={e => setCustomRows(prev => prev.map((r, j) => j === i ? { ...r, quantity: e.target.value } : r))}
                      style={inputStyle}
                    />
                    <input
                      placeholder="Rs Price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.price}
                      onChange={e => setCustomRows(prev => prev.map((r, j) => j === i ? { ...r, price: e.target.value } : r))}
                      style={inputStyle}
                    />
                    {customRows.length > 1 && (
                      <button onClick={() => setCustomRows(prev => prev.filter((_, j) => j !== i))}
                        style={{ background: "none", border: "none", color: "var(--um-ink-mute)", cursor: "pointer", fontSize: "1.1rem", padding: "0 0.25rem" }}>✕</button>
                    )}
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
                <button onClick={() => setCustomRows(prev => [...prev, { name: "", quantity: "", price: "" }])}
                  className="um-btn um-btn-outline" style={{ fontSize: "0.82rem" }}>
                  + Add another row
                </button>
                <button onClick={addCustomItems} className="um-btn um-btn-primary">
                  Add to list
                </button>
                <button onClick={() => { setShowCustomForm(false); setCustomRows([{ name: "", quantity: "", price: "" }]); }}
                  className="um-btn um-btn-outline">
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* ── SHOPPING LIST ITEMS ── */}
          {items.length === 0 ? (
            <div style={{ textAlign: "center", padding: "4rem 2rem", color: "var(--um-ink-mute)" }}>
              <div style={{ fontSize: "3rem", marginBottom: "1rem", color: "var(--um-terracotta)" }}>🛍</div>
              <h3 style={{ fontFamily: "var(--um-serif)", fontSize: "1.4rem", color: "var(--um-ink)", marginBottom: "0.5rem" }}>Your shopping list is empty</h3>
              <p style={{ fontSize: "0.9rem" }}>Click "Generate from Planner" above, pick some recipes, or add custom items.</p>
            </div>
          ) : (
            <div className="um-shopping-wrap">
              {Object.entries(grouped).map(([cat, catItems]) => {
                const meta = CATEGORY_META[cat] || CATEGORY_META.other;
                return (
                  <div key={cat} style={{ marginBottom: "1.5rem" }}>
                    <div className="um-shopping-cat-header" style={{
                      display: "flex", alignItems: "center", gap: "0.75rem",
                      borderBottom: `2px solid ${meta.color}`, paddingBottom: "0.4rem", marginBottom: "0.5rem",
                    }}>
                      <span style={{ height: 3, width: 24, background: meta.color, borderRadius: 2, flexShrink: 0 }} />
                      <span style={{ fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.2em", color: meta.color }}>
                        {meta.label}
                      </span>
                    </div>
                    {catItems.map(item => (
                      <div key={item.id} className="um-shopping-item" style={{
                        display: "flex", alignItems: "center", gap: "0.85rem",
                        padding: "0.6rem 0", borderBottom: "1px solid rgba(42,30,18,0.07)",
                        transition: "background 0.15s", borderRadius: "4px",
                        opacity: item.is_checked ? 0.45 : 1,
                      }}>
                        <div
                          className="um-shopping-checkbox"
                          onClick={() => toggleCheck(item.id)}
                          style={{
                            width: 22, height: 22, borderRadius: 4, flexShrink: 0, cursor: "pointer",
                            border: `2px solid ${item.is_checked ? "var(--um-terracotta)" : "rgba(42,30,18,0.25)"}`,
                            background: item.is_checked ? "var(--um-terracotta)" : "transparent",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            color: "white", fontSize: "0.75rem", transition: "all 0.2s",
                          }}
                        >
                          {item.is_checked ? "✓" : ""}
                        </div>
                        <span className="um-shopping-item-name" style={{
                          flex: 1, fontFamily: "var(--um-serif)", fontSize: "1rem", color: "var(--um-ink)",
                          textDecoration: item.is_checked ? "line-through" : "none",
                        }}>{item.name}</span>
                        {itemQuantityText(item) && (
                          <span className="um-shopping-item-qty" style={{ fontSize: "0.82rem", color: "var(--um-ink-mute)", flexShrink: 0 }}>
                            {itemQuantityText(item)}
                          </span>
                        )}
                        {item.estimated_cost != null && (
                          <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--um-ink)", flexShrink: 0 }}>
                            {formatPrice(item.estimated_cost)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })}

              {/* Total */}
              <p style={{ fontSize: "0.82rem", color: "var(--um-ink-mute)", textAlign: "center", fontStyle: "italic", marginTop: "1rem" }}>
                Estimated cost in PKR{pricesUpdatedAt ? `, using prices last updated ${formatPriceDate(pricesUpdatedAt)}` : ""}. Quantities are {portions > 1 ? `${portions} servings` : "one serving"} of each planned meal, so the total matches your planner.
              </p>
              <div className="um-shopping-total-row" style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                borderTop: "2px dashed rgba(42,30,18,0.2)", paddingTop: "1rem", marginTop: "0.5rem",
                fontFamily: "var(--um-serif)", fontSize: "1.2rem", color: "var(--um-ink)", fontWeight: 700,
              }}>
                <span>Estimated total</span>
                <span>{formatPrice(estimatedTotal)}</span>
              </div>
              <button className="um-btn um-btn-outline" onClick={() => window.print()}
                style={{ width: "100%", justifyContent: "center", marginTop: "1.25rem" }}>
                🖨 Print List
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── UNDO CLEAR TOAST ── */}
      {showUndoClear && (
        <div style={{
          position: "fixed", bottom: "5rem", left: "50%", transform: "translateX(-50%)",
          background: "var(--um-ink)", color: "var(--um-cream)",
          padding: "0.85rem 1.5rem", borderRadius: "999px",
          fontFamily: "var(--um-sans)", fontSize: "0.88rem",
          zIndex: 9999, boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
          display: "flex", alignItems: "center", gap: "1rem",
          animation: "um-fade-in 0.2s ease", whiteSpace: "nowrap",
        }}>
          <span>🗑 Shopping list cleared</span>
          <button onClick={undoClear} style={{
            background: "var(--um-terracotta)", color: "var(--um-cream)",
            border: "none", borderRadius: "999px", padding: "0.3rem 0.85rem",
            fontWeight: 700, cursor: "pointer", fontSize: "0.85rem",
          }}>Undo</button>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default ShoppingList;
