import React, { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom";
import axios from "axios";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "./Toast";
import { useNotifications } from "../context/NotificationContext";
import SetBudgetModal from "./SetBudgetModal";

const DARK_HERO_PATHS  = ["/meal-planner", "/shopping-list", "/add-recipe", "/custom-meal-plan"];
const DARK_HERO_EXACT  = [];

function Navbar() {
  const { user, token, login, logout, formatPrice, currency, setCurrency, CURRENCIES } = useAuth();
  const { addToast } = useToast();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const location  = useLocation();
  const navigate  = useNavigate();
  const [scrolled,          setScrolled]          = useState(false);
  const [menuOpen,          setMenuOpen]          = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [userMenuOpen,      setUserMenuOpen]      = useState(false);
  const [budgetModalOpen,   setBudgetModalOpen]   = useState(false);
  const [currencyOpen,      setCurrencyOpen]      = useState(false);
  const [notifOpen,         setNotifOpen]         = useState(false);
  const userMenuRef   = useRef(null);
  const currencyRef   = useRef(null);
  const notifRef      = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setMenuOpen(false); setUserMenuOpen(false); }, [location.pathname]);

  useEffect(() => {
    if (logoutConfirmOpen) {
      document.documentElement.style.overflow = "hidden";
    } else {
      document.documentElement.style.overflow = "";
    }
    return () => { document.documentElement.style.overflow = ""; };
  }, [logoutConfirmOpen]);

  // Close menus on outside click
  useEffect(() => {
    const handler = (e) => {
      if (userMenuRef.current  && !userMenuRef.current.contains(e.target))  setUserMenuOpen(false);
      if (currencyRef.current  && !currencyRef.current.contains(e.target))  setCurrencyOpen(false);
      if (notifRef.current     && !notifRef.current.contains(e.target))     setNotifOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const isDarkPage = DARK_HERO_PATHS.some(p => location.pathname.startsWith(p)) ||
                     DARK_HERO_EXACT.some(p => location.pathname === p);
  const lightNav = isDarkPage && !scrolled;

  const isActive = (path) => (location.pathname === path ? "um-nav-link active" : "um-nav-link");

  const handleLogout = () => { setUserMenuOpen(false); setLogoutConfirmOpen(true); };
  const confirmLogout = () => {
    setLogoutConfirmOpen(false); setMenuOpen(false);
    logout();
    addToast("You've been logged out. See you soon!", "info");
  };
  const goToSavedRecipes = () => { setUserMenuOpen(false); navigate("/profile", { state: { scrollTo: "saved" } }); };
  const goToProfile      = () => { setUserMenuOpen(false); navigate("/profile"); };

  const handleSaveBudget = async (newBudget) => {
    try {
      await axios.patch(
        `${process.env.REACT_APP_API_URL}/api/auth/profile`,
        { weekly_budget: newBudget },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      login({ ...user, weekly_budget: newBudget }, token);
      addToast(`Budget set to ${formatPrice(newBudget, { decimals: 0 })}/week`, "success");
    } catch {
      addToast("Could not save budget", "error");
    }
    setBudgetModalOpen(false);
  };

  const budgetDisplay = user?.weekly_budget
    ? formatPrice(parseFloat(user.weekly_budget), { decimals: 0 })
    : null;

  return (
    <>
      <nav className={`um-nav ${scrolled ? "is-scrolled" : ""} ${lightNav ? "um-nav-light" : ""}`}>
        <div className="um-nav-inner">
          <button className="um-hamburger" onClick={() => setMenuOpen(o => !o)} aria-label="Open menu" style={{ marginLeft: "-0.25rem" }}>
            <span /><span /><span />
          </button>

          <Link to="/" className="um-brand" style={{ marginLeft: "0.35rem" }}>
            <span className="um-brand-serif">Uni</span>
            <span className="um-brand-script" style={{ color: "#C1440E" }}>Meal</span>
          </Link>

          <ul className="um-nav-links">
            <li><Link to="/recipes"       className={isActive("/recipes")}>Recipes</Link></li>
            {user && <li><Link to="/meal-planner"  className={isActive("/meal-planner")}>Planner</Link></li>}
            {user && <li><Link to="/shopping-list" className={isActive("/shopping-list")}>Shopping</Link></li>}
            {user && <li><Link to="/add-recipe"    className={isActive("/add-recipe")}>Add Recipe</Link></li>}
          </ul>

          <div className="um-nav-user" style={{ marginRight: "-0.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            {/* Notification Bell */}
            {user && (
              <div ref={notifRef} style={{ position: "relative" }}>
                <button
                  onClick={() => { setNotifOpen(o => !o); if (!notifOpen) markAllRead(); }}
                  aria-label="Notifications"
                  style={{
                    background: "none", border: "none", cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    width: "38px", height: "38px", borderRadius: "50%",
                    backgroundColor: lightNav ? "rgba(255,255,255,0.15)" : "rgba(42,30,18,0.1)",
                    transition: "background 0.2s", padding: 0, position: "relative",
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                    stroke={lightNav ? "#fff" : "var(--um-ink, #2A1E12)"}
                    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                  {unreadCount > 0 && (
                    <span style={{
                      position: "absolute", top: "4px", right: "4px",
                      width: "16px", height: "16px", borderRadius: "50%",
                      background: "var(--um-terracotta)", color: "#fff",
                      fontSize: "0.6rem", fontWeight: 700,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      lineHeight: 1, fontFamily: "var(--um-sans)",
                    }}>
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div style={{
                    position: "absolute", top: "calc(100% + 10px)", right: 0,
                    background: "#fff", borderRadius: "14px",
                    boxShadow: "0 8px 32px rgba(0,0,0,0.15)", width: "320px",
                    zIndex: 9999, overflow: "hidden",
                    border: "1px solid rgba(0,0,0,0.07)",
                    animation: "um-fade-in 0.18s ease",
                  }}>
                    <div style={{ padding: "0.85rem 1.1rem 0.65rem", borderBottom: "1px solid rgba(0,0,0,0.07)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <span style={{ fontFamily: "var(--um-font-serif)", fontSize: "0.95rem", fontWeight: 700, color: "var(--um-ink)" }}>🔔 Notifications</span>
                      {notifications.length > 0 && (
                        <button onClick={markAllRead} style={{ background: "none", border: "none", fontSize: "0.72rem", color: "var(--um-ink-muted)", cursor: "pointer", fontFamily: "var(--um-sans)" }}>
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div style={{ maxHeight: "340px", overflowY: "auto" }}>
                      {notifications.length === 0 ? (
                        <div style={{ padding: "2rem 1.25rem", textAlign: "center", color: "var(--um-ink-muted)", fontSize: "0.85rem" }}>
                          <div style={{ fontSize: "1.8rem", marginBottom: "0.5rem" }}>🔕</div>
                          No notifications yet
                        </div>
                      ) : (
                        notifications.map(n => (
                          <div
                            key={n.id}
                            onClick={() => { markRead(n.id); if (n.recipeId) { setNotifOpen(false); navigate(`/recipes/${n.recipeId}`); } }}
                            style={{
                              padding: "0.75rem 1.1rem",
                              borderBottom: "1px solid rgba(0,0,0,0.05)",
                              background: n.read ? "transparent" : "rgba(193,68,14,0.05)",
                              cursor: n.recipeId ? "pointer" : "default",
                              transition: "background 0.15s",
                              display: "flex", alignItems: "flex-start", gap: "0.65rem",
                            }}
                            onMouseEnter={e => { if (n.recipeId) e.currentTarget.style.background = "rgba(193,68,14,0.08)"; }}
                            onMouseLeave={e => { e.currentTarget.style.background = n.read ? "transparent" : "rgba(193,68,14,0.05)"; }}
                          >
                            <span style={{ fontSize: "1.1rem", flexShrink: 0, marginTop: "1px" }}>
                              {n.type === "review" ? "💬" : n.type === "rating" ? "⭐" : "🔔"}
                            </span>
                            <div style={{ flex: 1 }}>
                              <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--um-ink)", lineHeight: 1.4 }}>{n.message}</p>
                              <p style={{ margin: "0.2rem 0 0", fontSize: "0.68rem", color: "var(--um-ink-muted)", letterSpacing: "0.05em" }}>
                                {new Date(n.time).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} · {new Date(n.time).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                              </p>
                            </div>
                            {!n.read && <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "var(--um-terracotta)", flexShrink: 0, marginTop: "5px" }} />}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {user ? (
              <div ref={userMenuRef} style={{ position: "relative" }}>
                <button
                  onClick={() => setUserMenuOpen(o => !o)}
                  aria-label="User menu"
                  style={{
                    background: "none", border: "none", cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    width: "38px", height: "38px", borderRadius: "50%",
                    backgroundColor: lightNav ? "rgba(255,255,255,0.15)" : "rgba(42,30,18,0.1)",
                    transition: "background 0.2s", padding: 0,
                  }}
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
                    stroke={lightNav ? "#fff" : "var(--um-ink, #2A1E12)"}
                    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
                  </svg>
                </button>

                {userMenuOpen && (
                  <div style={{
                    position: "absolute", top: "calc(100% + 10px)", right: 0,
                    background: "#fff", borderRadius: "14px",
                    boxShadow: "0 8px 32px rgba(0,0,0,0.15)", minWidth: "220px",
                    zIndex: 9999, overflow: "hidden",
                    border: "1px solid rgba(0,0,0,0.07)",
                    animation: "um-fade-in 0.18s ease",
                  }}>
                    <div style={{ padding: "0.9rem 1.1rem 0.7rem", borderBottom: "1px solid rgba(0,0,0,0.07)" }}>
                      <div style={{ fontFamily: "var(--um-font-serif)", fontSize: "0.95rem", fontWeight: 700, color: "var(--um-ink)" }}>{user.display_name}</div>
                      <div style={{ fontSize: "0.78rem", color: "var(--um-ink-muted)", marginTop: "0.1rem" }}>{user.email}</div>
                    </div>

                    <div style={{ padding: "0.4rem 0" }}>
                      <button onClick={goToProfile}       style={menuItemStyle}><span style={{ marginRight: "0.6rem" }}>👤</span> Manage Account</button>
                      <button onClick={goToSavedRecipes}  style={menuItemStyle}><span style={{ marginRight: "0.6rem" }}>🔖</span> View Saved Recipes</button>
                      {/* Set Budget */}
                      <button onClick={() => { setUserMenuOpen(false); setBudgetModalOpen(true); }} style={menuItemStyle}>
                        <span style={{ marginRight: "0.6rem" }}>💷</span> Set Weekly Budget
                        {budgetDisplay && (
                          <span style={{ marginLeft: "auto", fontSize: "0.75rem", color: "var(--um-terracotta)", fontFamily: "var(--um-font-serif)", fontWeight: 600 }}>
                            {budgetDisplay}/wk
                          </span>
                        )}
                      </button>
                    </div>

                    <div style={{ padding: "0.4rem 0 0.4rem", borderTop: "1px solid rgba(0,0,0,0.07)" }}>
                      <button onClick={handleLogout} style={{ ...menuItemStyle, color: "#C1440E" }}>
                        <span style={{ marginRight: "0.6rem" }}>↩</span> Log Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/login"    className="um-btn um-btn-ghost um-btn-sm">Log In</Link>
                <Link to="/register" className="um-btn um-btn-primary um-btn-sm">Sign Up Free</Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hamburger drawer */}
      {menuOpen && (
        <div className="um-drawer-overlay" onClick={() => setMenuOpen(false)} style={{ animation: "um-fade-in 0.25s ease" }}>
          <div className="um-drawer" onClick={e => e.stopPropagation()} style={{ animation: "um-slide-in 0.32s cubic-bezier(0.2,0.8,0.2,1)" }}>
            <div className="um-drawer-header">
              <div className="um-brand">
                <span className="um-brand-serif" style={{ color: "rgba(242,231,207,0.92)" }}>Uni</span>
                <span className="um-brand-script" style={{ color: "#C1440E" }}>Meal</span>
              </div>
              <button className="um-drawer-close" onClick={() => setMenuOpen(false)}>✕</button>
            </div>

            {user && (
              <Link to="/profile" className="um-drawer-user" onClick={() => setMenuOpen(false)} style={{ textDecoration: "none" }}>
                <div className="um-drawer-avatar">{user.display_name?.charAt(0).toUpperCase() || "?"}</div>
                <div>
                  <div className="um-drawer-username">{user.display_name}</div>
                  <div className="um-drawer-email">{user.email}</div>
                </div>
              </Link>
            )}

            <nav className="um-drawer-nav">
              <p className="um-drawer-section-label">Pages</p>
              <Link to="/"                  className="um-drawer-link" onClick={() => setMenuOpen(false)}>Home</Link>
              <Link to="/recipes"           className="um-drawer-link" onClick={() => setMenuOpen(false)}>Browse Recipes</Link>
              {user && <Link to="/meal-planner"  className="um-drawer-link" onClick={() => setMenuOpen(false)}>Weekly Planner</Link>}
              {user && <Link to="/shopping-list" className="um-drawer-link" onClick={() => setMenuOpen(false)}>Shopping List</Link>}
              {user && <Link to="/add-recipe"    className="um-drawer-link" onClick={() => setMenuOpen(false)}>+ Add Recipe</Link>}
              {user && <Link to="/custom-meal-plan" className="um-drawer-link" onClick={() => setMenuOpen(false)}>Custom Meal Plan</Link>}
              {user && <Link to="/profile"   className="um-drawer-link" onClick={() => setMenuOpen(false)}>My Profile</Link>}
              {user && <Link to="/profile" state={{ scrollTo: "saved" }} className="um-drawer-link" onClick={() => setMenuOpen(false)}>🔖 Saved Recipes</Link>}
              {/* Set Weekly Budget */}
              {user && (
                <button
                  className="um-drawer-link"
                  style={{ width: "100%", textAlign: "left", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between" }}
                  onClick={() => { setMenuOpen(false); setBudgetModalOpen(true); }}
                >
                  <span>💷 Set Weekly Budget</span>
                  {budgetDisplay && (
                    <span style={{ fontSize: "0.8rem", opacity: 0.7, fontFamily: "var(--um-font-serif)" }}>{budgetDisplay}/wk</span>
                  )}
                </button>
              )}

              <p className="um-drawer-section-label" style={{ marginTop: "1.5rem" }}>Preferences</p>
              {/* Currency selector */}
              <div ref={currencyRef} style={{ position: "relative" }}>
                <button
                  className="um-drawer-link"
                  style={{ width: "100%", textAlign: "left", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between" }}
                  onClick={() => setCurrencyOpen(o => !o)}
                >
                  <span>💱 Currency</span>
                  <span style={{ fontSize: "0.8rem", opacity: 0.7, fontFamily: "var(--um-font-serif)" }}>{currency}</span>
                </button>
                {currencyOpen && (
                  <div style={{ background: "rgba(255,255,255,0.08)", borderRadius: "8px", margin: "0.25rem 0.75rem", overflow: "hidden" }}>
                    {Object.entries(CURRENCIES).map(([code, cfg]) => (
                      <button
                        key={code}
                        onClick={() => { setCurrency(code); setCurrencyOpen(false); addToast(`Currency set to ${cfg.label}`, "success"); }}
                        style={{
                          display: "block", width: "100%", textAlign: "left",
                          padding: "0.5rem 0.75rem", background: "none", border: "none",
                          color: code === currency ? "#C1440E" : "rgba(242,231,207,0.8)",
                          fontFamily: "var(--um-sans)", fontSize: "0.88rem", cursor: "pointer",
                        }}
                      >
                        {code === currency ? "✓ " : "  "}{cfg.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <p className="um-drawer-section-label" style={{ marginTop: "1.5rem" }}>Support</p>
              <a href="#faq" className="um-drawer-link" onClick={(e) => { e.preventDefault(); setMenuOpen(false); import("./HelpButton").then(m => m.openHelpDesk()); }}>FAQs / Help Center</a>
              <span style={{ display: "block", padding: "0.25rem 0.75rem", fontSize: "0.82rem", color: "rgba(242,231,207,0.6)" }}>support@unimeal.app</span>
              <span style={{ display: "block", padding: "0.25rem 0.75rem", fontSize: "0.82rem", color: "rgba(242,231,207,0.6)" }}>+92-3000-864625</span>
            </nav>

            <div className="um-drawer-footer">
              {user && (
                <button className="um-drawer-logout" onClick={handleLogout}>Log Out</button>
              )}
              {!user && (
                <Link to="/login" className="um-btn um-btn-primary" style={{ width: "100%", justifyContent: "center" }}>Log In</Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Logout confirmation modal */}
      {logoutConfirmOpen && ReactDOM.createPortal(
        <>
          <div onClick={() => setLogoutConfirmOpen(false)} style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)", background: "rgba(0,0,0,0.45)", zIndex: 9999 }} />
          <div className="um-modal-box" onClick={e => e.stopPropagation()}
            style={{ position: "fixed", top: "50vh", left: "50vw", transform: "translate(-50%, -50%)", width: "min(420px, calc(100vw - 2rem))", textAlign: "center", zIndex: 10000 }}
          >
            <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem" }}>👋</div>
            <h3 style={{ fontFamily: "var(--um-font-serif)", fontSize: "1.4rem", color: "var(--um-ink)", marginBottom: "0.5rem" }}>Leaving so soon?</h3>
            <p style={{ color: "var(--um-ink-muted)", fontSize: "0.95rem", marginBottom: "1.75rem" }}>Are you sure you want to log out?</p>
            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center" }}>
              <button className="um-btn um-btn-outline" onClick={() => setLogoutConfirmOpen(false)}>Stay logged in</button>
              <button className="um-btn um-btn-primary" onClick={confirmLogout} style={{ background: "var(--um-terracotta)" }}>Yes, log out</button>
            </div>
          </div>
        </>
      , document.body)}

      {/* Budget modal */}
      <SetBudgetModal
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        currentBudget={user?.weekly_budget ? parseFloat(user.weekly_budget) : null}
        onSave={handleSaveBudget}
      />
    </>
  );
}

const menuItemStyle = {
  display: "flex", alignItems: "center", width: "100%",
  padding: "0.6rem 1.1rem", background: "none", border: "none",
  cursor: "pointer", fontSize: "0.9rem", color: "var(--um-ink, #2A1E12)",
  fontFamily: "var(--um-sans, sans-serif)", textAlign: "left", transition: "background 0.15s",
};

export default Navbar;
