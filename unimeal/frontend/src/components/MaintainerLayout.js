import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { NavLink, Link, Outlet, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import "./maintainer.css";

// Maintainer console shell (SRS 4.6, DAT-2): its own sidebar layout, separate
// from the student pages. Only users with the data maintainer role get in.
const API = process.env.REACT_APP_API_URL;
const ConsoleContext = createContext(null);
export const useConsole = () => useContext(ConsoleContext);

// Header used at the top of every console page
export function ConsoleHeader({ title, subtitle, children }) {
  return (
    <header className="mc-top">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="mc-top-meta">{children}</div>
    </header>
  );
}

function MaintainerLayout() {
  const { user, token, loading, logout, isMaintainer } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [counts, setCounts] = useState(null);

  // Sidebar badges: how many prices need attention
  const refreshCounts = useCallback(async () => {
    if (!token) return;
    try {
      const res = await axios.get(`${API}/api/admin/overview`, { headers: { Authorization: `Bearer ${token}` } });
      setCounts({
        attention: res.data.ingredients.unverified + res.data.ingredients.stale,
        recipes: res.data.recipes.team_needing_check,
      });
    } catch { /* badges are optional */ }
  }, [token]);

  useEffect(() => { if (isMaintainer) refreshCounts(); }, [isMaintainer, refreshCounts]);
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);

  if (loading) return null;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;

  if (!isMaintainer) {
    return (
      <div className="mc-root" style={{ display: "block" }}>
        <div className="mc-locked">
          <div>
            <div style={{ fontSize: "2.5rem" }}>🔒</div>
            <h2 style={{ fontFamily: "var(--um-serif)" }}>For data maintainers only</h2>
            <p style={{ color: "var(--mc-muted)" }}>Only the team members who keep the price list up to date can open the maintainer console.</p>
            <Link to="/" className="mc-btn primary">Back to UniMeal</Link>
          </div>
        </div>
      </div>
    );
  }

  const item = (to, icon, label, count, end) => (
    <NavLink to={to} end={end} className={({ isActive }) => (isActive ? "active" : undefined)}>
      <span className="mc-nav-text"><span className="mc-nav-icon" aria-hidden="true">{icon}</span>{label}</span>
      {count > 0 && <span className="mc-count" title="Need checking">{count}</span>}
    </NavLink>
  );

  return (
    <ConsoleContext.Provider value={{ refreshCounts }}>
      <div className="mc-root">
        <aside className="mc-side">
          <Link to="/admin" className="mc-brand" aria-label="Maintainer console home">
            <span className="mc-brand-uni">Uni</span><span className="mc-brand-meal">Meal</span>
          </Link>
          <div className="mc-role">Maintainer console</div>

          <nav className="mc-nav" aria-label="Maintainer console">
            <div className="mc-nav-label">Price database</div>
            {item("/admin", "◧", "Overview", 0, true)}
            {item("/admin/prices", "₨", "Ingredient prices", counts?.attention)}
            {item("/admin/recipes", "▤", "Team recipes", counts?.recipes)}
          </nav>

          <div className="mc-side-foot">
            <div className="mc-user">
              <div className="mc-avatar">{user.display_name?.charAt(0).toUpperCase() || "?"}</div>
              <div style={{ minWidth: 0 }}>
                <div className="mc-user-name">{user.display_name}</div>
                <div className="mc-user-mail">{user.email}</div>
              </div>
            </div>
            <button type="button" className="mc-side-btn" onClick={toggleTheme}>{dark ? "☀︎ Light theme" : "☾ Dark theme"}</button>
            <Link to="/recipes" className="mc-side-btn">↗ Open student view</Link>
            <button type="button" className="mc-side-btn" onClick={() => { logout(); navigate("/login"); }}>Log out</button>
          </div>
        </aside>

        <main className="mc-main">
          <Outlet />
        </main>
      </div>
    </ConsoleContext.Provider>
  );
}

export default MaintainerLayout;
