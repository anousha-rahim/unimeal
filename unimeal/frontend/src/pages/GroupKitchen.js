import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import Footer from "../components/Footer";
import LoadingScreen from "../components/LoadingScreen";
import { formatPriceDate } from "../config/pricing";
import { CATEGORY_META, itemQuantityText } from "../config/shopping";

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
  padding: "1.4rem 1.5rem",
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
const heading = { margin: "0 0 0.5rem", fontFamily: "var(--um-serif)", color: "var(--um-ink)" };
const codeStyle = {
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
  fontSize: "1.9rem",
  fontWeight: 700,
  letterSpacing: "0.3em",
  color: "var(--um-ink)",
  background: "var(--um-paper)",
  border: "2px dashed var(--um-terracotta)",
  borderRadius: 10,
  padding: "0.35rem 0.4rem 0.35rem 0.7rem",
  display: "inline-block",
};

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

function Banner({ title, sub }) {
  return (
    <div className="um-page-banner um-bg-ink">
      <div className="um-container um-page-banner-inner">
        <p className="um-script um-script-light">cook together</p>
        <h1 className="um-page-banner-title">{title}</h1>
        <p className="um-page-banner-sub">{sub}</p>
      </div>
    </div>
  );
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
  const [joinCode, setJoinCode] = useState("");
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
      if (!res.data.group) setPlanData(null);
    } catch {
      addToast("Could not load your group", "error");
    }
  }, [token, addToast]);

  const loadPlan = useCallback(async (groupId, ws) => {
    try {
      const res = await axios.get(`${API}/api/groups/${groupId}/plan/${ws}`, { headers: { Authorization: `Bearer ${token}` } });
      setPlanData(res.data);
      setMembers(res.data.members);
    } catch (err) {
      // Removed from the group by someone else: fall back to the no-group view
      if (err.response?.status === 404) { setGroup(null); setPlanData(null); return; }
      addToast("Could not load the shared plan", "error");
    }
  }, [token, addToast]);

  // Invite preview works without logging in
  useEffect(() => {
    if (!code) { setInvite(null); return; }
    axios.get(`${API}/api/groups/invite/${encodeURIComponent(code)}`)
      .then((res) => setInvite(res.data))
      .catch((err) => setInvite({ error: err.response?.data?.error || "This invite link is not valid." }));
  }, [code]);

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    loadGroup().finally(() => setLoading(false));
    axios.get(`${API}/api/recipes`).then((r) => setRecipes(r.data)).catch(() => {});
  }, [token, loadGroup]);

  useEffect(() => {
    if (group) loadPlan(group.id, weekStart);
  }, [group, weekStart, loadPlan]);

  // ---- group actions ----
  const createGroup = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await axios.post(`${API}/api/groups`, { name: newName }, auth);
      addToast("Group created. Share the code with your roommates.", "success");
      setNewName("");
      await loadGroup();
    } catch (err) {
      addToast(err.response?.data?.error || "Could not create the group", "error");
    } finally { setBusy(false); }
  };

  const joinWith = async (codeOrLink) => {
    setBusy(true);
    try {
      const res = await axios.post(`${API}/api/groups/join`, { code: codeOrLink }, auth);
      addToast(res.data.message, "success");
      setJoinCode("");
      if (code) navigate("/group", { replace: true });
      await loadGroup();
    } catch (err) {
      addToast(err.response?.data?.error || "Could not join the group", "error");
    } finally { setBusy(false); }
  };

  const inviteLink = group ? `${window.location.origin}/group/join/${group.invite_code}` : "";

  const copy = async (text, what) => {
    try {
      await navigator.clipboard.writeText(text);
      addToast(`${what} copied`, "success");
    } catch {
      addToast("Copy failed: select it and copy it yourself", "error");
    }
  };

  const removeMember = async () => {
    const { member } = confirm;
    setConfirm(null);
    try {
      const res = await axios.delete(`${API}/api/groups/${group.id}/members/${member.id}`, auth);
      addToast(res.data.message, "success");
      if (member.id === user.id) await loadGroup();
      else loadPlan(group.id, weekStart);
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
    // Show the tick straight away, then confirm with the server
    setPlanData((pd) => ({
      ...pd,
      shopping_list: {
        ...pd.shopping_list,
        items: pd.shopping_list.items.map((i) => (i.id === item.id ? { ...i, is_checked: !i.is_checked } : i)),
      },
    }));
    try {
      await axios.patch(`${API}/api/shopping-lists/items/${item.id}/check`, {}, auth);
    } catch {
      addToast("Could not update the item", "error");
      loadPlan(group.id, weekStart);
    }
  };

  const whatsappText = () => {
    const list = planData.shopping_list;
    const lines = [
      `${group.name}: shopping list for ${weekLabel(weekStart)}`,
      "",
      ...list.items.map((i) => `• ${i.name}${itemQuantityText(i) ? `: ${itemQuantityText(i)}` : ""}${i.estimated_cost != null ? ` (${formatPrice(i.estimated_cost)})` : ""}`),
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

  // Logged out: show the invite (if any) and send them to log in / sign up,
  // coming back to this same page afterwards.
  if (!token) {
    const back = encodeURIComponent(code ? `/group/join/${code}` : "/group");
    return (
      <div className="um-inner-page">
        <Banner title="Group Kitchen" sub="Plan meals with your roommates and split the cost" />
        <div className="um-section um-bg-paper">
          <div className="um-container" style={{ maxWidth: 560 }}>
            <div style={{ ...card, textAlign: "center" }}>
              {code && invite && !invite.error ? (
                <>
                  <p style={muted}>You've been invited to join</p>
                  <h2 style={{ ...heading, fontSize: "1.8rem", margin: "0.3rem 0" }}>{invite.group.name}</h2>
                  <p style={{ ...muted, marginBottom: "1.25rem" }}>{invite.member_count} of {invite.max_members} places taken</p>
                </>
              ) : code && invite?.error ? (
                <p style={{ marginBottom: "1.25rem" }}>{invite.error}</p>
              ) : (
                <>
                  <div style={{ fontSize: "2.5rem" }}>👥</div>
                  <h2 style={heading}>Log in to use Group Kitchen</h2>
                  <p style={{ ...muted, marginBottom: "1.25rem" }}>Plan meals and split the shopping with your roommates.</p>
                </>
              )}
              <p style={{ ...muted, marginBottom: "0.9rem" }}>
                {code && !invite?.error ? "Log in or create an account, and you'll come straight back here to join." : ""}
              </p>
              <div style={{ display: "flex", gap: "0.6rem", justifyContent: "center", flexWrap: "wrap" }}>
                <Link to={`/login?next=${back}`} className="um-btn um-btn-primary">Log in</Link>
                <Link to={`/login?mode=signup&next=${back}`} className="um-btn um-btn-outline">Create an account</Link>
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const isCreator = group && members.some((m) => m.id === user.id && m.is_creator);
  const list = planData?.shopping_list;
  const filtered = recipes.filter((r) => r.title.toLowerCase().includes(search.toLowerCase()));

  // Shopping list grouped by category, like the personal Shopping List page
  const grouped = {};
  (list?.items || []).forEach((i) => { (grouped[i.category || "other"] = grouped[i.category || "other"] || []).push(i); });
  const totalItems = list?.items.length || 0;
  const checkedCount = (list?.items || []).filter((i) => i.is_checked).length;
  const progress = totalItems ? (checkedCount / totalItems) * 100 : 0;
  const hasCookedMeals = (planData?.entries || []).some((e) => !e.is_mess);

  return (
    <div className="um-inner-page">
      <Banner
        title={group ? group.name : "Group Kitchen"}
        sub={group ? "One shared plan, one shopping list, an even split" : "Plan meals with your roommates and split the cost"}
      />

      <div className="um-section um-bg-paper">
        <div className="um-container" style={{ display: "grid", gap: "1.5rem" }}>

          {/* Opened an invite link while logged in */}
          {code && invite && (
            <div style={{ ...card, borderColor: "var(--um-mustard)", borderWidth: 2 }}>
              {invite.error ? (
                <p style={{ margin: 0 }}>{invite.error}</p>
              ) : group && group.id === invite.group.id ? (
                <p style={{ margin: 0 }}>You're already in <strong>{invite.group.name}</strong>.</p>
              ) : group ? (
                <p style={{ margin: 0 }}>
                  You were invited to <strong>{invite.group.name}</strong>, but you're already in <strong>{group.name}</strong>. Leave it first to join.
                </p>
              ) : (
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "1rem", justifyContent: "space-between" }}>
                  <div>
                    <p style={muted}>You've been invited to join</p>
                    <h3 style={{ ...heading, fontSize: "1.5rem", margin: "0.15rem 0" }}>{invite.group.name}</h3>
                    <p style={muted}>{invite.member_count} of {invite.max_members} places taken</p>
                  </div>
                  <button className="um-btn um-btn-primary" onClick={() => joinWith(code)} disabled={busy || invite.member_count >= invite.max_members}>
                    {invite.member_count >= invite.max_members ? "Group is full" : "Join group"}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* No group yet: create one, or join with a code (GRP-1) */}
          {!group && (
            <div style={{ display: "grid", gap: "1.5rem", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
              <div style={card}>
                <h2 style={heading}>Start a group</h2>
                <p style={{ ...muted, marginBottom: "1rem" }}>
                  For 2 to 6 people. You'll get a short code to share with your roommates.
                </p>
                <form onSubmit={createGroup} style={{ display: "grid", gap: "0.6rem" }}>
                  <input
                    style={input}
                    placeholder="Group name, e.g. Hostel 7, Room 14"
                    value={newName}
                    maxLength={100}
                    onChange={(e) => setNewName(e.target.value)}
                    aria-label="Group name"
                  />
                  <button className="um-btn um-btn-primary" type="submit" disabled={busy || !newName.trim()}>Create group</button>
                </form>
              </div>
              <div style={card}>
                <h2 style={heading}>Join a group</h2>
                <p style={{ ...muted, marginBottom: "1rem" }}>
                  Enter the 6-character code a roommate gave you, or paste their invite link.
                </p>
                <form onSubmit={(e) => { e.preventDefault(); joinWith(joinCode); }} style={{ display: "grid", gap: "0.6rem" }}>
                  <input
                    style={{ ...input, textTransform: joinCode.includes("/") ? "none" : "uppercase", letterSpacing: joinCode.includes("/") ? "normal" : "0.2em", fontWeight: 600 }}
                    placeholder="e.g. K7P2QX"
                    value={joinCode}
                    maxLength={200}
                    onChange={(e) => setJoinCode(e.target.value)}
                    aria-label="Invite code or link"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <button className="um-btn um-btn-primary" type="submit" disabled={busy || !joinCode.trim()}>Join group</button>
                </form>
                <p style={{ ...muted, fontSize: "0.8rem", marginTop: "0.6rem" }}>You can be in one group at a time.</p>
              </div>
            </div>
          )}

          {group && (
            <>
              {/* Members and invite (GRP-1, GRP-5) */}
              <div style={{ ...card, display: "grid", gap: "1.5rem", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
                <div>
                  <h3 style={heading}>Members ({members.length}/{maxMembers})</h3>
                  <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                    {members.map((m) => (
                      <li key={m.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", padding: "0.5rem 0", borderBottom: "1px solid rgba(42,30,18,0.07)" }}>
                        <span style={{ fontFamily: "var(--um-serif)", fontSize: "1.05rem" }}>
                          {m.display_name}
                          {m.id === user.id && <span style={{ ...muted, fontFamily: "var(--um-sans)" }}> (you)</span>}
                          {m.is_creator && <span style={{ marginLeft: 8, fontSize: "0.72rem", fontFamily: "var(--um-sans)", background: "var(--um-mustard)", borderRadius: 999, padding: "2px 8px" }}>creator</span>}
                        </span>
                        {m.id === user.id ? (
                          <button className="um-btn um-btn-outline um-btn-sm" onClick={() => setConfirm({ kind: "leave", member: m })}>Leave</button>
                        ) : isCreator ? (
                          <button className="um-btn um-btn-outline um-btn-sm" onClick={() => setConfirm({ kind: "remove", member: m })}>Remove</button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                  {members.length === 1 && (
                    <p style={{ ...muted, marginTop: "0.75rem" }}>It's just you so far. Share the code to add your roommates.</p>
                  )}
                </div>
                <div>
                  <h3 style={heading}>Invite roommates</h3>
                  {members.length >= maxMembers ? (
                    <p style={muted}>The group is full.</p>
                  ) : (
                    <>
                      <p style={{ ...muted, marginBottom: "0.5rem" }}>They can enter this code on their Group page:</p>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                        <span style={codeStyle} aria-label="Invite code">{group.invite_code}</span>
                        <button className="um-btn um-btn-outline um-btn-sm" onClick={() => copy(group.invite_code, "Code")}>Copy code</button>
                      </div>
                      <p style={{ ...muted, margin: "0.9rem 0 0.4rem" }}>Or send them the link:</p>
                      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                        <button className="um-btn um-btn-primary um-btn-sm" onClick={() => copy(inviteLink, "Invite link")}>Copy link</button>
                        <a
                          className="um-btn um-btn-sm"
                          style={{ background: "#25D366", color: "#fff", border: "none" }}
                          href={`https://wa.me/?text=${encodeURIComponent(`Join my UniMeal group "${group.name}". Open ${inviteLink} or enter code ${group.invite_code} on the Group page.`)}`}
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
                  {weekOffset !== 0 && (
                    <button className="um-btn um-btn-sm" style={{ background: "var(--um-mustard)", color: "var(--um-ink)", border: "none" }} onClick={() => setWeekOffset(0)}>This week</button>
                  )}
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

              {/* Shared shopping list and split (GRP-3, GRP-4), styled like the Shopping List page */}
              <div className="um-bg-warm-white" style={{ ...card, padding: "2rem 1.5rem" }}>
                <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
                  <p className="um-script" style={{ margin: 0, color: "var(--um-terracotta)", fontSize: "1.4rem" }}>for the whole group</p>
                  <h2 style={{ ...heading, fontSize: "2rem", margin: "0 0 1rem" }}>Shared Shopping List</h2>
                  <div style={{ display: "flex", gap: "0.6rem", justifyContent: "center", flexWrap: "wrap" }}>
                    <button className="um-btn um-btn-primary" onClick={generateList} disabled={busy || !hasCookedMeals}>
                      {list ? "↻ Rebuild from this week" : "Build from this week's plan"}
                    </button>
                    {list && list.items.length > 0 && (
                      <a
                        className="um-btn"
                        style={{ background: "#25D366", color: "#fff", border: "none" }}
                        href={`https://wa.me/?text=${encodeURIComponent(whatsappText())}`}
                        target="_blank" rel="noopener noreferrer"
                      >Share on WhatsApp</a>
                    )}
                  </div>
                </div>

                {!list || totalItems === 0 ? (
                  <div style={{ textAlign: "center", padding: "2rem 1rem", color: "var(--um-ink-mute)" }}>
                    <div style={{ fontSize: "3rem", marginBottom: "0.75rem", color: "var(--um-terracotta)" }}>🛍</div>
                    <h3 style={{ ...heading, fontSize: "1.3rem" }}>No shared list yet</h3>
                    <p style={{ fontSize: "0.9rem", margin: 0 }}>
                      {hasCookedMeals ? "Build the list to combine every ingredient the group needs this week." : "Add meals to this week's plan first."}
                    </p>
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: "2rem", gridTemplateColumns: "minmax(0, 2fr) minmax(240px, 1fr)", alignItems: "start" }} className="um-group-list-grid">
                    <div>
                      <div style={{ marginBottom: "1.5rem" }}>
                        <p className="um-shopping-progress-label" style={{ margin: "0 0 0.4rem", textAlign: "center" }}>
                          {checkedCount}/{totalItems} items checked — {Math.round(progress)}%
                        </p>
                        <div className="um-shopping-progress-track" style={{ maxWidth: 400, margin: "0 auto" }}>
                          <div className="um-shopping-progress-fill" style={{ width: `${progress}%` }} />
                        </div>
                      </div>
                      <div className="um-shopping-wrap">
                        {Object.entries(grouped).map(([cat, catItems]) => {
                          const meta = CATEGORY_META[cat] || CATEGORY_META.other;
                          return (
                            <div key={cat} style={{ marginBottom: "1.5rem" }}>
                              <div className="um-shopping-cat-header" style={{ display: "flex", alignItems: "center", gap: "0.75rem", borderBottom: `2px solid ${meta.color}`, paddingBottom: "0.4rem", marginBottom: "0.5rem" }}>
                                <span style={{ height: 3, width: 24, background: meta.color, borderRadius: 2, flexShrink: 0 }} />
                                <span style={{ fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.2em", color: meta.color }}>{meta.label}</span>
                              </div>
                              {catItems.map((item) => (
                                <div key={item.id} className="um-shopping-item" style={{ display: "flex", alignItems: "center", gap: "0.85rem", padding: "0.6rem 0", borderBottom: "1px solid rgba(42,30,18,0.07)", opacity: item.is_checked ? 0.45 : 1 }}>
                                  <div
                                    className="um-shopping-checkbox"
                                    role="checkbox"
                                    aria-checked={item.is_checked}
                                    aria-label={item.name}
                                    tabIndex={0}
                                    onClick={() => toggleItem(item)}
                                    onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggleItem(item); } }}
                                    style={{
                                      width: 22, height: 22, borderRadius: 4, flexShrink: 0, cursor: "pointer",
                                      border: `2px solid ${item.is_checked ? "var(--um-terracotta)" : "rgba(42,30,18,0.25)"}`,
                                      background: item.is_checked ? "var(--um-terracotta)" : "transparent",
                                      display: "flex", alignItems: "center", justifyContent: "center",
                                      color: "white", fontSize: "0.75rem", transition: "all 0.2s",
                                    }}
                                  >{item.is_checked ? "✓" : ""}</div>
                                  <span className="um-shopping-item-name" style={{ flex: 1, fontFamily: "var(--um-serif)", fontSize: "1rem", color: "var(--um-ink)", textDecoration: item.is_checked ? "line-through" : "none" }}>{item.name}</span>
                                  <span className="um-shopping-item-qty" style={{ fontSize: "0.82rem", color: "var(--um-ink-mute)", flexShrink: 0 }}>{itemQuantityText(item)}</span>
                                  <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--um-ink)", flexShrink: 0, minWidth: 64, textAlign: "right" }}>{formatPrice(item.estimated_cost)}</span>
                                </div>
                              ))}
                            </div>
                          );
                        })}
                        <p style={{ fontSize: "0.82rem", color: "var(--um-ink-mute)", textAlign: "center", fontStyle: "italic", marginTop: "1rem" }}>
                          Estimated cost of raw ingredients in PKR{list.prices_updated_at ? `, using prices last updated ${formatPriceDate(list.prices_updated_at)}` : ""}.
                        </p>
                        <div className="um-shopping-total-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "2px dashed rgba(42,30,18,0.2)", paddingTop: "1rem", marginTop: "0.5rem", fontFamily: "var(--um-serif)", fontSize: "1.2rem", color: "var(--um-ink)", fontWeight: 700 }}>
                          <span>Estimated total</span>
                          <span>{formatPrice(list.estimated_total)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Split (GRP-3) */}
                    <div style={{ background: "var(--um-paper)", border: "1.5px solid rgba(42,30,18,0.1)", borderRadius: 12, padding: "1.25rem", position: "sticky", top: "6rem" }}>
                      <p className="um-script" style={{ margin: 0, color: "var(--um-terracotta)", fontSize: "1.25rem" }}>split evenly</p>
                      <h3 style={{ ...heading, fontSize: "1.3rem" }}>Each person pays</h3>
                      {planData.split.map((s) => (
                        <div key={s.user_id} style={{ display: "flex", justifyContent: "space-between", padding: "0.5rem 0", borderBottom: "1px dashed rgba(42,30,18,0.15)", fontFamily: "var(--um-serif)" }}>
                          <span>{s.display_name}{s.user_id === user.id ? " (you)" : ""}</span>
                          <strong>{formatPrice(s.share)}</strong>
                        </div>
                      ))}
                      <div style={{ display: "flex", justifyContent: "space-between", paddingTop: "0.6rem", fontWeight: 700 }}>
                        <span>Total</span><span>{formatPrice(list.estimated_total)}</span>
                      </div>
                      <p style={{ ...muted, fontSize: "0.78rem", marginTop: "0.6rem" }}>
                        Whole rupees. Any leftover rupee goes to the longest-standing members, so the shares add up exactly.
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
