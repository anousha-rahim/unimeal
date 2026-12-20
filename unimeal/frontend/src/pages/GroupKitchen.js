import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import Footer from "../components/Footer";
import LoadingScreen from "../components/LoadingScreen";
import { formatPriceDate } from "../config/pricing";

// SRS 4.8 Group Kitchen (GRP-1 to GRP-5)
const API = process.env.REACT_APP_API_URL;
const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const DAY_LABELS = { monday: "Mon", tuesday: "Tue", wednesday: "Wed", thursday: "Thu", friday: "Fri", saturday: "Sat", sunday: "Sun" };
const MEALS = ["breakfast", "lunch", "dinner"];
const MEAL_COLORS = { breakfast: "#C1440E", lunch: "#DDA528", dinner: "#7E8C5E" };
const MEAL_LABELS = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner" };

const card = {
  background: "var(--um-warm-white)",
  border: "1px solid var(--um-border)",
  borderRadius: 12,
  padding: "1.25rem 1.4rem",
  boxShadow: "var(--um-shadow-soft)",
};
const input = {
  width: "100%",
  padding: "0.7rem 0.9rem",
  border: "2px solid var(--um-border)",
  borderRadius: 10,
  fontSize: "1rem",
  fontFamily: "var(--um-sans)",
  background: "#fff",
  color: "var(--um-ink)",
  boxSizing: "border-box",
};
const muted = { color: "var(--um-ink-muted)", fontSize: "0.9rem", margin: 0 };

function weekStartFor(offset) {
  const now = new Date();
  const day = now.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diff + offset * 7);
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, "0");
  const d = String(monday.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function weekLabel(weekStart) {
  const monday = new Date(weekStart + "T00:00:00");
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const fmt = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return `${fmt(monday)} — ${fmt(sunday)}`;
}

function fmtQty(q, unit) {
  const n = Number(q);
  if (unit === "each") return `${Math.ceil(n)}`;
  if (n >= 1000) return `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)} ${unit === "ml" ? "L" : "kg"}`;
  return `${Math.round(n)} ${unit}`;
}

function GroupKitchen() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { token, user, formatPrice } = useAuth();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [maxMembers, setMaxMembers] = useState(6);
  const [invite, setInvite] = useState(null);
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);

  const [weekOffset, setWeekOffset] = useState(0);
  const [planData, setPlanData] = useState(null);
  const [recipes, setRecipes] = useState([]);
  const [modalSlot, setModalSlot] = useState(null);
  const [search, setSearch] = useState("");
  const [confirm, setConfirm] = useState(null); // { kind: "leave" | "remove", member }

  const auth = { headers: { Authorization: `Bearer ${token}` } };
  const weekStart = weekStartFor(weekOffset);

  const loadGroup = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/api/groups/mine`, { headers: { Authorization: `Bearer ${token}` } });
      setGroup(res.data.group);
      setMembers(res.data.members || []);
      if (res.data.max_members) setMaxMembers(res.data.max_members);
    } catch {
      addToast("Could not load your group", "error");
    }
  }, [token, addToast]);

  const loadPlan = useCallback(async (groupId, ws) => {
    try {
      const res = await axios.get(`${API}/api/groups/${groupId}/plan/${ws}`, { headers: { Authorization: `Bearer ${token}` } });
      setPlanData(res.data);
      setMembers(res.data.members);
    } catch {
      addToast("Could not load the shared plan", "error");
    }
  }, [token, addToast]);

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    (async () => {
      await loadGroup();
      if (code) {
        try {
          const res = await axios.get(`${API}/api/groups/invite/${code}`, { headers: { Authorization: `Bearer ${token}` } });
          setInvite(res.data);
        } catch (err) {
          setInvite({ error: err.response?.data?.error || "This invite link is not valid." });
        }
      }
      setLoading(false);
    })();
    axios.get(`${API}/api/recipes`).then((r) => setRecipes(r.data)).catch(() => {});
  }, [token, code, loadGroup]);

  useEffect(() => {
    if (group) loadPlan(group.id, weekStart);
  }, [group, weekStart, loadPlan]);

  // ---- group actions ----
  const createGroup = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await axios.post(`${API}/api/groups`, { name: newName }, auth);
      addToast("Group created", "success");
      setNewName("");
      await loadGroup();
    } catch (err) {
      addToast(err.response?.data?.error || "Could not create the group", "error");
    } finally { setBusy(false); }
  };

  const joinGroup = async () => {
    setBusy(true);
    try {
      const res = await axios.post(`${API}/api/groups/join/${code}`, {}, auth);
      addToast(res.data.message, "success");
      setInvite(null);
      navigate("/group", { replace: true });
      await loadGroup();
    } catch (err) {
      addToast(err.response?.data?.error || "Could not join the group", "error");
    } finally { setBusy(false); }
  };

  const inviteLink = group ? `${window.location.origin}/group/join/${group.invite_code}` : "";

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      addToast("Invite link copied", "success");
    } catch {
      addToast("Copy failed: select the link and copy it yourself", "error");
    }
  };

  const removeMember = async () => {
    const { member } = confirm;
    setConfirm(null);
    try {
      const res = await axios.delete(`${API}/api/groups/${group.id}/members/${member.id}`, auth);
      addToast(res.data.message, "success");
      if (member.id === user.id) { setGroup(null); setPlanData(null); setMembers([]); }
      else loadPlan(group.id, weekStart);
      if (member.id === user.id) loadGroup();
    } catch (err) {
      addToast(err.response?.data?.error || "Could not update the group", "error");
    }
  };

  // ---- shared plan (GRP-2) ----
  const entryMap = {};
  (planData?.entries || []).forEach((e) => { entryMap[`${e.day_of_week}-${e.meal_slot}`] = e; });

  const addRecipe = async (recipe) => {
    try {
      await axios.post(`${API}/api/meal-plans/${planData.plan.id}/entries`, {
        recipe_id: recipe.id, day_of_week: modalSlot.day, meal_slot: modalSlot.meal,
      }, auth);
      addToast(`${recipe.title} added`, "success");
      setModalSlot(null);
      setSearch("");
      loadPlan(group.id, weekStart);
    } catch {
      addToast("Could not add the meal", "error");
    }
  };

  const removeEntry = async (entry) => {
    try {
      await axios.delete(`${API}/api/meal-plans/${planData.plan.id}/entries/${entry.id}`, auth);
      loadPlan(group.id, weekStart);
    } catch {
      addToast("Could not remove the meal", "error");
    }
  };

  // ---- shared shopping list (GRP-3, GRP-4) ----
  const generateList = async () => {
    setBusy(true);
    try {
      await axios.post(`${API}/api/shopping-lists/generate/${planData.plan.id}`, {}, auth);
      addToast("Shared shopping list ready", "success");
      await loadPlan(group.id, weekStart);
    } catch (err) {
      addToast(err.response?.data?.error || "Could not build the list", "error");
    } finally { setBusy(false); }
  };

  const toggleItem = async (item) => {
    try {
      await axios.patch(`${API}/api/shopping-lists/items/${item.id}/check`, {}, auth);
      loadPlan(group.id, weekStart);
    } catch {
      addToast("Could not update the item", "error");
    }
  };

  const whatsappText = () => {
    const list = planData.shopping_list;
    const lines = [
      `${group.name}: shopping list for ${weekLabel(weekStart)}`,
      "",
      ...list.items.map((i) => `• ${i.name}: ${fmtQty(i.total_quantity, i.unit)} (${formatPrice(i.estimated_cost)})`),
      "",
      `Total: ${formatPrice(list.estimated_total)}`,
      ...planData.split.map((s) => `${s.display_name}: ${formatPrice(s.share)}`),
      "",
      "Estimated prices, from UniMeal",
    ];
    return lines.join("\n");
  };

  // ---------------- render ----------------
  if (loading) return <LoadingScreen />;

  if (!token) {
    return (
      <div className="um-inner-page">
        <div className="um-section um-bg-paper">
          <div className="um-container um-empty-state">
            <div className="um-empty-icon">👥</div>
            <h2>Log in to use Group Kitchen</h2>
            <p>Plan meals and split the shopping with your roommates.</p>
            <Link to="/login" className="um-btn um-btn-primary">Log in</Link>
          </div>
        </div>
      </div>
    );
  }

  const isCreator = group && members.some((m) => m.id === user.id && m.is_creator);
  const list = planData?.shopping_list;
  const filtered = recipes.filter((r) => r.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="um-inner-page">
      <div className="um-page-banner um-bg-ink">
        <div className="um-container um-page-banner-inner">
          <p className="um-script um-script-light">cook together</p>
          <h1 className="um-page-banner-title">{group ? group.name : "Group Kitchen"}</h1>
          <p className="um-page-banner-sub">
            {group ? "One shared plan, one shopping list, an even split" : "Plan meals with your roommates and split the cost"}
          </p>
        </div>
      </div>

      <div className="um-section um-bg-paper">
        <div className="um-container" style={{ display: "grid", gap: "1.5rem" }}>

          {/* Invite link opened */}
          {invite && (
            <div style={{ ...card, borderColor: "var(--um-mustard)" }}>
              {invite.error ? (
                <p style={{ margin: 0 }}>{invite.error}</p>
              ) : group && group.id === invite.group.id ? (
                <p style={{ margin: 0 }}>You are already in <strong>{invite.group.name}</strong>.</p>
              ) : group ? (
                <p style={{ margin: 0 }}>
                  You were invited to <strong>{invite.group.name}</strong>, but you are already in <strong>{group.name}</strong>. Leave it first to join.
                </p>
              ) : (
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "1rem", justifyContent: "space-between" }}>
                  <div>
                    <h3 style={{ margin: "0 0 0.25rem", fontFamily: "var(--um-serif)" }}>Join {invite.group.name}?</h3>
                    <p style={muted}>{invite.member_count} of {invite.max_members} places taken</p>
                  </div>
                  <button className="um-btn um-btn-primary" onClick={joinGroup} disabled={busy || invite.member_count >= invite.max_members}>
                    {invite.member_count >= invite.max_members ? "Group is full" : "Join group"}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* No group yet: create one (GRP-1) */}
          {!group && (
            <div style={{ ...card, maxWidth: 560 }}>
              <h2 style={{ margin: "0 0 0.4rem", fontFamily: "var(--um-serif)" }}>Start a group</h2>
              <p style={{ ...muted, marginBottom: "1rem" }}>
                Create a group for 2 to 6 people, then send your roommates the invite link. You can be in one group at a time.
              </p>
              <form onSubmit={createGroup} style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                <input
                  style={{ ...input, flex: "1 1 220px", width: "auto" }}
                  placeholder="Group name, e.g. Hostel 7, Room 14"
                  value={newName}
                  maxLength={100}
                  onChange={(e) => setNewName(e.target.value)}
                  aria-label="Group name"
                />
                <button className="um-btn um-btn-primary" type="submit" disabled={busy || !newName.trim()}>Create group</button>
              </form>
            </div>
          )}

          {group && (
            <>
              {/* Members and invite (GRP-1, GRP-5) */}
              <div style={{ ...card, display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
                <div>
                  <h3 style={{ margin: "0 0 0.6rem", fontFamily: "var(--um-serif)" }}>Members ({members.length}/{maxMembers})</h3>
                  <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.45rem" }}>
                    {members.map((m) => (
                      <li key={m.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
                        <span>
                          {m.display_name}
                          {m.id === user.id && <span style={muted}> (you)</span>}
                          {m.is_creator && <span style={{ marginLeft: 6, fontSize: "0.75rem", background: "var(--um-mustard)", borderRadius: 999, padding: "1px 8px" }}>creator</span>}
                        </span>
                        {m.id === user.id ? (
                          <button className="um-btn um-btn-outline um-btn-sm" onClick={() => setConfirm({ kind: "leave", member: m })}>Leave</button>
                        ) : isCreator ? (
                          <button className="um-btn um-btn-outline um-btn-sm" onClick={() => setConfirm({ kind: "remove", member: m })}>Remove</button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 style={{ margin: "0 0 0.6rem", fontFamily: "var(--um-serif)" }}>Invite roommates</h3>
                  {members.length >= maxMembers ? (
                    <p style={muted}>The group is full.</p>
                  ) : (
                    <>
                      <input style={{ ...input, fontSize: "0.85rem" }} readOnly value={inviteLink} onFocus={(e) => e.target.select()} aria-label="Invite link" />
                      <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.6rem", flexWrap: "wrap" }}>
                        <button className="um-btn um-btn-primary um-btn-sm" onClick={copyInvite}>Copy link</button>
                        <a
                          className="um-btn um-btn-outline um-btn-sm"
                          href={`https://wa.me/?text=${encodeURIComponent(`Join my UniMeal group "${group.name}": ${inviteLink}`)}`}
                          target="_blank" rel="noopener noreferrer"
                        >Send on WhatsApp</a>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Shared weekly plan (GRP-2) */}
              <div>
                <div className="um-week-nav" style={{ marginBottom: "1rem" }}>
                  <button className="um-btn um-btn-outline um-btn-sm" onClick={() => setWeekOffset(weekOffset - 1)}>← Prev</button>
                  <span className="um-week-label">{weekLabel(weekStart)}</span>
                  <button className="um-btn um-btn-outline um-btn-sm" onClick={() => setWeekOffset(weekOffset + 1)}>Next →</button>
                </div>
                <p style={{ ...muted, marginBottom: "0.75rem" }}>
                  Every member can add and remove meals here. This plan is separate from your personal planner.
                </p>
                <div className="um-planner-wrap">
                  <div className="um-planner-grid">
                    <div className="um-planner-corner" />
                    {DAYS.map((d) => <div key={d} className="um-planner-day-header">{DAY_LABELS[d]}</div>)}
                    {MEALS.map((meal) => (
                      <React.Fragment key={meal}>
                        <div className="um-planner-meal-label" style={{ borderLeftColor: MEAL_COLORS[meal] }}>{MEAL_LABELS[meal]}</div>
                        {DAYS.map((day) => {
                          const entry = entryMap[`${day}-${meal}`];
                          return (
                            <div
                              key={day + meal}
                              className={`um-planner-cell ${entry ? "um-planner-cell-filled" : "um-planner-cell-empty"}`}
                              onClick={() => !entry && planData && setModalSlot({ day, meal })}
                            >
                              {entry ? (
                                <div className="um-planner-entry">
                                  <span className="um-planner-entry-name">{entry.is_mess ? "🍛 Mess" : entry.title}</span>
                                  {!entry.is_mess && entry.cost_per_serving && (
                                    <span className="um-planner-entry-cost">{formatPrice(entry.cost_per_serving)}/serving</span>
                                  )}
                                  <button
                                    className="um-planner-remove-btn"
                                    onClick={(e) => { e.stopPropagation(); removeEntry(entry); }}
                                    aria-label="Remove meal" title="Remove meal"
                                  >✕</button>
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
                </div>
              </div>

              {/* Shared shopping list and split (GRP-3, GRP-4) */}
              <div style={card}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.75rem" }}>
                  <h3 style={{ margin: 0, fontFamily: "var(--um-serif)" }}>Shared shopping list</h3>
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    <button
                      className="um-btn um-btn-primary um-btn-sm"
                      onClick={generateList}
                      disabled={busy || !(planData?.entries || []).some((e) => !e.is_mess)}
                    >
                      {list ? "Rebuild list" : "Build list from this week"}
                    </button>
                    {list && list.items.length > 0 && (
                      <a
                        className="um-btn um-btn-sm"
                        style={{ background: "#25D366", color: "#fff", border: "none" }}
                        href={`https://wa.me/?text=${encodeURIComponent(whatsappText())}`}
                        target="_blank" rel="noopener noreferrer"
                      >Share on WhatsApp</a>
                    )}
                  </div>
                </div>

                {!list ? (
                  <p style={muted}>Add meals to the plan, then build the list. It combines every ingredient the group needs for the week.</p>
                ) : (
                  <div style={{ display: "grid", gap: "1.5rem", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
                    <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.3rem" }}>
                      {list.items.map((i) => (
                        <li key={i.id}>
                          <label style={{ display: "flex", gap: "0.6rem", alignItems: "center", cursor: "pointer", textDecoration: i.is_checked ? "line-through" : "none", opacity: i.is_checked ? 0.55 : 1 }}>
                            <input type="checkbox" checked={i.is_checked} onChange={() => toggleItem(i)} />
                            <span style={{ flex: 1 }}>{i.name} <span style={muted}>· {fmtQty(i.total_quantity, i.unit)}</span></span>
                            <span>{formatPrice(i.estimated_cost)}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                    <div>
                      <div style={{ fontSize: "1.1rem", marginBottom: "0.75rem" }}>
                        Total: <strong>{formatPrice(list.estimated_total)}</strong>
                        <p style={{ ...muted, fontSize: "0.78rem" }}>
                          Estimated prices{list.prices_updated_at ? `, last updated ${formatPriceDate(list.prices_updated_at)}` : ""}
                        </p>
                      </div>
                      <h4 style={{ margin: "0 0 0.4rem", fontFamily: "var(--um-serif)" }}>Each person pays</h4>
                      <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.3rem" }}>
                        {planData.split.map((s) => (
                          <li key={s.user_id} style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px dashed var(--um-border)", paddingBottom: "0.3rem" }}>
                            <span>{s.display_name}{s.user_id === user.id ? " (you)" : ""}</span>
                            <strong>{formatPrice(s.share)}</strong>
                          </li>
                        ))}
                      </ul>
                      <p style={{ ...muted, fontSize: "0.78rem", marginTop: "0.5rem" }}>
                        Split evenly in whole rupees. Any leftover rupee goes to the earliest members, so the shares add up to the total.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Recipe picker */}
      {modalSlot && (
        <div className="um-modal-overlay" onClick={() => setModalSlot(null)}>
          <div className="um-modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 className="um-modal-title">Add {MEAL_LABELS[modalSlot.meal]} — {DAY_LABELS[modalSlot.day]}</h3>
            <input className="um-modal-search" placeholder="Search recipes..." value={search} onChange={(e) => setSearch(e.target.value)} autoFocus />
            <div className="um-modal-recipe-list">
              {filtered.length === 0 ? <p className="um-modal-empty">No recipes found</p> : filtered.map((r) => (
                <div key={r.id} className="um-modal-recipe-item" onClick={() => addRecipe(r)}>
                  <div>
                    <div className="um-modal-recipe-name">{r.title}</div>
                    <div className="um-modal-recipe-meta">{r.cuisine} · {r.servings} servings · {r.prep_time} min</div>
                  </div>
                  <span className="um-modal-recipe-cost">{formatPrice(r.cost_per_serving)}</span>
                </div>
              ))}
            </div>
            <button className="um-btn um-btn-outline" style={{ width: "100%", marginTop: "0.75rem" }} onClick={() => setModalSlot(null)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Leave / remove confirmation (GRP-5) */}
      {confirm && (
        <div className="um-modal-overlay" onClick={() => setConfirm(null)}>
          <div className="um-modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 className="um-modal-title">{confirm.kind === "leave" ? "Leave this group?" : `Remove ${confirm.member.display_name}?`}</h3>
            <p className="um-modal-body">
              {confirm.kind === "leave"
                ? (members.length === 1
                    ? "You are the last member, so the group and its shared plans will be deleted."
                    : "You will lose access to the shared plan and list. Your personal planner is not affected.")
                : "They will lose access to the shared plan and list. Their personal planner is not affected."}
            </p>
            <div className="um-modal-actions">
              <button className="um-btn um-btn-outline" onClick={() => setConfirm(null)}>Cancel</button>
              <button className="um-btn um-btn-danger" onClick={removeMember}>{confirm.kind === "leave" ? "Leave" : "Remove"}</button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default GroupKitchen;
