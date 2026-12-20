import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import axios from "axios";
import { useLocation, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import { ConsoleHeader, useConsole } from "../components/MaintainerLayout";
import { formatPriceDate } from "../config/pricing";

// SRS 4.6 PKR price database: the maintainer console's price list (DAT-1 to DAT-5)
const API = process.env.REACT_APP_API_URL;
const CATEGORIES = ["produce", "meat", "dairy", "pantry", "frozen", "other"];
const UNIT_LABEL = { g: "per 100 g", ml: "per 100 ml", each: "per item" };

function AdminPrices() {
  const { token, formatPrice } = useAuth();
  const { addToast } = useToast();
  const { refreshCounts } = useConsole() || {};
  const [params] = useSearchParams();
  const location = useLocation();
  const addRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [staleDays, setStaleDays] = useState(30);
  // Links from the Overview can pre-set the filter (?show=) or search (?q=)
  const [filter, setFilter] = useState(params.get("q") ? "all" : params.get("show") || "attention");
  const [search, setSearch] = useState(params.get("q") || "");
  const [editing, setEditing] = useState({}); // id -> draft price
  const [savingId, setSavingId] = useState(null);
  const [draft, setDraft] = useState({ name: "", category: "produce", unit: "g", price_per_unit: "" });

  const auth = useMemo(() => ({ headers: { Authorization: `Bearer ${token}` } }), [token]);

  const load = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/api/admin/ingredients`, auth);
      setItems(res.data.ingredients);
      setStaleDays(res.data.stale_price_days);
    } catch {
      addToast("Could not load prices", "error");
    } finally {
      setLoading(false);
    }
  }, [auth, addToast]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!loading && location.hash === "#add") addRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [loading, location.hash]);

  const counts = useMemo(() => ({
    all: items.length,
    stale: items.filter((i) => i.is_stale).length,
    unverified: items.filter((i) => i.is_unverified).length,
    attention: items.filter((i) => i.is_stale || i.is_unverified).length,
  }), [items]);

  const shown = items.filter((i) => {
    if (filter === "stale" && !i.is_stale) return false;
    if (filter === "unverified" && !i.is_unverified) return false;
    if (filter === "attention" && !(i.is_stale || i.is_unverified)) return false;
    return i.name.toLowerCase().includes(search.toLowerCase());
  });

  const stopEditing = (id) => setEditing((e) => { const n = { ...e }; delete n[id]; return n; });

  const afterChange = async () => { await load(); refreshCounts?.(); };

  const savePrice = async (item) => {
    setSavingId(item.id);
    try {
      const res = await axios.patch(`${API}/api/admin/ingredients/${item.id}`, { price_per_unit: editing[item.id] }, auth);
      addToast(`${item.name}: price saved${res.data.recipes_updated ? `, ${res.data.recipes_updated} recipe costs updated` : ""}`, "success");
      stopEditing(item.id);
      await afterChange();
    } catch (err) {
      addToast(err.response?.data?.error || "Could not save the price", "error");
    } finally { setSavingId(null); }
  };

  const verify = async (item) => {
    setSavingId(item.id);
    try {
      await axios.post(`${API}/api/admin/ingredients/${item.id}/verify`, {}, auth);
      addToast(`${item.name}: price confirmed`, "success");
      await afterChange();
    } catch (err) {
      addToast(err.response?.data?.error || "Could not verify the price", "error");
    } finally { setSavingId(null); }
  };

  const addIngredient = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/api/admin/ingredients`, draft, auth);
      addToast(`${draft.name} added`, "success");
      setDraft({ name: "", category: draft.category, unit: draft.unit, price_per_unit: "" });
      await afterChange();
    } catch (err) {
      addToast(err.response?.data?.error || "Could not add the ingredient", "error");
    }
  };

  return (
    <>
      <ConsoleHeader title="Ingredient prices" subtitle="Check prices at the shop, then update or confirm them here.">
        <span className="mc-chip">{counts.attention} need attention</span>
        <span className="mc-chip">Out of date after {staleDays} days</span>
      </ConsoleHeader>

      <div className="mc-body">
        <div className="mc-panel">
          <div className="mc-toolbar">
            {[["attention", "Needs attention"], ["stale", "Out of date"], ["unverified", "Not verified"], ["all", "All"]].map(([k, label]) => (
              <button key={k} type="button" className={`mc-tab ${filter === k ? "on" : ""}`} onClick={() => setFilter(k)}>
                {label}<b>{counts[k]}</b>
              </button>
            ))}
            <input className="mc-input mc-search" placeholder="Search ingredients…" value={search}
              onChange={(e) => setSearch(e.target.value)} aria-label="Search ingredients" />
          </div>
          <p className="mc-note">
            <b>Change price</b> saves a new price with today's date and your name, and re-costs the team recipes that use it.{" "}
            <b>Still correct</b> keeps the price and records that you checked it today.
          </p>

          {loading ? <div className="mc-empty">Loading…</div> : (
            <div className="mc-table-wrap">
              <table className="mc-table">
                <thead>
                  <tr>
                    <th>Ingredient</th>
                    <th className="mc-num">Price</th>
                    <th>Last checked</th>
                    <th>Checked by</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {shown.length === 0 && (
                    <tr><td colSpan={5} className="mc-empty">Nothing to show here.</td></tr>
                  )}
                  {shown.map((i) => {
                    const isEditing = editing[i.id] !== undefined;
                    return (
                      <tr key={i.id} className={i.is_stale ? "is-stale" : undefined}>
                        <td>
                          <div className="mc-name">{i.name}</div>
                          <div className="mc-sub">{i.category} · used in {i.recipe_count} recipe{i.recipe_count === 1 ? "" : "s"}</div>
                        </td>
                        <td className="mc-num">
                          {isEditing ? (
                            <input
                              type="number" min="0" step="0.5"
                              className="mc-input" style={{ width: 100, textAlign: "right" }}
                              value={editing[i.id]}
                              onChange={(e) => setEditing({ ...editing, [i.id]: e.target.value })}
                              onKeyDown={(e) => { if (e.key === "Enter") savePrice(i); if (e.key === "Escape") stopEditing(i.id); }}
                              aria-label={`New price for ${i.name}`}
                              autoFocus
                            />
                          ) : (
                            <span style={{ fontWeight: 600 }}>{formatPrice(i.price_per_unit)}</span>
                          )}
                          <div className="mc-sub">{UNIT_LABEL[i.unit] || i.unit}</div>
                        </td>
                        <td>
                          <div>{formatPriceDate(i.price_updated_at) || "—"}</div>
                          {i.is_stale && <span className="mc-badge red">{i.age_days} days old</span>}
                        </td>
                        <td>
                          {i.is_unverified ? <span className="mc-badge amber">Estimate, not verified</span> : <span className="mc-badge green">{i.verified_by}</span>}
                        </td>
                        <td style={{ whiteSpace: "nowrap", textAlign: "right" }}>
                          {isEditing ? (
                            <>
                              <button type="button" className="mc-btn primary sm" disabled={savingId === i.id} onClick={() => savePrice(i)}>Save</button>{" "}
                              <button type="button" className="mc-btn sm" onClick={() => stopEditing(i.id)}>Cancel</button>
                            </>
                          ) : (
                            <>
                              <button type="button" className="mc-btn sm" onClick={() => setEditing({ ...editing, [i.id]: String(Number(i.price_per_unit)) })}>Change price</button>{" "}
                              <button type="button" className="mc-btn sm" disabled={savingId === i.id} onClick={() => verify(i)} title="The price is still right: record today's date and your name">Still correct</button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Add ingredient (DAT-1) */}
        <div className="mc-panel" id="add" ref={addRef}>
          <h2>Add an ingredient</h2>
          <p className="mc-panel-sub">Saved with today's date and your name as the person who checked the price.</p>
          <form onSubmit={addIngredient} className="mc-form">
            <input className="mc-input" style={{ flex: "2 1 200px" }} placeholder="Name, e.g. shimla mirch" value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })} aria-label="Ingredient name" />
            <select className="mc-select" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} aria-label="Category">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="mc-select" value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value })} aria-label="Unit">
              <option value="g">Rs per 100 g</option>
              <option value="ml">Rs per 100 ml</option>
              <option value="each">Rs per item</option>
            </select>
            <input className="mc-input" style={{ width: 120 }} type="number" min="0" step="0.5" placeholder="Price (Rs)" value={draft.price_per_unit}
              onChange={(e) => setDraft({ ...draft, price_per_unit: e.target.value })} aria-label="Price in rupees" />
            <button className="mc-btn primary" type="submit" disabled={!draft.name.trim() || !(Number(draft.price_per_unit) > 0)}>Add ingredient</button>
          </form>
        </div>
      </div>
    </>
  );
}

export default AdminPrices;
