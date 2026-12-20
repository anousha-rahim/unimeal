import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

import { useToast } from "../components/Toast";
import { useTempRecipes } from "../context/TempRecipesContext";
import LoadingScreen from "../components/LoadingScreen";
import Footer from "../components/Footer";

/* ─── Filter Dropdown (pill-style like feast-finder) ─── */
function FilterDropdown({ label, options, value, onChange }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const h = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const active = value !== "";
  const displayLabel = active ? (options.find(o => o.value === value)?.label || value) : label;

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <button type="button" onClick={() => setOpen(o => !o)}
        style={{
          display: "inline-flex", alignItems: "center", gap: "0.5rem",
          padding: "0.55rem 1.1rem", borderRadius: "999px",
          border: `2px solid ${active ? "var(--um-terracotta)" : "rgba(42,30,18,0.25)"}`,
          background: active ? "var(--um-terracotta)" : "var(--um-cream)",
          color: active ? "var(--um-cream)" : "var(--um-ink)",
          fontFamily: "var(--um-sans)", fontSize: "0.85rem", fontWeight: 600,
          cursor: "pointer", transition: "all 0.2s", letterSpacing: "0.02em", whiteSpace: "nowrap",
        }}
      >
        <span>{displayLabel}</span>
        <span style={{ fontSize: "0.65rem", transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>▼</span>
      </button>
      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 8px)", left: 0, minWidth: "180px",
          background: "var(--um-paper)",
          border: "1.5px solid rgba(42,30,18,0.18)", borderRadius: "16px",
          boxShadow: "0 8px 32px rgba(42,30,18,0.22)", zIndex: 200,
          overflow: "auto", maxHeight: "260px", padding: "0.35rem 0",
        }}>
          {options.map(o => (
            <button key={o.value} type="button"
              onClick={() => { onChange(o.value); setOpen(false); }}
              style={{
                display: "block", width: "100%", padding: "0.65rem 1rem",
                background: value === o.value ? "rgba(185,90,58,0.12)" : "transparent",
                border: "none", textAlign: "left",
                fontFamily: "var(--um-serif)", fontSize: "0.95rem",
                color: value === o.value ? "#B95A3A" : "var(--um-ink)",
                cursor: "pointer", transition: "background 0.12s",
              }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(42,30,18,0.07)"}
              onMouseLeave={e => e.currentTarget.style.background = value === o.value ? "rgba(185,90,58,0.12)" : "transparent"}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Price Filter Dropdown ──────────────────────────── */
function PriceFilter({ value, onChange }) {
  const { formatPrice, currencySymbol } = useAuth();
  const [open, setOpen] = useState(false);
  const [localPrice, setLocalPrice] = useState(1000);
  const wrapRef = useRef(null);
  const MAX = 1000; // PKR per serving

  React.useEffect(() => { if (!value) setLocalPrice(MAX); }, [value]);

  useEffect(() => {
    const h = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const active = value !== "" && parseFloat(value) < MAX;
  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <button type="button" onClick={() => setOpen(o => !o)}
        style={{
          display: "inline-flex", alignItems: "center", gap: "0.5rem",
          padding: "0.55rem 1.1rem", borderRadius: "999px",
          border: `2px solid ${active ? "var(--um-terracotta)" : "rgba(42,30,18,0.25)"}`,
          background: active ? "var(--um-terracotta)" : "var(--um-cream)",
          color: active ? "var(--um-cream)" : "var(--um-ink)",
          fontFamily: "var(--um-sans)", fontSize: "0.85rem", fontWeight: 600,
          cursor: "pointer", transition: "all 0.2s", whiteSpace: "nowrap",
        }}
      >
        <span>{active ? `Under ${formatPrice(parseFloat(value))}` : "Any price"}</span>
        <span style={{ fontSize: "0.65rem", transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>▼</span>
      </button>
      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 8px)", left: 0, width: "280px",
          background: "var(--um-paper)", border: "1.5px solid rgba(42,30,18,0.18)",
          borderRadius: "16px", boxShadow: "0 8px 32px rgba(42,30,18,0.25)",
          zIndex: 200, padding: "1.25rem",
        }}>
          <p style={{ fontFamily: "var(--um-script)", fontSize: "1.4rem", color: "var(--um-terracotta)", lineHeight: 1, margin: "0 0 0.2rem" }}>budget</p>
          <h4 style={{ fontFamily: "var(--um-serif)", fontSize: "1.1rem", color: "var(--um-ink)", margin: "0 0 1rem" }}>Per serving</h4>
          <input type="range" min="50" max={MAX} step="25"
            value={localPrice}
            onChange={e => setLocalPrice(parseFloat(e.target.value))}
            onMouseUp={e => onChange(parseFloat(e.target.value))}
            onTouchEnd={e => onChange(parseFloat(e.target.value))}
            style={{ width: "100%", accentColor: "#B95A3A" }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.2em", color: "rgba(42,30,18,0.55)", marginTop: "0.5rem" }}>
            <span>{formatPrice(50)}</span>
            <span style={{ color: "#B95A3A", fontWeight: 700 }}>{formatPrice(localPrice)}</span>
            <span>{formatPrice(MAX)}+</span>
          </div>
          <button type="button" onClick={() => { onChange(""); setLocalPrice(MAX); setOpen(false); }}
            style={{ marginTop: "1rem", width: "100%", fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.2em", color: "rgba(42,30,18,0.5)", background: "none", border: "none", borderTop: "1px dashed rgba(42,30,18,0.25)", paddingTop: "0.75rem", cursor: "pointer" }}
          >
            Reset
          </button>
        </div>
      )}
    </div>
  );
}

/* ─── Meal Type Pills ────────────────────────────────── */
function MealTypePills({ value, onChange }) {
  const types = ["Breakfast", "Lunch", "Dinner"];
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
      <span style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--um-ink-mute)" }}>Meal:</span>
      {types.map(t => {
        const key = t.toLowerCase();
        const active = value.includes(key);
        return (
          <button key={t} type="button"
            onClick={() => onChange(prev => prev.includes(key) ? prev.filter(x => x !== key) : [...prev, key])}
            style={{
              padding: "0.3rem 0.85rem", borderRadius: "999px",
              border: `2px solid ${active ? "var(--um-terracotta)" : "rgba(42,30,18,0.2)"}`,
              background: active ? "var(--um-terracotta)" : "transparent",
              color: active ? "var(--um-cream)" : "var(--um-ink-soft)",
              fontFamily: "var(--um-sans)", fontSize: "0.8rem", fontWeight: active ? 700 : 400,
              cursor: "pointer", transition: "all 0.2s",
            }}
          >
            {t}
          </button>
        );
      })}
    </div>
  );
}

/* ─── Recipe Flip Card ───────────────────────────────── */
function RecipeFlipCard({ recipe, index, onSave, token }) {
  const { formatPrice } = useAuth();
  const [flipped, setFlipped] = useState(false);
  const [saved, setSaved] = useState(recipe.is_saved || false);
  const navigate = useNavigate();
  const { addToast } = useToast();
  const tilt = index % 2 === 0 ? -1.2 : 1.4;

  const avgRating = recipe.avg_rating > 0 ? recipe.avg_rating : null;

  const handleView = (e) => {
    e.stopPropagation();
    sessionStorage.setItem("recipes-scroll", window.scrollY);
    navigate(`/recipes/${recipe.id}`);
  };

  const handleSave = async (e) => {
    e.stopPropagation();
    if (!token) { addToast("Please log in to save recipes", "info"); return; }
    try {
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/recipes/${recipe.id}/save`, {},
        { headers: { Authorization: `Bearer ${token}` } });
      setSaved(res.data.saved);
      if (res.data.saved) {
        addToast(
          "Recipe saved!",
          "success",
          6000,
          () => { window.location.href = "/profile#saved"; },
          "View Saved Recipes"
        );
      } else {
        addToast("Removed from saved", "info", 3000);
      }
    } catch { addToast("Could not save recipe", "error"); }
  };

  const costColor = () => {
    const c = parseFloat(recipe.cost_per_serving);
    if (c <= 320) return "var(--um-sage)";     // PKR per serving
    if (c <= 460) return "var(--um-mustard)";
    return "var(--um-ink)";
  };

  return (
    <div className="reveal" style={{ transform: `rotate(${tilt}deg)`, transitionDelay: `${(index % 6) * 60}ms`, perspective: "1400px" }}>
      <div
        className={`um-flip ${flipped ? "is-flipped" : ""}`}
        onClick={() => setFlipped(f => !f)}
        style={{ cursor: "pointer" }}
      >
        {/* FRONT */}
        <div className="um-flip-face um-flip-front">
          <div className="um-flip-image" style={{ height: "56%", flexShrink: 0 }}>
            {recipe.image_url
              ? <img src={recipe.image_url} alt={recipe.title} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform 0.7s ease" }} />
              : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "3rem" }}>🍽</div>
            }
            {/* Tag stamp top-left */}
            <div style={{
              position: "absolute", top: "0.65rem", left: "0.65rem",
              background: "rgba(247,239,217,0.9)", border: "2px solid var(--um-terracotta)",
              color: "var(--um-terracotta)", fontSize: "0.58rem", fontWeight: 700,
              letterSpacing: "0.18em", textTransform: "uppercase",
              padding: "0.2rem 0.55rem", borderRadius: "3px", transform: "rotate(-6deg)",
              boxShadow: "var(--um-shadow-stamp)",
            }}>
              {recipe.cuisine || (recipe.is_vegan ? "Vegan" : recipe.is_vegetarian ? "Veg" : "Recipe")}
            </div>
            {/* Cost bottom-right */}
            <div style={{
              position: "absolute", bottom: "0.6rem", right: "0.6rem",
              background: costColor(), color: "var(--um-cream)",
              fontFamily: "var(--um-serif)", fontSize: "1.05rem",
              padding: "0.2rem 0.65rem", borderRadius: "3px",
            }}>
              {formatPrice(recipe.cost_per_serving)}
            </div>
            {recipe.prep_time && recipe.prep_time <= 15 && (
              <div style={{ position: "absolute", top: "0.65rem", right: "0.65rem", background: "var(--um-mustard)", color: "var(--um-ink)", fontSize: "0.65rem", fontWeight: 700, padding: "0.2rem 0.55rem", borderRadius: "999px", fontFamily: "var(--um-sans)" }}>Quick</div>
            )}
          </div>

          <div style={{ padding: "0.75rem 1rem", flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <p style={{ fontFamily: "var(--um-script)", fontSize: "1.4rem", color: "var(--um-terracotta)", lineHeight: 1, margin: 0 }}>
              recipe №{String(index + 1).padStart(2, "0")}
            </p>
            <h3 style={{ fontFamily: "var(--um-serif)", fontSize: "1.2rem", color: "var(--um-ink)", margin: "0.2rem 0 0.25rem", paddingBottom: "0.1em", lineHeight: 1.2, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", flexShrink: 0 }}>
              {recipe.title}
            </h3>
            {recipe.description && (
              <p style={{ fontSize: "0.82rem", color: "rgba(42,30,18,0.65)", margin: "0 0 0.5rem", lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: recipe.title.length > 26 ? 1 : 2, WebkitBoxOrient: "vertical", overflow: "hidden", flexShrink: 0 }}>
                {recipe.description}
              </p>
            )}
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              borderTop: "1px dashed rgba(42,30,18,0.22)", paddingTop: "0.5rem", marginTop: "auto",
              fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.18em", color: "var(--um-ink-mute)",
            }}>
              <span>⏱ {recipe.prep_time} min</span>
              <span>· serves {recipe.servings || "?"}</span>
              {recipe.avg_rating > 0 && (
                <span style={{ color: "var(--um-mustard)", letterSpacing: "1px" }}>
                  · {"★".repeat(Math.round(recipe.avg_rating))}{"☆".repeat(5 - Math.round(recipe.avg_rating))} {recipe.avg_rating.toFixed(1)}
                </span>
              )}
            </div>
          </div>

          {/* View Recipe on front */}
          <div style={{ padding: "0 0.85rem 0.85rem", flexShrink: 0 }}>
            <button className="um-btn um-btn-primary" style={{ width: "100%", justifyContent: "center", fontSize: "0.82rem", padding: "0.5rem 1rem" }} onClick={handleView}>
              View Recipe →
            </button>
          </div>
        </div>

        {/* BACK */}
        <div className="um-flip-face um-flip-back" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          <p style={{ fontFamily: "var(--um-script)", fontSize: "1.5rem", color: "var(--um-sage-deep)", lineHeight: 1, margin: 0 }}>from the pantry</p>
          <h4 style={{ fontFamily: "var(--um-serif)", fontSize: "1.1rem", color: "var(--um-ink)", margin: "0 0 0.5rem", lineHeight: 1.2 }}>{recipe.title}</h4>

          <ul style={{ listStyle: "none", padding: 0, margin: 0, flex: 1, overflowY: "hidden" }}>
            {(recipe.ingredients || []).slice(0, 6).map((ing, i) => (
              <li key={i} style={{
                display: "flex", gap: "0.5rem", alignItems: "baseline",
                borderBottom: "1px dotted rgba(42,30,18,0.2)", paddingBottom: "0.35rem", marginBottom: "0.35rem",
                fontSize: "0.85rem", color: "var(--um-ink-soft)",
                fontFamily: "var(--um-serif)",
              }}>
                <span style={{ color: "var(--um-terracotta)", flexShrink: 0 }}>✦</span>
                <span>{ing.name} {ing.quantity ? `— ${ing.quantity} ${ing.unit || ""}` : ""}</span>
              </li>
            ))}
          </ul>

          {/* Save on back */}
          <button
            className={`um-btn um-btn-sm ${saved ? "um-btn-saved" : "um-btn-outline"}`}
            style={{ width: "100%", justifyContent: "center", marginTop: "auto" }}
            onClick={handleSave}
          >
            {saved ? "♥ Saved" : "♡ Save Recipe"}
          </button>

          <p style={{ fontSize: "0.6rem", textTransform: "uppercase", letterSpacing: "0.3em", color: "var(--um-ink-mute)", textAlign: "right", margin: 0 }}>tap to flip back</p>
        </div>
      </div>

      {/* Below card: cuisine · diet row + stars */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "0.6rem", paddingLeft: "0.25rem", paddingRight: "0.25rem", fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--um-ink-mute)" }}>
        <span>{[recipe.cuisine, recipe.is_vegan ? "Vegan" : recipe.is_vegetarian ? "Veg" : null].filter(Boolean).join(" · ")}</span>
        {avgRating && (
          <span style={{ display: "flex", alignItems: "center", gap: "1px", color: "var(--um-mustard)" }}>
            {[1,2,3,4,5].map(n => <span key={n} style={{ fontSize: "0.72rem", opacity: n <= Math.round(avgRating) ? 1 : 0.3 }}>★</span>)}
          </span>
        )}
      </div>
    </div>
  );
}

/* ─── Main Browse Component ──────────────────────────── */
function Recipes() {
  const [allRecipes, setAllRecipes] = useState([]);
  const [recipes,    setRecipes]    = useState([]);
  const [loading,    setLoading]    = useState(true);

  // Restore filters from sessionStorage on back-navigation
  const restoreFilters = () => {
    try {
      const saved = JSON.parse(sessionStorage.getItem("recipes-filters-pkr") || "{}");
      return saved;
    } catch { return {}; }
  };
  const rf = restoreFilters();

  const [search,      setSearch]      = useState(rf.search      || "");
  const [cuisine,     setCuisine]     = useState(rf.cuisine     || "");
  const [difficulty,  setDifficulty]  = useState(rf.difficulty  || "");
  const [maxCost,     setMaxCost]     = useState(rf.maxCost     || "");
  const [dietary,     setDietary]     = useState(rf.dietary     || "");
  const [mealType,    setMealType]    = useState(rf.mealType    || []);
  const [minRating,   setMinRating]   = useState(rf.minRating   || "");
  const [suggestions,     setSuggestions]     = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [showScrollTop,   setShowScrollTop]   = useState(false);
  const navigate  = useNavigate();
  const location  = useLocation();
  const { token, formatPrice, currencySymbol } = useAuth();
  const { tempRecipes } = useTempRecipes();

  // Persist filters to sessionStorage whenever they change
  useEffect(() => {
    sessionStorage.setItem("recipes-filters-pkr", JSON.stringify({ search, cuisine, difficulty, maxCost, dietary, mealType, minRating }));
  }, [search, cuisine, difficulty, maxCost, dietary, mealType, minRating]);

  // Re-fetch when navigating back to this page (catches server-side adds/deletes)
  useEffect(() => {
    fetchRecipes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // Show scroll-to-top button after scrolling down
  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 500);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem("recipes-scroll");
    if (saved) { setTimeout(() => window.scrollTo(0, parseInt(saved)), 100); sessionStorage.removeItem("recipes-scroll"); }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const q = params.get("q");
    if (q) setSearch(q);
  }, [location.search]);

  useEffect(() => {
    const els = document.querySelectorAll(".reveal");
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); } });
    }, { threshold: 0.05 });
    els.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [recipes]);

  const fetchRecipes = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (cuisine) params.cuisine = cuisine;
      if (difficulty) params.difficulty = difficulty;
      if (maxCost) params.max_cost = maxCost;
      if (dietary === "vegetarian") params.is_vegetarian = "true";
      if (dietary === "vegan") params.is_vegan = "true";
      if (dietary === "gluten-free") params.is_gluten_free = "true";
      if (dietary === "high-protein") params.is_high_protein = "true";
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/recipes`, { params });
      setAllRecipes(res.data);
    } catch (err) { console.error(err); }
    setLoading(false);
  }, [cuisine, difficulty, maxCost, dietary]);

  useEffect(() => { fetchRecipes(); }, [fetchRecipes]);

  useEffect(() => {
    let filtered = [...tempRecipes, ...allRecipes];
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(r => r.title.toLowerCase().includes(q) || (r.description || "").toLowerCase().includes(q) || (r.cuisine || "").toLowerCase().includes(q));
    }
    if (mealType.length > 0) filtered = filtered.filter(r => mealType.some(m => (r.meal_type || "").toLowerCase() === m));
    // Rating filter: use avg_rating returned by backend
    if (minRating) {
      const min = parseFloat(minRating);
      filtered = filtered.filter(r => (parseFloat(r.avg_rating) || 0) >= min);
    }
    setRecipes(filtered);
  }, [allRecipes, tempRecipes, search, mealType, minRating]);

  useEffect(() => {
    if (!search.trim()) setSuggestions(allRecipes.slice(0, 6));
    else setSuggestions(allRecipes.filter(r => r.title.toLowerCase().includes(search.toLowerCase())).slice(0, 6));
  }, [search, allRecipes]);

  const clearAll = () => {
    setSearch(""); setCuisine(""); setDifficulty(""); setMaxCost("");
    setDietary(""); setMealType([]); setMinRating(""); setShowSuggestions(false);
    sessionStorage.removeItem("recipes-filters-pkr");
  };

  const anyFilterActive = search || cuisine || difficulty || maxCost || dietary || mealType.length > 0 || minRating;

  const cuisineOptions = [
    { value: "", label: "Any cuisine" },
    { value: "Pakistani", label: "Pakistani" },
    { value: "Italian", label: "Italian" },
    { value: "Chinese", label: "Chinese" },
    { value: "British", label: "British" },
    { value: "Mexican", label: "Mexican" },
    { value: "Indian", label: "Indian" },
    { value: "Mediterranean", label: "Mediterranean" },
  ];
  const dietOptions = [
    { value: "", label: "Any diet" },
    { value: "vegetarian", label: "Vegetarian" },
    { value: "vegan", label: "Vegan" },
    { value: "gluten-free", label: "Gluten Free" },
    { value: "high-protein", label: "High Protein" },
  ];
  const ratingOptions = [
    { value: "", label: "Any rating" },
    { value: "5", label: "★★★★★ 5 stars" },
    { value: "4", label: "★★★★ 4+ stars" },
    { value: "3", label: "★★★ 3+ stars" },
  ];
  const diffOptions = [
    { value: "", label: "Any level" },
    { value: "easy", label: "Easy" },
    { value: "medium", label: "Medium" },
    { value: "hard", label: "Hard" },
  ];

  if (loading) return <LoadingScreen message="Leafing through the recipe book..." />;

  return (
    <div className="um-inner-page um-force-light">

      {/* ── HEADER (feast-finder style) ── */}
      <section className="um-browse-section" style={{ padding: "8rem 0 3rem", background: "#FAF5EC", position: "relative", overflow: "visible", "--um-ink": "#2A1E12", "--um-ink-soft": "rgba(42,30,18,0.78)", "--um-ink-mute": "rgba(42,30,18,0.58)", "--um-cream": "#F7EFD9", "--um-paper-deep": "#E8DABE", "--um-terracotta": "#B95A3A", "--um-mustard": "#DDA528", "--um-sage": "#7E8C5E" }}>
        {/* Grainy texture */}
        <div style={{ position: "absolute", inset: 0, backgroundImage: "var(--um-noise)", backgroundSize: "240px 240px", opacity: 0.06, pointerEvents: "none" }} />
        <div className="um-container" style={{ position: "relative", zIndex: 1 }}>
          {/* Eyebrow script */}
          <p style={{ fontFamily: "var(--um-script)", fontSize: "1.8rem", color: "var(--um-terracotta)", lineHeight: 1, marginBottom: "0.25rem" }}>
            chapter two
          </p>
          {/* Big title */}
          <h1 style={{ fontFamily: "var(--um-serif)", fontSize: "clamp(2.8rem,7vw,5.5rem)", color: "var(--um-ink)", lineHeight: 1.05, margin: "0 0 1rem", maxWidth: "700px" }}>
            Browse the <em style={{ fontFamily: "var(--um-edit)", fontStyle: "italic",
              backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 8'><path d='M2 5 Q 50 1 100 4 T 198 4' stroke='%23B95A3A' stroke-width='2.5' fill='none' stroke-linecap='round'/></svg>\")",
              backgroundRepeat: "no-repeat", backgroundPosition: "bottom left", backgroundSize: "100% 0.45em", paddingBottom: "0.2em" }}>
              whole pantry
            </em>.
          </h1>
          <p style={{ color: "var(--um-ink-mute)", fontSize: "1rem", maxWidth: "480px", marginBottom: "2.5rem", lineHeight: 1.65 }}>
            Search by dish or ingredient. Filter by what's in your wallet, your week, your kitchen.
          </p>

          {/* ── Big Search Bar ── */}
          <div style={{ maxWidth: "680px", position: "relative", marginBottom: "1.5rem" }}>
            <div style={{
              display: "flex", alignItems: "center", gap: "0.5rem",
              background: "rgba(250,245,236,1)", border: "2px solid rgba(42,30,18,0.15)",
              borderRadius: "999px", padding: "0.4rem 0.5rem 0.4rem 1.5rem",
              boxShadow: "var(--um-shadow-card)",
              backgroundImage: "radial-gradient(rgba(42,30,18,0.025) 1px, transparent 1px)",
              backgroundSize: "18px 18px",
            }}>
              <span style={{ color: "var(--um-ink-mute)", flexShrink: 0 }}>🔍</span>
              <input
                className="um-search-input"
                type="text" placeholder="Search lentils, pasta, midnight snacks…"
                value={search}
                onChange={e => { setSearch(e.target.value); setShowSuggestions(true); }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                autoComplete="off"
                style={{
                  flex: 1, border: "none", background: "transparent", outline: "none",
                  fontFamily: "var(--um-serif)", fontSize: "1.05rem", color: "var(--um-ink)",
                  padding: "0.6rem 0.5rem",
                }}
              />
              {search && (
                <button onClick={() => setSearch("")} style={{ background: "none", border: "none", color: "var(--um-ink-mute)", cursor: "pointer", fontSize: "1rem", padding: "0 0.35rem" }}>✕</button>
              )}
              <button type="button" onClick={() => setShowSuggestions(false)}
                style={{
                  background: "var(--um-ink)", color: "var(--um-cream)", border: "none",
                  borderRadius: "999px", padding: "0.6rem 1.3rem",
                  fontFamily: "var(--um-sans)", fontWeight: 600, fontSize: "0.88rem",
                  cursor: "pointer", transition: "background 0.2s", letterSpacing: "0.03em",
                  whiteSpace: "nowrap",
                }}
                onMouseEnter={e => e.currentTarget.style.background = "var(--um-terracotta)"}
                onMouseLeave={e => e.currentTarget.style.background = "var(--um-ink)"}
              >
                Search
              </button>
            </div>

            {/* Suggestions */}
            {showSuggestions && suggestions.length > 0 && (
              <div style={{
                position: "absolute", top: "calc(100% + 0.5rem)", left: "1rem", right: "1rem",
                background: "var(--um-paper)", border: "1.5px solid rgba(42,30,18,0.12)",
                borderRadius: "16px", boxShadow: "0 8px 32px rgba(42,30,18,0.15)", zIndex: 300,
                overflow: "visible", padding: "0.3rem 0",
                backgroundImage: "radial-gradient(rgba(42,30,18,0.025) 1px, transparent 1px)",
                backgroundSize: "18px 18px",
              }}>
                <p style={{ padding: "0.4rem 1rem", fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.25em", color: "var(--um-ink-mute)", fontWeight: 700, borderBottom: "1px dashed rgba(42,30,18,0.15)", marginBottom: "0.2rem" }}>Suggestions</p>
                {suggestions.map(r => (
                  <button key={r.id} type="button" onMouseDown={() => { setSearch(r.title); setShowSuggestions(false); }}
                    style={{
                      display: "flex", alignItems: "center", gap: "0.75rem",
                      width: "100%", padding: "0.55rem 1rem", background: "none", border: "none",
                      fontFamily: "var(--um-serif)", fontSize: "0.92rem", color: "var(--um-ink)",
                      cursor: "pointer", textAlign: "left", transition: "background 0.15s",
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = "var(--um-paper-deep)"}
                    onMouseLeave={e => e.currentTarget.style.background = "none"}
                  >
                    <span style={{ color: "var(--um-ink-mute)", fontSize: "0.8rem" }}>🔍</span>
                    <span style={{ flex: 1 }}>{r.title}</span>
                    <span style={{ fontSize: "0.72rem", color: "var(--um-terracotta)", fontWeight: 600 }}>{formatPrice(r.cost_per_serving)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Filter Pills Row ── */}
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.6rem", position: "relative", zIndex: 10 }}>
            {/* Primary filters */}
            <FilterDropdown label="Any diet"   options={dietOptions} value={dietary}    onChange={setDietary} />
            <PriceFilter    value={maxCost}    onChange={setMaxCost} />
            <MealTypePills  value={mealType}   onChange={setMealType} />

            {/* One-tap filter for local recipes */}
            <button
              type="button"
              aria-pressed={cuisine === "Pakistani"}
              onClick={() => setCuisine(c => (c === "Pakistani" ? "" : "Pakistani"))}
              style={{
                display: "inline-flex", alignItems: "center", gap: "0.4rem",
                padding: "0.55rem 1.1rem", borderRadius: "999px",
                border: `2px solid ${cuisine === "Pakistani" ? "#01411C" : "rgba(42,30,18,0.25)"}`,
                background: cuisine === "Pakistani" ? "#01411C" : "var(--um-cream)",
                color: cuisine === "Pakistani" ? "#fff" : "var(--um-ink)",
                fontFamily: "var(--um-sans)", fontSize: "0.85rem", fontWeight: 600,
                cursor: "pointer", transition: "all 0.2s", whiteSpace: "nowrap",
              }}
            >
              🇵🇰 Pakistani{cuisine === "Pakistani" ? " ✓" : ""}
            </button>

            {/* More filters toggle */}
            <button
              type="button"
              onClick={() => setShowMoreFilters(o => !o)}
              style={{
                display: "inline-flex", alignItems: "center", gap: "0.4rem",
                padding: "0.55rem 1.1rem", borderRadius: "999px",
                border: `2px solid ${(cuisine || difficulty || minRating) ? "var(--um-terracotta)" : "rgba(42,30,18,0.25)"}`,
                background: (cuisine || difficulty || minRating) ? "var(--um-terracotta)" : "var(--um-cream)",
                color: (cuisine || difficulty || minRating) ? "var(--um-cream)" : "var(--um-ink)",
                fontFamily: "var(--um-sans)", fontSize: "0.85rem", fontWeight: 600,
                cursor: "pointer", transition: "all 0.2s", whiteSpace: "nowrap",
              }}
            >
              More filters {(cuisine || difficulty || minRating) ? "●" : ""} <span style={{ fontSize: "0.65rem", transform: showMoreFilters ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>▼</span>
            </button>

            {anyFilterActive && (
              <button onClick={clearAll} style={{ marginLeft: "auto", fontFamily: "var(--um-script)", fontSize: "1.35rem", color: "var(--um-terracotta)", background: "none", border: "none", cursor: "pointer" }}>
                clear all ✕
              </button>
            )}
          </div>

          {/* Secondary filters — collapsible */}
          {showMoreFilters && (
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.6rem", paddingTop: "0.75rem", position: "relative", zIndex: 9, animation: "um-fade-in 0.18s ease" }}>
              <FilterDropdown label="Any cuisine" options={cuisineOptions} value={cuisine}    onChange={setCuisine} />
              <FilterDropdown label="Any rating"  options={ratingOptions}  value={minRating}  onChange={setMinRating} />
              <FilterDropdown label="Any level"   options={diffOptions}    value={difficulty} onChange={setDifficulty} />
            </div>
          )}
        </div>
      </section>

      {/* Jump to top button */}
      {showScrollTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          style={{
            position: "fixed", bottom: "5.5rem", right: "1.5rem",
            width: "44px", height: "44px", borderRadius: "50%",
            background: "var(--um-ink)", color: "var(--um-cream)",
            border: "none", cursor: "pointer", zIndex: 900,
            fontSize: "1.2rem", display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 4px 16px rgba(42,30,18,0.35)",
            transition: "background 0.2s, transform 0.2s",
            animation: "um-fade-in 0.25s ease",
          }}
          title="Back to top"
          aria-label="Scroll to top"
          onMouseEnter={e => e.currentTarget.style.background = "var(--um-terracotta)"}
          onMouseLeave={e => e.currentTarget.style.background = "var(--um-ink)"}
        >
          ↑
        </button>
      )}

      {/* ── RESULTS ── */}
      <section className="um-browse-section" style={{ padding: "0 0 7rem", background: "#FAF5EC", "--um-ink": "#2A1E12", "--um-ink-soft": "rgba(42,30,18,0.78)", "--um-ink-mute": "rgba(42,30,18,0.58)", "--um-cream": "#F7EFD9", "--um-paper-deep": "#E8DABE", "--um-terracotta": "#B95A3A", "--um-mustard": "#DDA528" }}>
        <div className="um-container">
          {/* Count row */}
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", borderBottom: "2px dashed rgba(42,30,18,0.22)", paddingBottom: "1rem", marginBottom: "2.5rem", paddingTop: "2rem" }}>
            <h2 style={{ fontFamily: "var(--um-serif)", fontSize: "clamp(1.4rem,3vw,2rem)", color: "var(--um-ink)", margin: 0 }}>
              {recipes.length} {recipes.length === 1 ? "recipe" : "recipes"}
            </h2>
            <p style={{ fontFamily: "var(--um-script)", fontSize: "1.5rem", color: "var(--um-sage-deep)" }}>the index</p>
          </div>

          {recipes.length === 0 ? (
            <div style={{ padding: "6rem 0", textAlign: "center" }}>
              <p style={{ fontFamily: "var(--um-script)", fontSize: "2.5rem", color: "var(--um-terracotta)" }}>an empty plate</p>
              <p style={{ fontFamily: "var(--um-serif)", fontSize: "1.5rem", color: "var(--um-ink)", marginTop: "0.5rem" }}>No recipes match those filters.</p>
              <button onClick={clearAll} className="um-btn um-btn-outline" style={{ marginTop: "1.5rem" }}>Reset filters</button>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "2.5rem 2rem" }}>
              {recipes.map((recipe, i) => (
                <RecipeFlipCard key={recipe.id} recipe={recipe} index={i} token={token} />
              ))}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}

export default Recipes;
