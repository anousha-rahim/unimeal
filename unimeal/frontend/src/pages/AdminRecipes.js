import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ConsoleHeader } from "../components/MaintainerLayout";

// Team recipes (DAT-2, DAT-3): the recipes the team maintains, with how far
// each cost per serving can be trusted given the prices behind it.
const API = process.env.REACT_APP_API_URL;

function PriceStatus({ r }) {
  if (r.ingredient_count === 0) return <span className="mc-badge amber">No ingredients listed</span>;
  if (r.stale_count > 0) return <span className="mc-badge red">{r.stale_count} out of date</span>;
  if (r.unverified_count > 0) return <span className="mc-badge amber">{r.unverified_count} of {r.ingredient_count} unverified</span>;
  return <span className="mc-badge green">All prices verified</span>;
}

function AdminRecipes() {
  const { token, formatPrice } = useAuth();
  const [recipes, setRecipes] = useState(null);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState("check");
  const [search, setSearch] = useState("");

  useEffect(() => {
    axios.get(`${API}/api/admin/recipes`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setRecipes(res.data.recipes))
      .catch(() => setError(true));
  }, [token]);

  const needsCheck = (r) => r.stale_count > 0 || r.unverified_count > 0 || r.ingredient_count === 0;
  const counts = useMemo(() => ({
    all: recipes?.length || 0,
    check: recipes?.filter(needsCheck).length || 0,
    ok: recipes?.filter((r) => !needsCheck(r)).length || 0,
  }), [recipes]);

  const shown = (recipes || []).filter((r) => {
    if (filter === "check" && !needsCheck(r)) return false;
    if (filter === "ok" && needsCheck(r)) return false;
    return r.title.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <>
      <ConsoleHeader title="Team recipes" subtitle="The recipes the team looks after. Costs are worked out from ingredient prices (DAT-3)." />

      <div className="mc-body">
        <div className="mc-panel">
          <div className="mc-toolbar">
            {[["check", "Cost needs checking"], ["ok", "Fully verified"], ["all", "All"]].map(([k, label]) => (
              <button key={k} type="button" className={`mc-tab ${filter === k ? "on" : ""}`} onClick={() => setFilter(k)}>
                {label}<b>{counts[k]}</b>
              </button>
            ))}
            <input className="mc-input mc-search" placeholder="Search recipes…" value={search}
              onChange={(e) => setSearch(e.target.value)} aria-label="Search recipes" />
          </div>
          <p className="mc-note">
            A recipe's cost is only as good as its ingredient prices. When you update a price, every team recipe
            that uses it is re-costed automatically. To edit a recipe's details, open it and use Edit.
          </p>

          {error && <div className="mc-empty">Could not load the recipes.</div>}
          {!recipes && !error && <div className="mc-empty">Loading…</div>}
          {recipes && (
            <div className="mc-table-wrap">
              <table className="mc-table">
                <thead>
                  <tr>
                    <th>Recipe</th>
                    <th className="mc-num">Serves</th>
                    <th className="mc-num">Cost / serving</th>
                    <th className="mc-num">Ingredients</th>
                    <th>Prices behind the cost</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {shown.length === 0 && (
                    <tr><td colSpan={6} className="mc-empty">Nothing to show here.</td></tr>
                  )}
                  {shown.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <div className="mc-recipe">
                          {r.image_url ? <img className="mc-thumb" src={r.image_url} alt="" loading="lazy" /> : <div className="mc-thumb" />}
                          <div>
                            <div style={{ fontWeight: 600 }}>{r.title}</div>
                            <div className="mc-sub">{r.cuisine || "—"}</div>
                          </div>
                        </div>
                      </td>
                      <td className="mc-num">{r.servings}</td>
                      <td className="mc-num">{formatPrice(r.cost_per_serving)}</td>
                      <td className="mc-num">{r.ingredient_count}</td>
                      <td><PriceStatus r={r} /></td>
                      <td style={{ textAlign: "right" }}>
                        <Link to={`/recipes/${r.id}`} className="mc-btn sm">Open</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default AdminRecipes;
