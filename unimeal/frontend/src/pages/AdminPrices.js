import React, { useState, useEffect, useCallback, useMemo } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import Footer from "../components/Footer";
import LoadingScreen from "../components/LoadingScreen";
import { formatPriceDate } from "../config/pricing";

// SRS 4.6 PKR price database: screens for data maintainers (DAT-1 to DAT-5)
const API = process.env.REACT_APP_API_URL;
const CATEGORIES = ["produce", "meat", "dairy", "pantry", "frozen", "other"];
const UNIT_LABEL = { g: "per 100 g", ml: "per 100 ml", each: "per item" };

const card = {
  background: "var(--um-warm-white)",
  border: "1px solid var(--um-border)",
  borderRadius: 12,
  padding: "1.25rem 1.4rem",
  boxShadow: "var(--um-shadow-soft)",
};
const field = {
  padding: "0.5rem 0.7rem",
  border: "2px solid var(--um-border)",
  borderRadius: 8,
  fontSize: "0.95rem",
  fontFamily: "var(--um-sans)",
  background: "#fff",
  color: "var(--um-ink)",
};
const th = { textAlign: "left", padding: "0.6rem 0.7rem", fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--um-ink-muted)", borderBottom: "2px solid var(--um-border)" };
const td = { padding: "0.55rem 0.7rem", borderBottom: "1px solid var(--um-border)", verticalAlign: "middle" };

function Badge({ color, children }) {
  return (
    <span style={{ fontSize: "0.72rem", fontWeight: 600, padding: "2px 8px", borderRadius: 999, background: color, color: "#2A1E12", whiteSpace: "nowrap" }}>
      {children}
    </span>
  );
}

function AdminPrices() {
  const { token, isMaintainer, formatPrice } = useAuth();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [items, setItems] = useState([]);
  const [staleDays, setStaleDays] = useState(30);
  const [filter, setFilter] = useState("attention");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState({}); // id -> draft price
  const [savingId, setSavingId] = useState(null);
  const [draft, setDraft] = useState({ name: "", category: "produce", unit: "g", price_per_unit: "" });

  const load = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/api/admin/ingredients`, { headers: { Authorization: `Bearer ${token}` } });
      setItems(res.data.ingredients);
      setStaleDays(res.data.stale_price_days);
      setForbidden(false);
    } catch (err) {
      if (err.response?.status === 403) setForbidden(true);
      else addToast("Could not load prices", "error");
    } finally {
      setLoading(false);
    }
  }, [token, addToast]);

  useEffect(() => {
    if (token) load();
    else setLoading(false);
  }, [token, load]);

  const counts = useMemo(() => ({
    stale: items.filter((i) => i.is_stale).length,
    unverified: items.filter((i) => i.is_unverified).length,
  }), [items]);

  const shown = items.filter((i) => {
    if (filter === "stale" && !i.is_stale) return false;
    if (filter === "unverified" && !i.is_unverified) return false;
    if (filter === "attention" && !(i.is_stale || i.is_unverified)) return false;
    return i.name.toLowerCase().includes(search.toLowerCase());
  });

  const auth = { headers: { Authorization: `Bearer ${token}` } };

  const savePrice = async (item) => {
    setSavingId(item.id);
    try {
      const res = await axios.patch(`${API}/api/admin/ingredients/${item.id}`, { price_per_unit: editing[item.id] }, auth);
      addToast(`${item.name}: price saved${res.data.recipes_updated ? `, ${res.data.recipes_updated} recipe costs updated` : ""}`, "success");
      setEditing((e) => { const n = { ...e }; delete n[item.id]; return n; });
      await load();
    } catch (err) {
      addToast(err.response?.data?.error || "Could not save the price", "error");
    } finally { setSavingId(null); }
  };

  const verify = async (item) => {
    setSavingId(item.id);
    try {
      await axios.post(`${API}/api/admin/ingredients/${item.id}/verify`, {}, auth);
      addToast(`${item.name}: price confirmed`, "success");
      await load();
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
      await load();
    } catch (err) {
      addToast(err.response?.data?.error || "Could not add the ingredient", "error");
    }
  };

  if (loading) return <LoadingScreen />;

  if (!token || forbidden || !isMaintainer) {
    return (
      <div className="um-inner-page">
        <div className="um-section um-bg-paper">
          <div className="um-container um-empty-state">
            <div className="um-empty-icon">🔒</div>
            <h2>For data maintainers only</h2>
            <p>Only the team members who keep the price list up to date can open this page.</p>
            <Link to="/" className="um-btn um-btn-primary">Back to home</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="um-inner-page">
      <div className="um-page-banner um-bg-ink">
        <div className="um-container um-page-banner-inner">
          <p className="um-script um-script-light">data maintainers</p>
          <h1 className="um-page-banner-title">Ingredient Prices</h1>
          <p className="um-page-banner-sub">Check prices at the market, then update or confirm them here</p>
        </div>
      </div>

      <div className="um-section um-bg-paper">
        <div className="um-container" style={{ display: "grid", gap: "1.5rem" }}>

          {/* Summary */}
          <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
            {[
              ["Ingredients", items.length, "var(--um-ink)"],
              [`Older than ${staleDays} days`, counts.stale, "var(--um-terracotta)"],
              ["Not yet verified", counts.unverified, "#9A7413"],
            ].map(([label, n, color]) => (
              <div key={label} style={card}>
                <div style={{ fontSize: "2rem", fontFamily: "var(--um-serif)", color }}>{n}</div>
                <div style={{ color: "var(--um-ink-muted)", fontSize: "0.9rem" }}>{label}</div>
              </div>
            ))}
          </div>

          {/* Table */}
          <div style={card}>
            <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center", marginBottom: "1rem" }}>
              {[["attention", "Needs attention"], ["stale", "Out of date"], ["unverified", "Not verified"], ["all", "All"]].map(([k, label]) => (
                <button
                  key={k}
                  className={`um-btn um-btn-sm ${filter === k ? "um-btn-primary" : "um-btn-outline"}`}
                  onClick={() => setFilter(k)}
                >{label}</button>
              ))}
              <input
                style={{ ...field, marginLeft: "auto", minWidth: 200 }}
                placeholder="Search ingredients..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search ingredients"
              />
            </div>
            <p style={{ margin: "0 0 0.75rem", color: "var(--um-ink-muted)", fontSize: "0.85rem" }}>
              A price is out of date when it was last checked more than {staleDays} days ago.
              Saving a new price records today's date and your name, and updates the cost of the team's recipes that use it.
            </p>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.95rem" }}>
                <thead>
                  <tr>
                    <th style={th}>Ingredient</th>
                    <th style={th}>Price (Rs)</th>
                    <th style={th}>Last checked</th>
                    <th style={th}>Checked by</th>
                    <th style={th}></th>
                  </tr>
                </thead>
                <tbody>
                  {shown.length === 0 && (
                    <tr><td style={{ ...td, color: "var(--um-ink-muted)" }} colSpan={5}>Nothing to show here.</td></tr>
                  )}
                  {shown.map((i) => {
                    const isEditing = editing[i.id] !== undefined;
                    return (
                      <tr key={i.id} style={i.is_stale ? { background: "rgba(185,90,58,0.08)" } : undefined}>
                        <td style={td}>
                          <div style={{ fontWeight: 600 }}>{i.name}</div>
                          <div style={{ fontSize: "0.78rem", color: "var(--um-ink-muted)" }}>
                            {i.category} · used in {i.recipe_count} recipe{i.recipe_count === 1 ? "" : "s"}
                          </div>
                        </td>
                        <td style={td}>
                          {isEditing ? (
                            <input
                              type="number" min="0" step="0.5"
                              style={{ ...field, width: 100 }}
                              value={editing[i.id]}
                              onChange={(e) => setEditing({ ...editing, [i.id]: e.target.value })}
                              onKeyDown={(e) => { if (e.key === "Enter") savePrice(i); if (e.key === "Escape") setEditing((x) => { const n = { ...x }; delete n[i.id]; return n; }); }}
                              aria-label={`New price for ${i.name}`}
                              autoFocus
                            />
                          ) : (
                            <span>{formatPrice(i.price_per_unit)}</span>
                          )}
                          <div style={{ fontSize: "0.75rem", color: "var(--um-ink-muted)" }}>{UNIT_LABEL[i.unit] || i.unit}</div>
                        </td>
                        <td style={td}>
                          <div>{formatPriceDate(i.price_updated_at) || "—"}</div>
                          {i.is_stale && <Badge color="rgba(185,90,58,0.3)">{i.age_days} days old</Badge>}
                        </td>
                        <td style={td}>
                          {i.is_unverified ? <Badge color="rgba(221,165,40,0.35)">Estimate, not verified</Badge> : i.verified_by}
                        </td>
                        <td style={{ ...td, whiteSpace: "nowrap", textAlign: "right" }}>
                          {isEditing ? (
                            <>
                              <button className="um-btn um-btn-primary um-btn-sm" disabled={savingId === i.id} onClick={() => savePrice(i)}>Save</button>{" "}
                              <button className="um-btn um-btn-outline um-btn-sm" onClick={() => setEditing((x) => { const n = { ...x }; delete n[i.id]; return n; })}>Cancel</button>
                            </>
                          ) : (
                            <>
                              <button className="um-btn um-btn-outline um-btn-sm" onClick={() => setEditing({ ...editing, [i.id]: String(Number(i.price_per_unit)) })}>Change price</button>{" "}
                              <button className="um-btn um-btn-outline um-btn-sm" disabled={savingId === i.id} onClick={() => verify(i)} title="The price is still right: record today's date and your name">Still correct</button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Add ingredient (DAT-1) */}
          <div style={card}>
            <h3 style={{ margin: "0 0 0.75rem", fontFamily: "var(--um-serif)" }}>Add an ingredient</h3>
            <form onSubmit={addIngredient} style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center" }}>
              <input style={{ ...field, flex: "2 1 180px" }} placeholder="Name, e.g. shimla mirch" value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })} aria-label="Ingredient name" />
              <select style={field} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} aria-label="Category">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select style={field} value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value })} aria-label="Unit">
                <option value="g">Rs per 100 g</option>
                <option value="ml">Rs per 100 ml</option>
                <option value="each">Rs per item</option>
              </select>
              <input style={{ ...field, width: 110 }} type="number" min="0" step="0.5" placeholder="Price (Rs)" value={draft.price_per_unit}
                onChange={(e) => setDraft({ ...draft, price_per_unit: e.target.value })} aria-label="Price in rupees" />
              <button className="um-btn um-btn-primary" type="submit" disabled={!draft.name.trim() || !(Number(draft.price_per_unit) > 0)}>Add</button>
            </form>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

export default AdminPrices;
