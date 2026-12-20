import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ConsoleHeader } from "../components/MaintainerLayout";
import { formatPriceDate } from "../config/pricing";

// Maintainer console home (SRS 4.6): what needs checking first (DAT-4),
// how much of the price database is verified (DAT-1) and recent changes.
const API = process.env.REACT_APP_API_URL;
const UNIT = { g: "per 100 g", ml: "per 100 ml", each: "each" };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function AdminOverview() {
  const { user, token, formatPrice } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    axios.get(`${API}/api/admin/overview`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setData(res.data))
      .catch(() => setError(true));
  }, [token]);

  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  if (error) {
    return (
      <>
        <ConsoleHeader title="Overview" />
        <div className="mc-body"><div className="mc-panel mc-empty">Could not load the overview. Is the server running?</div></div>
      </>
    );
  }
  if (!data) {
    return (
      <>
        <ConsoleHeader title="Overview" subtitle={today} />
        <div className="mc-body"><div className="mc-panel mc-empty">Loading…</div></div>
      </>
    );
  }

  const ing = data.ingredients;
  const verified = ing.ingredients - ing.unverified;
  const pct = ing.ingredients ? Math.round((verified / ing.ingredients) * 100) : 0;

  return (
    <>
      <ConsoleHeader title={`${greeting()}, ${user.display_name}`} subtitle={today}>
        <span className="mc-chip">Prices go out of date after {data.stale_price_days} days</span>
      </ConsoleHeader>

      <div className="mc-body">
        <div className="mc-stats">
          <div className="mc-stat">
            <div className="mc-stat-n">{ing.ingredients}</div>
            <div className="mc-stat-label">Ingredients</div>
            <div className="mc-stat-note">in the price database</div>
          </div>
          <div className="mc-stat amber">
            <div className="mc-stat-n">{ing.unverified}</div>
            <div className="mc-stat-label">Not yet verified</div>
            <div className="mc-stat-note">seed estimates, never checked at a shop</div>
          </div>
          <div className={`mc-stat ${ing.stale ? "red" : "green"}`}>
            <div className="mc-stat-n">{ing.stale}</div>
            <div className="mc-stat-label">Out of date</div>
            <div className="mc-stat-note">last checked over {data.stale_price_days} days ago</div>
          </div>
          <div className="mc-stat">
            <div className="mc-stat-n">{data.recipes.team}</div>
            <div className="mc-stat-label">Team recipes</div>
            <div className="mc-stat-note">{data.recipes.team_needing_check} use a price that needs checking</div>
          </div>
        </div>

        <div className="mc-panel">
          <div className="mc-panel-head">
            <div>
              <h2>Verified prices</h2>
              <p className="mc-panel-sub">Students see every total as an estimate (DAT-5). The more prices are checked at a shop, the closer those estimates are.</p>
            </div>
            <Link to="/admin/prices?show=unverified" className="mc-link">Verify prices →</Link>
          </div>
          <div className="mc-meter" role="img" aria-label={`${verified} of ${ing.ingredients} prices verified`}>
            <span style={{ width: `${pct}%` }} />
          </div>
          <div className="mc-meter-legend">
            <span><b>{verified}</b> of {ing.ingredients} verified ({pct}%)</span>
            <span>{ing.unverified} to go</span>
          </div>
        </div>

        <div className="mc-two">
          <div className="mc-panel">
            <div className="mc-panel-head">
              <div>
                <h2>Check these next</h2>
                <p className="mc-panel-sub">Unverified or out-of-date prices, most-used first: fixing these improves the most recipes.</p>
              </div>
              <Link to="/admin/prices" className="mc-link">All prices →</Link>
            </div>
            {data.check_next.length === 0 ? (
              <div className="mc-empty">Nothing needs checking. Every price is verified and up to date.</div>
            ) : (
              <ul className="mc-list">
                {data.check_next.map((i) => (
                  <li key={i.id}>
                    <div>
                      <div className="mc-list-main">{i.name}</div>
                      <div className="mc-list-sub">{formatPrice(i.price_per_unit)} {UNIT[i.unit] || i.unit} · used in {i.recipe_count} recipes</div>
                    </div>
                    <Link to={`/admin/prices?q=${encodeURIComponent(i.name)}`} className="mc-btn sm">Check</Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mc-panel">
            <h2>Recent price updates</h2>
            <p className="mc-panel-sub">Every saved price records the date and who checked it (DAT-1).</p>
            {data.recent_updates.length === 0 ? (
              <div className="mc-empty">No prices have been checked yet.</div>
            ) : (
              <ul className="mc-list">
                {data.recent_updates.map((i) => (
                  <li key={i.id}>
                    <div>
                      <div className="mc-list-main">{i.name}</div>
                      <div className="mc-list-sub">by {i.verified_by} · {formatPriceDate(i.price_updated_at)}</div>
                    </div>
                    <span className="mc-num">{formatPrice(i.price_per_unit)} <span className="mc-sub">{UNIT[i.unit] || i.unit}</span></span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="mc-panel">
          <h2>Quick actions</h2>
          <p className="mc-panel-sub">Only data maintainers can change prices and team recipes (DAT-2, BR-6).</p>
          <div className="mc-actions">
            <Link to="/admin/prices" className="mc-btn primary">Update a price</Link>
            <Link to="/admin/prices#add" className="mc-btn">+ Add an ingredient</Link>
            <Link to="/admin/recipes" className="mc-btn">Review team recipes</Link>
          </div>
        </div>
      </div>
    </>
  );
}

export default AdminOverview;
