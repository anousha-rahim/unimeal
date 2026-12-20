import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../components/Toast";
import { useTempRecipes } from "../context/TempRecipesContext";
import { useNotifications } from "../context/NotificationContext";
import LoadingScreen from "../components/LoadingScreen";
import Footer from "../components/Footer";

const SEED_REVIEWS = [
  [
    { username: "Haris_K", rating: 5, review: "Absolutely delicious! Made this twice this week already. So simple and cheap.", created_at: "2025-03-10T12:00:00Z" },
    { username: "ZaraQ", rating: 4, review: "Really tasty. I added a bit more spice and it was perfect. Will make again.", created_at: "2025-03-15T09:30:00Z" },
    { username: "OmarM", rating: 5, review: "Great recipe for a tight budget. Feeds the whole flat.", created_at: "2025-04-01T18:00:00Z" },
  ],
  [
    { username: "Fatima_S", rating: 4, review: "Easy to follow and tasted great. Good weeknight dinner.", created_at: "2025-02-20T20:00:00Z" },
    { username: "Ali_R", rating: 5, review: "One of the best budget meals I've made. Highly recommend!", created_at: "2025-03-05T14:00:00Z" },
  ],
  [
    { username: "Nadia_B", rating: 4, review: "Solid recipe. I substituted one ingredient and it still worked great.", created_at: "2025-01-30T11:00:00Z" },
    { username: "Imran_H", rating: 3, review: "Decent, but I'd add more seasoning. Good base to work from.", created_at: "2025-02-14T16:00:00Z" },
    { username: "Sara_T", rating: 5, review: "My go-to now. So easy and actually fills you up.", created_at: "2025-03-22T08:00:00Z" },
  ],
];

function StarRow({ value, size = 16, onSelect }) {
  const [hover, setHover] = useState(0);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "2px", color: "var(--um-mustard)" }}>
      {[1,2,3,4,5].map(n => (
        <button key={n} type="button"
          disabled={!onSelect}
          onClick={() => onSelect?.(n)}
          onMouseEnter={() => onSelect && setHover(n)}
          onMouseLeave={() => onSelect && setHover(0)}
          style={{
            background: "none", border: "none", padding: 0,
            cursor: onSelect ? "pointer" : "default",
            color: n <= (hover || value) ? "var(--um-mustard)" : "rgba(42,30,18,0.2)",
            fontSize: size, lineHeight: 1,
            transition: "transform 0.15s",
          }}
          onMouseEnter2={e => onSelect && (e.currentTarget.style.transform = "scale(1.25)")}
        >
          ★
        </button>
      ))}
    </span>
  );
}

function RecipeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const { dark } = useTheme();
  const { addToast } = useToast();
  const { getTempRecipe, updateTempRecipe, deleteTempRecipe } = useTempRecipes();
  const { addNotification } = useNotifications();
  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [myRating, setMyRating] = useState(0);
  const [myName, setMyName] = useState("");
  const [myReview, setMyReview] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [keepAwake, setKeepAwake] = useState(false);
  const [allRatings, setAllRatings] = useState([]);
  const [servingMultiplier, setServingMultiplier] = useState(1);
  // Edit state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [editSaving, setEditSaving] = useState(false);
  const nutritionRef   = useRef(null);
  const communityRef   = useRef(null);
  const ingredientsRef = useRef(null);
  const stepsRef       = useRef(null);
  const newReviewRef   = useRef(null);
  const [justPosted, setJustPosted] = useState(false);
  const wakeLockRef = useRef(null);
  // Sticky anchor bar
  const [showAnchorBar, setShowAnchorBar] = useState(false);
  // Comment delete + undo
  const [deletedComment, setDeletedComment] = useState(null); // { index, comment }
  const [showUndoComment, setShowUndoComment] = useState(false);
  const undoCommentTimer = useRef(null);
  // Recipe delete + undo
  const [recipeDeleted, setRecipeDeleted] = useState(false);
  const [showUndoRecipe, setShowUndoRecipe] = useState(false);
  const [showDeleteRecipeConfirm, setShowDeleteRecipeConfirm] = useState(false);
  const undoRecipeTimer = useRef(null);

  useEffect(() => { fetchRecipe(); }, [id]);

  // Show sticky anchor bar after scrolling past header
  useEffect(() => {
    const onScroll = () => setShowAnchorBar(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const enable = async () => {
      try { if (navigator.wakeLock) wakeLockRef.current = await navigator.wakeLock.request("screen"); } catch {}
    };
    const release = async () => {
      try { await wakeLockRef.current?.release(); } catch {}
      wakeLockRef.current = null;
    };
    if (keepAwake) enable(); else release();
    return () => { release(); };
  }, [keepAwake]);

  const fetchRecipe = async () => {
    // Check temp recipes first (locally added recipes)
    if (typeof id === "string" && id.startsWith("temp-")) {
      const tempRecipe = getTempRecipe(id);
      if (tempRecipe) {
        setRecipe({ ...tempRecipe, user_id: user?.id, _isTemp: true });
        setAllRatings([]);
      }
      setLoading(false);
      return;
    }
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/recipes/${id}`, { headers });
      setRecipe(res.data);
      setSaved(res.data.is_saved || false);
      const seed = SEED_REVIEWS[parseInt(id, 10) % 3] || [];
      setAllRatings([...seed, ...(res.data.ratings || [])]);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const toggleSave = async () => {
    if (!token) { navigate("/login"); return; }
    try {
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/recipes/${id}/save`, {},
        { headers: { Authorization: `Bearer ${token}` } });
      setSaved(res.data.saved);
      if (res.data.saved) {
        addToast(
          "Recipe saved to your cookbook!",
          "success",
          6000,
          () => { window.location.href = "/profile#saved"; },
          "View Saved Recipes"
        );
      } else {
        addToast("Removed from saved", "info", 3000);
      }
    } catch { addToast("Something went wrong", "error"); }
  };

  const submitReview = async () => {
    if (!myRating) { addToast("Add a rating first", "info"); return; }
    if (!myReview.trim()) { addToast("Tell us how it went!", "info"); return; }
    setSubmittingReview(true);
    // Always append locally immediately for instant feedback
    const reviewerName = myName.trim() || (user?.display_name) || "Anonymous cook";
    const newR = {
      username: reviewerName,
      rating: myRating,
      review: myReview,
      created_at: new Date().toISOString(),
      isOwnReview: true
    };
    setAllRatings(prev => [...prev, newR]);
    addToast("✨ Your review has been added! Scroll down to see it.", "success");
    // Scroll to community section so user sees their new review
    setTimeout(() => communityRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 300);

    // Fix 4: Notify the recipe author if reviewer is not the author
    if (recipe && user?.id !== recipe.user_id) {
      const stars = "★".repeat(myRating) + "☆".repeat(5 - myRating);
      addNotification({
        type: "review",
        message: `${reviewerName} rated "${recipe.title}" ${stars} and left a review.`,
        recipeId: id,
        recipeName: recipe.title,
      });
      // Show a toast to the current page (in production, recipe owner would get a push notification)
      addToast(`💬 Your recipe received a new ${myRating}★ rating from ${reviewerName}!`, "success", 6000);
    }

    setMyRating(0); setMyName(""); setMyReview("");
    // Also try to persist to DB (non-blocking)
    if (token) {
      try {
        await axios.post(`${process.env.REACT_APP_API_URL}/api/recipes/${id}/ratings`, {
          rating: newR.rating, review: newR.review,
        }, { headers: { Authorization: `Bearer ${token}` } });
      } catch { /* silently ignore — review already showing */ }
    }
    setSubmittingReview(false);
  };

  const deleteComment = (index) => {
    const removed = allRatings[index];
    setDeletedComment({ index, comment: removed });
    setAllRatings(prev => prev.filter((_, i) => i !== index));
    setShowUndoComment(true);
    if (undoCommentTimer.current) clearTimeout(undoCommentTimer.current);
    undoCommentTimer.current = setTimeout(() => {
      setShowUndoComment(false);
      setDeletedComment(null);
    }, 6000);
  };

  const undoDeleteComment = () => {
    if (!deletedComment) return;
    setAllRatings(prev => {
      const next = [...prev];
      next.splice(deletedComment.index, 0, deletedComment.comment);
      return next;
    });
    setDeletedComment(null);
    setShowUndoComment(false);
    if (undoCommentTimer.current) clearTimeout(undoCommentTimer.current);
  };

  const confirmDeleteRecipe = () => {
    setShowDeleteRecipeConfirm(false);
    setRecipeDeleted(true);
    setShowUndoRecipe(true);
    if (undoRecipeTimer.current) clearTimeout(undoRecipeTimer.current);
    undoRecipeTimer.current = setTimeout(() => {
      setShowUndoRecipe(false);
      // Actually delete temp recipe from context after undo window closes
      if (recipe?._isTemp) deleteTempRecipe(id);
    }, 6000);
    // Also try to delete from DB (non-blocking, UI-first)
    if (token && !recipe?._isTemp) {
      axios.delete(`${process.env.REACT_APP_API_URL}/api/recipes/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => {});
    }
  };

  const openEdit = () => {
    if (!recipe) return;
    setEditForm({
      title: recipe.title || "",
      description: recipe.description || "",
      instructions: recipe.instructions || "",
      cost_per_serving: recipe.cost_per_serving || "",
      prep_time: recipe.prep_time || "",
      servings: recipe.servings || 2,
      cuisine: recipe.cuisine || "",
      difficulty: recipe.difficulty || "easy",
      is_vegetarian: recipe.is_vegetarian || false,
      is_vegan: recipe.is_vegan || false,
      is_gluten_free: recipe.is_gluten_free || false,
    });
    setShowEditModal(true);
  };

  const saveEdit = async () => {
    if (!editForm.title || !editForm.instructions) {
      addToast("Title and instructions are required.", "error"); return;
    }
    setEditSaving(true);
    const updates = {
      ...editForm,
      cost_per_serving: parseFloat(editForm.cost_per_serving) || recipe.cost_per_serving,
      prep_time: parseInt(editForm.prep_time) || recipe.prep_time,
      servings: parseInt(editForm.servings) || recipe.servings,
    };
    // Update in temp context if temp recipe
    if (recipe?._isTemp) {
      updateTempRecipe(id, updates);
      setRecipe(prev => ({ ...prev, ...updates }));
    } else if (token) {
      try {
        await axios.put(`${process.env.REACT_APP_API_URL}/api/recipes/${id}`, updates, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setRecipe(prev => ({ ...prev, ...updates }));
      } catch {
        // Update locally even if API fails
        setRecipe(prev => ({ ...prev, ...updates }));
      }
    } else {
      setRecipe(prev => ({ ...prev, ...updates }));
    }
    addToast("✅ Recipe updated successfully!", "success");
    setShowEditModal(false);
    setEditSaving(false);
  };

  const undoDeleteRecipe = () => {
    setRecipeDeleted(false);
    setShowUndoRecipe(false);
    if (undoRecipeTimer.current) clearTimeout(undoRecipeTimer.current);
  };

  // Parse instructions — handle newline or inline numbered format
  const parseInstructions = (text) => {
    if (!text) return [];
    const byNewline = text.split("\n").map(s => s.trim()).filter(Boolean);
    if (byNewline.length > 1) return byNewline;
    const byNumbered = text.split(/(?=\s*\d+\.\s)/).map(s => s.trim()).filter(Boolean);
    if (byNumbered.length > 1) return byNumbered;
    return [text];
  };
  const cleanStep = (s) => s.replace(/^\d+[.)]\s*/, "");

  if (loading) return <LoadingScreen message="Turning to the right page..." />;

  if (recipeDeleted) return (
    <div className="um-inner-page" style={{ minHeight: "70vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "1.5rem", padding: "8rem 2rem 4rem" }}>
      <span style={{ fontSize: "3rem" }}>🗑</span>
      <h2 style={{ fontFamily: "var(--um-serif)", fontSize: "2rem", color: "var(--um-ink)", margin: 0 }}>Recipe deleted</h2>
      <p style={{ color: "var(--um-ink-mute)", margin: 0 }}>Your recipe has been removed.</p>
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", justifyContent: "center" }}>
        {showUndoRecipe && (
          <button onClick={undoDeleteRecipe} style={{ padding: "0.65rem 1.5rem", borderRadius: "999px", background: "var(--um-mustard)", color: "var(--um-ink)", border: "none", fontFamily: "var(--um-sans)", fontWeight: 700, fontSize: "0.9rem", cursor: "pointer" }}>
            ↩ Undo delete
          </button>
        )}
        <button onClick={() => navigate("/recipes")} style={{ padding: "0.65rem 1.5rem", borderRadius: "999px", background: "var(--um-ink)", color: "var(--um-cream)", border: "none", fontFamily: "var(--um-sans)", fontWeight: 600, fontSize: "0.9rem", cursor: "pointer" }}>
          Back to recipes
        </button>
      </div>
    </div>
  );

  if (!recipe) {
    return (
      <div className="um-inner-page">
        <div style={{ padding: "8rem 2rem", textAlign: "center" }}>
          <p style={{ fontFamily: "var(--um-script)", fontSize: "2.5rem", color: "var(--um-terracotta)" }}>page not in the book</p>
          <h1 style={{ fontFamily: "var(--um-serif)", fontSize: "2rem", marginTop: "0.5rem" }}>That recipe doesn't exist.</h1>
          <button className="um-btn um-btn-outline" style={{ marginTop: "1.5rem" }} onClick={() => navigate("/recipes")}>← Back to recipes</button>
        </div>
        <Footer />
      </div>
    );
  }

  const instructions = parseInstructions(recipe.instructions);
  const avgRating = allRatings.length > 0
    ? (allRatings.reduce((s, r) => s + r.rating, 0) / allRatings.length)
    : null;

  // Prefer user-supplied nutrition block; fall back to ingredient-level calculation
  const n = recipe.nutrition || {};
  const totalCals    = n.calories    || (recipe.ingredients ? Math.round(recipe.ingredients.reduce((s, i) => s + ((i.calories||0)*(i.quantity||0)/100), 0) / (recipe.servings||1)) : null);
  const totalProtein = n.protein     || (recipe.ingredients ? Math.round(recipe.ingredients.reduce((s, i) => s + ((i.protein||0)*(i.quantity||0)/100), 0) / (recipe.servings||1)) : null);
  const totalCarbs   = n.carbs       || (recipe.ingredients ? Math.round(recipe.ingredients.reduce((s, i) => s + ((i.carbs||0)*(i.quantity||0)/100), 0) / (recipe.servings||1)) : null);
  const totalFat     = n.fat         || (recipe.ingredients ? Math.round(recipe.ingredients.reduce((s, i) => s + ((i.fat||0)*(i.quantity||0)/100), 0) / (recipe.servings||1)) : null);
  const totalFibre   = n.fibre       || null;
  const totalSugar   = n.sugar       || null;

  /* ── paper-card style helper ── */
  const paperCard = {
    background: dark ? "#a59079" : "var(--um-cream)",
    boxShadow: "var(--um-shadow-card)",
    backgroundImage: "radial-gradient(rgba(42,30,18,0.025) 1px, transparent 1px)",
    backgroundSize: "18px 18px",
    borderRadius: "4px",
  };

  const pillBtn = (active) => ({
    display: "inline-flex", alignItems: "center", gap: "0.4rem",
    padding: "0.55rem 1.1rem", borderRadius: "999px",
    border: `2px solid ${active ? "var(--um-terracotta)" : (dark ? "rgba(42,30,18,0.3)" : "rgba(42,30,18,0.25)")}`,
    background: active ? "var(--um-terracotta)" : (dark ? "#a59079" : "var(--um-cream)"),
    color: active ? (dark ? "#2A1E12" : "var(--um-cream)") : (dark ? "#2A1E12" : "var(--um-ink)"),
    fontFamily: "var(--um-sans)", fontSize: "0.85rem", fontWeight: 600,
    cursor: "pointer", transition: "all 0.2s", letterSpacing: "0.02em",
  });

  const meta = [
    { icon: "⏱", label: "Prep", value: recipe.prep_time ? `${recipe.prep_time} min` : "—" },
    { icon: "👥", label: "Serves", value: recipe.servings || "—" },
    { icon: "🌍", label: "Cuisine", value: recipe.cuisine || "—" },
    { icon: "📊", label: "Level", value: recipe.difficulty ? recipe.difficulty.charAt(0).toUpperCase() + recipe.difficulty.slice(1) : "—" },
    { icon: "🥗", label: "Diet", value: recipe.is_vegan ? "Vegan" : recipe.is_vegetarian ? "Vegetarian" : "Omnivore" + (recipe.is_gluten_free ? " · GF" : "") },
    { icon: "💷", label: "Per serving", value: `£${parseFloat(recipe.cost_per_serving || 0).toFixed(2)}` },
  ];

  return (
    <div className="um-inner-page" style={{ background: "var(--um-paper)" }}>

      <article style={{ paddingTop: "7rem", paddingBottom: "6rem" }}>
        <div className="um-container" style={{ maxWidth: "1100px" }}>

          {/* ── Back button ── */}
          <button onClick={() => navigate("/recipes")} style={{
            display: "inline-flex", alignItems: "center", gap: "0.5rem",
            background: "none", border: "none", padding: 0,
            fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.2em",
            color: "var(--um-ink-mute)", cursor: "pointer", transition: "color 0.2s",
            marginBottom: "2rem",
          }}
          onMouseEnter={e => e.currentTarget.style.color = "var(--um-terracotta)"}
          onMouseLeave={e => e.currentTarget.style.color = "var(--um-ink-mute)"}
          >
            ← back to the index
          </button>

          {/* ── Header ── */}
          <header>
            <p style={{ fontFamily: "var(--um-script)", fontSize: "1.8rem", color: "var(--um-terracotta)", lineHeight: 1, margin: "0 0 0.2rem" }}>
              recipe of the day
            </p>
            <h1 style={{
              fontFamily: "var(--um-serif)", fontSize: "clamp(2.5rem,6vw,5rem)",
              color: "var(--um-ink)", lineHeight: 1.05, margin: "0 0 1.25rem",
            }}>
              <span style={{
                backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 8'><path d='M2 5 Q 50 1 100 4 T 198 4' stroke='%23B95A3A' stroke-width='2.5' fill='none' stroke-linecap='round'/></svg>\")",
                backgroundRepeat: "no-repeat", backgroundPosition: "bottom left",
                backgroundSize: "100% 0.45em", paddingBottom: "0.2em",
              }}>
                {recipe.title}
              </span>
            </h1>

            {/* Rating + tag */}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "1rem 1.5rem", marginBottom: "1.25rem" }}>
              {avgRating && (
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <StarRow value={Math.round(avgRating)} size={18} />
                  <span style={{ fontFamily: "var(--um-serif)", fontSize: "1.1rem", color: "var(--um-ink)" }}>{avgRating.toFixed(1)}</span>
                  <span style={{ fontSize: "0.85rem", color: "var(--um-ink-mute)" }}>· {allRatings.length} review{allRatings.length !== 1 ? "s" : ""}</span>
                </div>
              )}
              {recipe.cuisine && (
                <span style={{
                  border: "2px solid var(--um-terracotta)", color: "var(--um-terracotta)",
                  fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase",
                  padding: "0.25rem 0.65rem", borderRadius: "3px", transform: "rotate(-4deg)",
                  display: "inline-block", boxShadow: "var(--um-shadow-stamp)",
                }}>
                  {recipe.cuisine}
                </span>
              )}
            </div>

            {recipe.description && (
              <p style={{ fontFamily: "var(--um-edit)", fontStyle: "italic", fontSize: "1.1rem", color: "var(--um-ink-soft)", maxWidth: "640px", lineHeight: 1.65, marginBottom: "1.5rem" }}>
                {recipe.description}
              </p>
            )}

            {/* Action pill buttons */}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.6rem", marginBottom: "2.5rem" }}>
              <button onClick={toggleSave} style={pillBtn(saved)}>
                <span>{saved ? "♥" : "♡"}</span> {saved ? "Saved" : "Save"}
              </button>
              <button onClick={() => communityRef.current?.scrollIntoView({ behavior: "smooth" })}
                style={pillBtn(false)}>
                ★ Rate
              </button>
              <button onClick={() => window.print()} style={pillBtn(false)}>
                🖨 Print
              </button>
              <button onClick={async () => {
                const url = window.location.href;
                if (navigator.share) { try { await navigator.share({ title: recipe.title, url }); } catch {} }
                else { await navigator.clipboard.writeText(url); addToast("Link copied!", "success"); }
              }} style={pillBtn(false)}>
                🔗 Share
              </button>
              {/* Show Edit/Delete for the recipe's author — backend uses created_by, temp recipes use user_id */}
              {user && (recipe.created_by === user.id || recipe.user_id === user.id || recipe._isTemp) && (
                <>
                  <button onClick={openEdit} style={{ ...pillBtn(false), borderColor: "var(--um-sage-deep)", color: "var(--um-sage-deep)" }}>
                    ✏️ Edit
                  </button>
                  <button onClick={() => setShowDeleteRecipeConfirm(true)} style={{ ...pillBtn(false), borderColor: "#c0392b", color: "#c0392b" }}>
                    🗑 Delete
                  </button>
                </>
              )}
            </div>
          </header>

          {/* ── Hero grid: image (3) + sidebar (2) ── */}
          <div style={{ display: "grid", gridTemplateColumns: "3fr 2fr", gap: "2rem", alignItems: "start", marginBottom: "5rem" }}>
            {/* Image + photo upload */}
            <div>
              <div style={{ ...paperCard, overflow: "hidden" }}>
                {recipe.image_url
                  ? <img src={recipe.image_url} alt={recipe.title} style={{ width: "100%", aspectRatio: "4/3", objectFit: "cover", display: "block" }} />
                  : <div style={{ width: "100%", aspectRatio: "4/3", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "5rem", background: "var(--um-paper-deep)" }}>🍽</div>
                }
              </div>
              {/* Community photo upload */}
              <div style={{ marginTop: "1rem", display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.85rem 1rem", background: "rgba(185,90,58,0.06)", border: "1.5px dashed rgba(185,90,58,0.3)", borderRadius: "8px" }}>
                <span style={{ fontSize: "1.4rem" }}>📸</span>
                <div style={{ flex: 1 }}>
                  <p style={{ fontFamily: "var(--um-serif)", fontSize: "0.95rem", color: "var(--um-ink)", margin: "0 0 0.1rem" }}>Made this recipe?</p>
                  <p style={{ fontSize: "0.78rem", color: "var(--um-ink-mute)", margin: 0 }}>Share a photo of your version with the community</p>
                </div>
                <label style={{ padding: "0.45rem 1rem", borderRadius: "999px", background: "var(--um-terracotta)", color: "var(--um-cream)", fontFamily: "var(--um-sans)", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }}>
                  + Add photo
                  <input type="file" accept="image/*" style={{ display: "none" }}
                    onChange={e => { if (e.target.files?.[0]) addToast("Photo shared! ✨ (demo only)", "success"); }}
                  />
                </label>
              </div>
            </div>

            {/* "At a glance" sidebar */}
            <div style={{ ...paperCard, padding: "1.75rem", display: "flex", flexDirection: "column" }}>
              <p style={{ fontFamily: "var(--um-script)", fontSize: "1.5rem", color: "var(--um-sage-deep)", lineHeight: 1, margin: "0 0 0.2rem" }}>at a glance</p>
              <h3 style={{ fontFamily: "var(--um-serif)", fontSize: "1.5rem", color: "var(--um-ink)", margin: "0 0 1.25rem" }}>The essentials</h3>
              <ul style={{ listStyle: "none", padding: 0, margin: "0 0 1.5rem", flex: 1, display: "flex", flexDirection: "column", gap: "0" }}>
                {meta.map(m => (
                  <li key={m.label} style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    borderBottom: "1px dashed rgba(42,30,18,0.2)", padding: "0.7rem 0",
                  }}>
                    <span style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--um-ink-mute)" }}>
                      <span>{m.icon}</span> {m.label}
                    </span>
                    <span style={{ fontFamily: "var(--um-serif)", fontSize: "1rem", color: "var(--um-ink)", textAlign: "right" }}>{m.value}</span>
                  </li>
                ))}
              </ul>
              <button onClick={() => nutritionRef.current?.scrollIntoView({ behavior: "smooth" })}
                style={{ width: "100%", padding: "0.75rem", background: dark ? "#a59079" : "var(--um-ink)", color: dark ? "#2A1E12" : "var(--um-cream)", border: "none", borderRadius: "999px", fontFamily: "var(--um-sans)", fontSize: "0.88rem", fontWeight: 600, cursor: "pointer", letterSpacing: "0.04em", transition: "background 0.2s", marginBottom: "1rem" }}
                onMouseEnter={e => e.currentTarget.style.background = "var(--um-terracotta)"}
                onMouseLeave={e => e.currentTarget.style.background = dark ? "#a59079" : "var(--um-ink)"}
              >
                Jump to nutrition ↓
              </button>
              {/* Keep awake toggle */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.85rem 1rem", background: "var(--um-paper-deep)", borderRadius: "6px", border: "1px dashed rgba(42,30,18,0.25)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                  <span style={{ fontSize: "1.2rem" }}>{keepAwake ? "💡" : "🔦"}</span>
                  <div>
                    <p style={{ fontFamily: "var(--um-serif)", fontSize: "0.95rem", color: "var(--um-ink)", margin: 0 }}>Keep screen on</p>
                    <p style={{ fontSize: "0.62rem", textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--um-ink-mute)", margin: 0 }}>while you cook</p>
                  </div>
                </div>
                {/* Toggle */}
                <div onClick={() => setKeepAwake(k => !k)} style={{ width: "40px", height: "24px", background: keepAwake ? "var(--um-sage)" : "var(--um-paper-deep)", borderRadius: "999px", position: "relative", cursor: "pointer", transition: "background 0.2s", border: "1.5px solid rgba(42,30,18,0.2)", flexShrink: 0 }}>
                  <div style={{ position: "absolute", top: "3px", left: keepAwake ? "17px" : "3px", width: "16px", height: "16px", background: "white", borderRadius: "50%", transition: "left 0.2s", boxShadow: "0 1px 4px rgba(0,0,0,0.2)" }} />
                </div>
              </div>
            </div>
          </div>

          {/* ── Ingredients + Steps (5-col) ── */}
          <div style={{ display: "grid", gridTemplateColumns: "2fr 3fr", gap: "3.5rem", marginBottom: "5rem" }}>

            {/* Ingredients */}
            <section ref={ingredientsRef} style={{ borderLeft: "3px solid var(--um-terracotta)", paddingLeft: "1.25rem", scrollMarginTop: "6rem" }}>
              <p style={{ fontFamily: "var(--um-script)", fontSize: "1.8rem", color: "var(--um-terracotta)", lineHeight: 1, margin: "0 0 0.2rem" }}>from the pantry</p>
              <h2 style={{ fontFamily: "var(--um-serif)", fontSize: "2.5rem", color: "var(--um-ink)", margin: "0 0 1rem" }}>Ingredients</h2>

              {/* Serving adjuster */}
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.25rem", padding: "0.65rem 1rem", background: "rgba(185,90,58,0.06)", border: "1.5px dashed rgba(185,90,58,0.3)", borderRadius: "8px" }}>
                <span style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--um-ink-mute)", fontFamily: "var(--um-sans)", flexShrink: 0 }}>Servings</span>
                <button
                  type="button"
                  onClick={() => setServingMultiplier(m => Math.max(0.5, parseFloat((m - 0.5).toFixed(1))))}
                  style={{ width: "28px", height: "28px", borderRadius: "50%", border: "2px solid var(--um-terracotta)", background: "transparent", color: "var(--um-terracotta)", fontSize: "1.1rem", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, lineHeight: 1 }}
                >−</button>
                <span style={{ fontFamily: "var(--um-serif)", fontSize: "1.1rem", color: "var(--um-ink)", minWidth: "3.5rem", textAlign: "center" }}>
                  {recipe.servings
                    ? `${Math.round(recipe.servings * servingMultiplier * 2) / 2} serving${Math.round(recipe.servings * servingMultiplier) !== 1 ? "s" : ""}`
                    : `×${servingMultiplier}`}
                </span>
                <button
                  type="button"
                  onClick={() => setServingMultiplier(m => parseFloat((m + 0.5).toFixed(1)))}
                  style={{ width: "28px", height: "28px", borderRadius: "50%", border: "2px solid var(--um-terracotta)", background: "transparent", color: "var(--um-terracotta)", fontSize: "1.1rem", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, lineHeight: 1 }}
                >+</button>
                {servingMultiplier !== 1 && (
                  <button
                    type="button"
                    onClick={() => setServingMultiplier(1)}
                    style={{ marginLeft: "auto", fontSize: "0.72rem", background: "none", border: "none", color: "var(--um-ink-mute)", cursor: "pointer", textDecoration: "underline", fontFamily: "var(--um-sans)", padding: 0 }}
                  >reset</button>
                )}
              </div>

              {recipe.ingredients?.length > 0 ? (
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "0" }}>
                  {recipe.ingredients.map((ing, i) => {
                    const scaledQty = ing.quantity ? Math.round(ing.quantity * servingMultiplier * 10) / 10 : null;
                    return (
                    <li key={i} style={{
                      display: "flex", alignItems: "baseline", gap: "0.75rem",
                      borderBottom: "1px dotted rgba(42,30,18,0.22)", padding: "0.75rem 0",
                    }}>
                      <span style={{ color: "var(--um-terracotta)", flexShrink: 0 }}>✦</span>
                      <span style={{ fontFamily: "var(--um-serif)", fontSize: "1.05rem", color: "var(--um-ink)", lineHeight: 1.4 }}>
                        {ing.name}{scaledQty ? ` — ${scaledQty} ${ing.unit || ""}` : ""}
                      </span>
                    </li>
                    );
                  })}
                </ul>
              ) : (
                <p style={{ color: "var(--um-ink-mute)", fontStyle: "italic" }}>No ingredients listed.</p>
              )}
            </section>

            {/* Steps */}
            <section ref={stepsRef} style={{ scrollMarginTop: "6rem" }}>
              <p style={{ fontFamily: "var(--um-script)", fontSize: "1.8rem", color: "var(--um-sage-deep)", lineHeight: 1, margin: "0 0 0.2rem" }}>the method</p>
              <h2 style={{ fontFamily: "var(--um-serif)", fontSize: "2.5rem", color: "var(--um-ink)", margin: "0 0 1.5rem" }}>Steps</h2>
              {instructions.length > 0 ? (
                <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "1.75rem" }}>
                  {instructions.map((step, i) => (
                    <li key={i} style={{ display: "flex", gap: "1.25rem" }}>
                      <span style={{
                        flexShrink: 0, fontFamily: "var(--um-serif)",
                        fontSize: "clamp(2.5rem,5vw,3.8rem)", color: "var(--um-terracotta)",
                        lineHeight: 1, width: "3rem",
                      }}>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <p style={{ color: "var(--um-ink-soft)", fontSize: "1.05rem", lineHeight: 1.65, paddingTop: "0.5rem", margin: 0 }}>
                        {cleanStep(step)}
                      </p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p style={{ color: "var(--um-ink-mute)", fontStyle: "italic" }}>No instructions available.</p>
              )}
            </section>
          </div>

          {/* ── Nutrition ── */}
          <section ref={nutritionRef} style={{ marginBottom: "5rem", scrollMarginTop: "6rem" }}>
            <p style={{ fontFamily: "var(--um-script)", fontSize: "1.8rem", color: "var(--um-mustard)", lineHeight: 1, margin: "0 0 0.2rem" }}>on the label</p>
            <h2 style={{ fontFamily: "var(--um-serif)", fontSize: "2.5rem", color: "var(--um-ink)", margin: "0 0 0.75rem" }}>Nutritional info</h2>
            <p style={{ fontSize: "0.85rem", color: "var(--um-ink-mute)", marginBottom: "1.5rem" }}>Values per serving. {recipe.nutrition ? "Provided by the recipe author." : "Estimated — varies by exact ingredients used."}</p>
            {totalCals && totalCals > 0 ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: "1rem" }}>
                {[
                  { label: "Calories", value: totalCals,              unit: "kcal",        color: "var(--um-terracotta)" },
                  { label: "Protein",  value: totalProtein != null ? `${totalProtein}g` : null, unit: "per serving", color: "var(--um-sage-deep)" },
                  { label: "Carbs",    value: totalCarbs   != null ? `${totalCarbs}g`   : null, unit: "per serving", color: "#8a6200" },
                  { label: "Fats",     value: totalFat     != null ? `${totalFat}g`     : null, unit: "per serving", color: "var(--um-ink)" },
                  totalFibre  ? { label: "Fibre", value: `${totalFibre}g`,  unit: "per serving", color: "var(--um-sage-deep)" } : null,
                  totalSugar  ? { label: "Sugar", value: `${totalSugar}g`,  unit: "per serving", color: "var(--um-mustard)"  } : null,
                ].filter(Boolean).filter(entry => entry.value != null).map(entry => (
                  <div key={entry.label} style={{ ...paperCard, padding: "1.5rem 1rem", textAlign: "center" }}>
                    <p style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--um-ink-mute)", margin: "0 0 0.5rem" }}>{entry.label}</p>
                    <p style={{ fontFamily: "var(--um-serif)", fontSize: "2.8rem", color: entry.color, lineHeight: 1, margin: "0 0 0.25rem" }}>{entry.value}</p>
                    <p style={{ fontSize: "0.72rem", color: "var(--um-ink-mute)" }}>{entry.unit}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: "var(--um-ink-mute)", fontStyle: "italic" }}>Nutritional info not available for this recipe.</p>
            )}
          </section>

          {/* ── Community ── */}
          <section id="community" ref={communityRef} style={{ scrollMarginTop: "6rem" }}>
            {/* Section header */}
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", borderBottom: "2px dashed rgba(42,30,18,0.22)", paddingBottom: "1rem", marginBottom: "2rem" }}>
              <div>
                <p style={{ fontFamily: "var(--um-script)", fontSize: "1.8rem", color: "var(--um-terracotta)", lineHeight: 1, margin: "0 0 0.2rem" }}>the verdict</p>
                <h2 style={{ fontFamily: "var(--um-serif)", fontSize: "2.5rem", color: "var(--um-ink)", margin: 0 }}>Community kitchen</h2>
              </div>
              {avgRating && (
                <div style={{ textAlign: "right" }}>
                  <p style={{ fontFamily: "var(--um-serif)", fontSize: "2.8rem", color: "var(--um-ink)", lineHeight: 1, margin: 0 }}>
                    {avgRating.toFixed(1)}<span style={{ fontSize: "1.6rem", color: "var(--um-ink-mute)" }}>/5</span>
                  </p>
                  <p style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.2em", color: "var(--um-ink-mute)", marginTop: "0.3rem" }}>{allRatings.length} ratings</p>
                </div>
              )}
            </div>

            {/* Review form */}
            <div style={{ ...paperCard, padding: "2rem 2.25rem", marginBottom: "2.5rem" }}>
              <p style={{ fontFamily: "var(--um-script)", fontSize: "1.5rem", color: "var(--um-sage-deep)", lineHeight: 1, margin: "0 0 0.25rem" }}>leave your verdict</p>
              <h3 style={{ fontFamily: "var(--um-serif)", fontSize: "1.5rem", color: "var(--um-ink)", margin: "0 0 1.25rem" }}>How did it turn out?</h3>

              <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.1rem" }}>
                <span style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--um-ink-mute)" }}>Your rating</span>
                <StarRow value={myRating} size={24} onSelect={setMyRating} />
              </div>

              {!user && (
                <input value={myName} onChange={e => setMyName(e.target.value)} placeholder="Your name (optional)"
                  style={{ width: "100%", background: "var(--um-paper)", border: "2px solid rgba(42,30,18,0.15)", borderRadius: "4px", padding: "0.75rem 1rem", fontFamily: "var(--um-serif)", fontSize: "1rem", color: "var(--um-ink)", outline: "none", boxSizing: "border-box", marginBottom: "0.75rem", transition: "border-color 0.2s" }}
                  onFocus={e => e.target.style.borderColor = "var(--um-ink)"}
                  onBlur={e => e.target.style.borderColor = "rgba(42,30,18,0.15)"}
                />
              )}
              <textarea value={myReview} onChange={e => setMyReview(e.target.value)} rows={4}
                placeholder="Tell the kitchen what you tweaked, what you loved, what you'd change…"
                style={{ width: "100%", background: "var(--um-paper)", border: "2px solid rgba(42,30,18,0.15)", borderRadius: "4px", padding: "0.75rem 1rem", fontFamily: "var(--um-serif)", fontSize: "1rem", color: "var(--um-ink)", resize: "vertical", outline: "none", boxSizing: "border-box", transition: "border-color 0.2s" }}
                onFocus={e => e.target.style.borderColor = "var(--um-ink)"}
                onBlur={e => e.target.style.borderColor = "rgba(42,30,18,0.15)"}
              />
              <button onClick={user ? submitReview : () => navigate("/login")}
                disabled={submittingReview}
                style={{ marginTop: "1rem", padding: "0.75rem 1.75rem", background: dark ? "#a59079" : "var(--um-ink)", color: dark ? "#2A1E12" : "var(--um-cream)", border: "none", borderRadius: "999px", fontFamily: "var(--um-sans)", fontWeight: 600, fontSize: "0.88rem", letterSpacing: "0.04em", cursor: "pointer", transition: "background 0.2s" }}
                onMouseEnter={e => e.currentTarget.style.background = "var(--um-terracotta)"}
                onMouseLeave={e => e.currentTarget.style.background = dark ? "#a59079" : "var(--um-ink)"}
              >
                {!user ? "Log in to review" : submittingReview ? "Posting…" : "Post review"}
              </button>
            </div>

            {/* Review cards — rotated like feast-finder */}
            {allRatings.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                {allRatings.map((r, i) => (
                  <div key={i} style={{
                    ...paperCard, padding: "1.5rem 1.75rem",
                    transform: `rotate(${i % 2 === 0 ? -0.3 : 0.4}deg)`,
                  }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
                      <div>
                        <p style={{ fontFamily: "var(--um-serif)", fontSize: "1.1rem", color: "var(--um-ink)", margin: "0 0 0.2rem", lineHeight: 1 }}>{r.username || "Anonymous cook"}</p>
                        {r.created_at && (
                          <p style={{ fontSize: "0.62rem", textTransform: "uppercase", letterSpacing: "0.2em", color: "var(--um-ink-mute)", margin: 0 }}>
                            {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                          </p>
                        )}
                      </div>
                      <StarRow value={r.rating} size={16} />
                    </div>
                    {r.review && <p style={{ color: "var(--um-ink-soft)", lineHeight: 1.6, margin: 0 }}>{r.review}</p>}
                  </div>
                ))}
              </div>
            )}
          </section>

        </div>
      </article>

      {/* Delete Recipe Confirmation Modal */}
      {showDeleteRecipeConfirm && (
        <div className="um-modal-overlay" onClick={() => setShowDeleteRecipeConfirm(false)}>
          <div className="um-modal-box" onClick={e => e.stopPropagation()}>
            <h3 className="um-modal-title">Delete this recipe?</h3>
            <p className="um-modal-body">Are you sure you want to delete <strong>{recipe.title}</strong>?<br/>You'll have 6 seconds to undo.</p>
            <div className="um-modal-actions">
              <button className="um-btn um-btn-outline" onClick={() => setShowDeleteRecipeConfirm(false)}>Cancel</button>
              <button className="um-btn um-btn-danger" onClick={confirmDeleteRecipe}>Yes, delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Undo comment delete toast */}
      {showUndoComment && (
        <div style={{
          position: "fixed", bottom: "5rem", left: "50%", transform: "translateX(-50%)",
          background: "var(--um-ink)", color: "var(--um-cream)",
          padding: "0.85rem 1.5rem", borderRadius: "999px",
          fontFamily: "var(--um-sans)", fontSize: "0.88rem",
          zIndex: 9999, boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
          display: "flex", alignItems: "center", gap: "1rem",
          animation: "um-fade-in 0.2s ease",
        }}>
          <span>🗑 Comment deleted</span>
          <button onClick={undoDeleteComment} style={{
            background: "var(--um-terracotta)", color: "var(--um-cream)",
            border: "none", borderRadius: "999px", padding: "0.3rem 0.85rem",
            fontWeight: 700, cursor: "pointer", fontSize: "0.85rem",
          }}>Undo</button>
        </div>
      )}

      {/* ── Sticky anchor bar ── */}
      {showAnchorBar && (
        <div style={{
          position: "fixed", bottom: 0, left: 0, right: 0,
          background: "rgba(247,239,217,0.96)", backdropFilter: "blur(8px)",
          borderTop: "1.5px solid rgba(42,30,18,0.12)",
          display: "flex", justifyContent: "center", alignItems: "center",
          gap: "0.25rem", padding: "0.55rem 1rem",
          zIndex: 800, animation: "um-fade-in 0.25s ease",
          boxShadow: "0 -4px 20px rgba(42,30,18,0.08)",
        }}>
          {[
            { label: "Ingredients", ref: ingredientsRef },
            { label: "Steps",       ref: stepsRef       },
            { label: "Nutrition",   ref: nutritionRef   },
            { label: "Reviews",     ref: communityRef   },
          ].map(({ label, ref }) => (
            <button
              key={label}
              onClick={() => ref.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
              style={{
                background: "none", border: "none", cursor: "pointer",
                padding: "0.35rem 0.85rem", borderRadius: "999px",
                fontFamily: "var(--um-sans)", fontSize: "0.82rem", fontWeight: 600,
                color: "var(--um-ink)", letterSpacing: "0.02em",
                transition: "background 0.15s, color 0.15s",
              }}
              onMouseEnter={e => { e.currentTarget.style.background = "var(--um-terracotta)"; e.currentTarget.style.color = "#fff"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "none"; e.currentTarget.style.color = "var(--um-ink)"; }}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Edit Recipe Modal — Fix 5 */}
      {showEditModal && editForm && (
        <div className="um-modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="um-modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: "600px", width: "90vw", maxHeight: "85vh", overflowY: "auto" }}>
            <h3 className="um-modal-title">✏️ Edit Recipe</h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginTop: "1rem" }}>
              <div>
                <label style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--um-ink-mute)", display: "block", marginBottom: "0.35rem" }}>Recipe Title *</label>
                <input value={editForm.title} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))}
                  style={{ width: "100%", boxSizing: "border-box", padding: "0.65rem 0.85rem", border: "1.5px solid rgba(42,30,18,0.2)", borderRadius: "8px", fontFamily: "var(--um-sans)", fontSize: "0.95rem", color: "var(--um-ink)", background: "var(--um-warm-white)" }} />
              </div>
              <div>
                <label style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--um-ink-mute)", display: "block", marginBottom: "0.35rem" }}>Short Description</label>
                <input value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                  style={{ width: "100%", boxSizing: "border-box", padding: "0.65rem 0.85rem", border: "1.5px solid rgba(42,30,18,0.2)", borderRadius: "8px", fontFamily: "var(--um-sans)", fontSize: "0.95rem", color: "var(--um-ink)", background: "var(--um-warm-white)" }} />
              </div>
              <div style={{ display: "flex", gap: "1rem" }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--um-ink-mute)", display: "block", marginBottom: "0.35rem" }}>Cost per Serving (£)</label>
                  <input type="number" step="0.01" value={editForm.cost_per_serving} onChange={e => setEditForm(f => ({ ...f, cost_per_serving: e.target.value }))}
                    style={{ width: "100%", boxSizing: "border-box", padding: "0.65rem 0.85rem", border: "1.5px solid rgba(42,30,18,0.2)", borderRadius: "8px", fontFamily: "var(--um-sans)", fontSize: "0.95rem", color: "var(--um-ink)", background: "var(--um-warm-white)" }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--um-ink-mute)", display: "block", marginBottom: "0.35rem" }}>Prep Time (min)</label>
                  <input type="number" value={editForm.prep_time} onChange={e => setEditForm(f => ({ ...f, prep_time: e.target.value }))}
                    style={{ width: "100%", boxSizing: "border-box", padding: "0.65rem 0.85rem", border: "1.5px solid rgba(42,30,18,0.2)", borderRadius: "8px", fontFamily: "var(--um-sans)", fontSize: "0.95rem", color: "var(--um-ink)", background: "var(--um-warm-white)" }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--um-ink-mute)", display: "block", marginBottom: "0.35rem" }}>Servings</label>
                  <input type="number" min="1" value={editForm.servings} onChange={e => setEditForm(f => ({ ...f, servings: e.target.value }))}
                    style={{ width: "100%", boxSizing: "border-box", padding: "0.65rem 0.85rem", border: "1.5px solid rgba(42,30,18,0.2)", borderRadius: "8px", fontFamily: "var(--um-sans)", fontSize: "0.95rem", color: "var(--um-ink)", background: "var(--um-warm-white)" }} />
                </div>
              </div>
              <div style={{ display: "flex", gap: "1rem" }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--um-ink-mute)", display: "block", marginBottom: "0.35rem" }}>Difficulty</label>
                  <select value={editForm.difficulty} onChange={e => setEditForm(f => ({ ...f, difficulty: e.target.value }))}
                    style={{ width: "100%", boxSizing: "border-box", padding: "0.65rem 0.85rem", border: "1.5px solid rgba(42,30,18,0.2)", borderRadius: "8px", fontFamily: "var(--um-sans)", fontSize: "0.95rem", color: "var(--um-ink)", background: "var(--um-warm-white)" }}>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--um-ink-mute)", display: "block", marginBottom: "0.35rem" }}>Cuisine</label>
                  <input value={editForm.cuisine} onChange={e => setEditForm(f => ({ ...f, cuisine: e.target.value }))}
                    style={{ width: "100%", boxSizing: "border-box", padding: "0.65rem 0.85rem", border: "1.5px solid rgba(42,30,18,0.2)", borderRadius: "8px", fontFamily: "var(--um-sans)", fontSize: "0.95rem", color: "var(--um-ink)", background: "var(--um-warm-white)" }} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--um-ink-mute)", display: "block", marginBottom: "0.35rem" }}>Instructions *</label>
                <textarea rows={8} value={editForm.instructions} onChange={e => setEditForm(f => ({ ...f, instructions: e.target.value }))}
                  style={{ width: "100%", boxSizing: "border-box", padding: "0.65rem 0.85rem", border: "1.5px solid rgba(42,30,18,0.2)", borderRadius: "8px", fontFamily: "var(--um-sans)", fontSize: "0.93rem", color: "var(--um-ink)", background: "var(--um-warm-white)", resize: "vertical" }} />
              </div>
              <div>
                <label style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--um-ink-mute)", display: "block", marginBottom: "0.5rem" }}>Dietary Info</label>
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  {[{ key: "is_vegetarian", label: "🌿 Vegetarian" }, { key: "is_vegan", label: "🌱 Vegan" }, { key: "is_gluten_free", label: "🌾 Gluten Free" }].map(({ key, label }) => (
                    <label key={key} style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.4rem 0.85rem", borderRadius: "999px", border: `2px solid ${editForm[key] ? "var(--um-terracotta)" : "rgba(42,30,18,0.2)"}`, background: editForm[key] ? "var(--um-terracotta)" : "transparent", color: editForm[key] ? "var(--um-cream)" : "var(--um-ink)", fontSize: "0.82rem", cursor: "pointer", transition: "all 0.2s" }}>
                      <input type="checkbox" checked={editForm[key]} onChange={e => setEditForm(f => ({ ...f, [key]: e.target.checked }))} style={{ display: "none" }} />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="um-modal-actions" style={{ marginTop: "1.5rem" }}>
              <button className="um-btn um-btn-outline" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="um-btn um-btn-primary" onClick={saveEdit} disabled={editSaving}>
                {editSaving ? "Saving…" : "✓ Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default RecipeDetail;
