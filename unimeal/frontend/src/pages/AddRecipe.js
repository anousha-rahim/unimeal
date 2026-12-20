import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import { useTempRecipes } from "../context/TempRecipesContext";
import Footer from "../components/Footer";

const CUISINE_OPTIONS = ["Italian", "Chinese", "British", "Mexican", "Indian", "French", "Japanese", "Mediterranean", "Thai", "American", "Pakistani"];
const UNIT_OPTIONS = ["g", "ml", "each", "tbsp", "tsp", "cup", "kg", "l"];

function AddRecipe() {
  const { user, token } = useAuth();
  const { addToast } = useToast();
  const { addTempRecipe } = useTempRecipes();
  const navigate = useNavigate();
  const imageInputRef = useRef(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    instructions: "",
    cost_per_serving: "",
    prep_time: "",
    difficulty: "easy",
    cuisine: "",
    servings: "2",
    is_vegetarian: false,
    is_vegan: false,
    is_gluten_free: false,
    is_high_protein: false,
  });

  // Cost calculator
  const [showCalc, setShowCalc]         = useState(false);
  const [calcTotal, setCalcTotal]       = useState("");
  const [calcServings, setCalcServings] = useState("");

  const [ingredients, setIngredients] = useState([{ name: "", quantity: "", unit: "g" }]);
  const [nutrition, setNutrition] = useState({ calories: "", protein: "", carbs: "", fat: "", fibre: "", sugar: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [recipeImage, setRecipeImage] = useState(null);
  const [recipeImagePreview, setRecipeImagePreview] = useState(null);

  if (!user) { navigate("/login"); return null; }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const handleIngredientChange = (index, field, value) => {
    setIngredients(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const addIngredientRow = () => setIngredients(prev => [...prev, { name: "", quantity: "", unit: "g" }]);

  const removeIngredientRow = (index) => {
    if (ingredients.length === 1) return;
    setIngredients(prev => prev.filter((_, i) => i !== index));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setRecipeImage(file);
    const reader = new FileReader();
    reader.onload = (ev) => setRecipeImagePreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.title || !form.instructions || !form.cost_per_serving || !form.prep_time) {
      setError("Please fill in title, instructions, cost, and prep time.");
      return;
    }
    const validIngredients = ingredients.filter(ing => ing.name && ing.quantity);
    if (validIngredients.length === 0) {
      setError("Please add at least one ingredient.");
      return;
    }
    setSubmitting(true);

    const nutritionPayload = Object.fromEntries(
      Object.entries(nutrition)
        .filter(([, v]) => v !== "" && !isNaN(parseFloat(v)))
        .map(([k, v]) => [k, parseFloat(v)])
    );

    const payload = {
      ...form,
      cost_per_serving: parseFloat(form.cost_per_serving),
      prep_time: parseInt(form.prep_time),
      servings: parseInt(form.servings) || 2,
      image_url: recipeImagePreview || null,
      nutrition: Object.keys(nutritionPayload).length > 0 ? nutritionPayload : null,
      ingredients: validIngredients.map(ing => ({
        name: ing.name,
        quantity: parseFloat(ing.quantity),
        unit: ing.unit,
      })),
    };

    // Try to save to API first
    let savedToApi = false;
    try {
      await axios.post(`${process.env.REACT_APP_API_URL}/api/recipes`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      savedToApi = true;
    } catch {
      // API unavailable — add locally so it still shows up
    }

    // Only add to temp context if the API save failed (prevents duplicate cards)
    if (!savedToApi) {
      addTempRecipe({ ...payload, user_id: user?.id });
    }
    addToast("🎉 Your recipe has been added to the cookbook!", "success");
    navigate("/recipes");
    setSubmitting(false);
  };

  return (
    <div className="um-inner-page">

      <div className="um-page-banner um-bg-ink">
        <div className="um-container um-page-banner-inner">
          <p className="um-script um-script-light">add to the collection</p>
          <h1 className="um-page-banner-title">Add Recipe</h1>
          <p className="um-page-banner-sub">
            Every student kitchen deserves a good recipe. Share yours and help someone eat better for less.
          </p>
        </div>
      </div>

      <div className="um-add-recipe-layout-wrap" style={{ padding: "3rem 0 5rem" }}>
        <div className="um-container">
          <div className="um-add-recipe-layout">

            {/* Sidebar */}
            <aside className="um-add-recipe-sidebar">
              <div className="um-add-recipe-sidebar-inner">
                <p className="um-script" style={{ color: "var(--um-terracotta)", fontSize: "1.3rem" }}>from the kitchen</p>
                <h3 style={{ fontFamily: "var(--um-font-serif)", fontSize: "1.05rem", fontWeight: 600, color: "var(--um-ink)", marginTop: "0.5rem" }}>
                  Tips for a great recipe
                </h3>
                <ul style={{ marginTop: "1rem", display: "flex", flexDirection: "column", gap: "0.85rem", listStyle: "none", padding: 0 }}>
                  {[
                    { icon: "✦", text: "Be specific with quantities and units" },
                    { icon: "✦", text: "Break instructions into clear numbered steps" },
                    { icon: "✦", text: "Include realistic cost per serving" },
                    { icon: "✦", text: "Tag dietary info so students can filter easily" },
                    { icon: "✦", text: "Add a photo to make your recipe stand out!" },
                  ].map((tip, i) => (
                    <li key={i} style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start", fontSize: "0.88rem", color: "var(--um-ink-muted)" }}>
                      <span style={{ color: "var(--um-terracotta)", flexShrink: 0, marginTop: "1px" }}>{tip.icon}</span>
                      {tip.text}
                    </li>
                  ))}
                </ul>

                <div style={{
                  marginTop: "2rem", padding: "1.25rem",
                  background: "rgba(193,68,14,0.07)", borderRadius: "12px",
                  border: "1px solid rgba(193,68,14,0.15)",
                }}>
                  <p className="um-script" style={{ color: "var(--um-terracotta)", fontSize: "1.1rem" }}>budget friendly</p>
                  <p style={{ fontSize: "0.85rem", color: "var(--um-ink-muted)", marginTop: "0.35rem" }}>
                    Recipes at Rs 320 or less per serving get a green price tag in our listings.
                  </p>
                </div>
              </div>
            </aside>

            {/* Form card */}
            <div className="um-add-recipe-card">

              {error && (
                <div className="um-auth-error" style={{ marginBottom: "1.5rem" }}>{error}</div>
              )}

              <form onSubmit={handleSubmit}>

                {/* ── Section 1: Basic Info ── */}
                <div className="um-add-section">
                  <div className="um-add-section-label">
                    <span className="um-add-section-num">01</span>
                    <h2 className="um-add-section-title">Basic Info</h2>
                  </div>

                  <div className="um-nb-field">
                    <label className="um-nb-label">Recipe Title <span className="um-required">*</span></label>
                    <input
                      type="text" className="um-nb-input" name="title"
                      placeholder="e.g. One-Pot Lemon Pasta"
                      value={form.title} onChange={handleChange}
                    />
                  </div>

                  <div className="um-nb-field">
                    <label className="um-nb-label">Short Description</label>
                    <input
                      type="text" className="um-nb-input" name="description"
                      placeholder="One or two sentences about the dish"
                      value={form.description} onChange={handleChange}
                    />
                  </div>

                  <div className="um-nb-row">
                  <div className="um-nb-field">
                      <label className="um-nb-label">Cost per Serving (Rs) <span className="um-required">*</span></label>
                      <input type="number" className="um-nb-input" name="cost_per_serving"
                        step="1" placeholder="200" value={form.cost_per_serving} onChange={handleChange} />
                      {/* Helper text */}
                      <p style={{ fontSize: "0.75rem", color: "var(--um-ink-muted)", marginTop: "0.3rem", lineHeight: 1.4 }}>
                        e.g. if a pot of daal costs Rs 600 in total and feeds 3, enter Rs 200.{" "}
                        <button type="button" onClick={() => setShowCalc(s => !s)}
                          style={{ background: "none", border: "none", color: "var(--um-terracotta)", cursor: "pointer", fontFamily: "var(--um-sans)", fontSize: "0.75rem", fontWeight: 700, padding: 0, textDecoration: "underline" }}>
                          {showCalc ? "Hide calculator" : "Use calculator"}
                        </button>
                      </p>
                      {/* Inline calculator */}
                      {showCalc && (
                        <div style={{ marginTop: "0.5rem", padding: "0.75rem", background: "rgba(185,90,58,0.06)", borderRadius: "8px", border: "1px solid rgba(185,90,58,0.2)", display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", fontSize: "0.85rem" }}>
                          <span style={{ color: "var(--um-ink-muted)" }}>Total cost Rs</span>
                          <input type="number" min="0" step="1" placeholder="600" value={calcTotal}
                            onChange={e => {
                              setCalcTotal(e.target.value);
                              const t = parseFloat(e.target.value), s = parseFloat(calcServings || form.servings);
                              if (t > 0 && s > 0) handleChange({ target: { name: "cost_per_serving", value: String(Math.round(t / s)) } });
                            }}
                            style={{ width: "70px", padding: "0.3rem 0.5rem", border: "1px solid rgba(42,30,18,0.2)", borderRadius: "6px", fontFamily: "var(--um-sans)", fontSize: "0.85rem" }}
                          />
                          <span style={{ color: "var(--um-ink-muted)" }}>÷ servings</span>
                          <input type="number" min="1" step="1" placeholder={form.servings || "2"} value={calcServings}
                            onChange={e => {
                              setCalcServings(e.target.value);
                              const t = parseFloat(calcTotal), s = parseFloat(e.target.value);
                              if (t > 0 && s > 0) handleChange({ target: { name: "cost_per_serving", value: String(Math.round(t / s)) } });
                            }}
                            style={{ width: "60px", padding: "0.3rem 0.5rem", border: "1px solid rgba(42,30,18,0.2)", borderRadius: "6px", fontFamily: "var(--um-sans)", fontSize: "0.85rem" }}
                          />
                          {form.cost_per_serving && <span style={{ color: "var(--um-terracotta)", fontWeight: 700 }}>= Rs {form.cost_per_serving}/serving</span>}
                        </div>
                      )}
                    </div>
                    <div className="um-nb-field">
                      <label className="um-nb-label">Prep Time (min) <span className="um-required">*</span></label>
                      <input type="number" className="um-nb-input" name="prep_time"
                        placeholder="20" value={form.prep_time} onChange={handleChange} />
                    </div>
                  </div>

                  <div className="um-nb-row">
                    <div className="um-nb-field">
                      <label className="um-nb-label">Difficulty</label>
                      <select className="um-nb-select" name="difficulty" value={form.difficulty} onChange={handleChange}>
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                      </select>
                    </div>
                    <div className="um-nb-field">
                      <label className="um-nb-label">Cuisine</label>
                      <select className="um-nb-select" name="cuisine" value={form.cuisine} onChange={handleChange}>
                        <option value="">Select...</option>
                        {CUISINE_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div className="um-nb-field" style={{ maxWidth: "120px" }}>
                      <label className="um-nb-label">Servings</label>
                      <input type="number" className="um-nb-input" name="servings"
                        value={form.servings} onChange={handleChange} min="1" />
                    </div>
                  </div>

                  {/* Dietary pills */}
                  <div className="um-nb-field">
                    <label className="um-nb-label">Dietary Info</label>
                    <div className="um-diet-pills">
                      {[
                        { key: "is_vegetarian", label: "🌿 Vegetarian" },
                        { key: "is_vegan", label: "🌱 Vegan" },
                        { key: "is_gluten_free", label: "🌾 Gluten Free" },
                        { key: "is_high_protein", label: "💪 High Protein" },
                      ].map(({ key, label }) => (
                        <label key={key} className={`um-diet-pill ${form[key] ? "active" : ""}`}>
                          <input type="checkbox" name={key} checked={form[key]} onChange={handleChange} />
                          {label}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                {/* ── Section 2: Ingredients ── */}
                <div className="um-add-section">
                  <div className="um-add-section-label">
                    <span className="um-add-section-num">02</span>
                    <h2 className="um-add-section-title">Ingredients <span className="um-required">*</span></h2>
                  </div>

                  <div className="um-ingredients-list">
                    {ingredients.map((ing, index) => (
                      <div key={index} className="um-ingredient-row-input">
                        <input
                          type="text" className="um-nb-input um-ing-name"
                          placeholder="Ingredient name"
                          value={ing.name}
                          onChange={e => handleIngredientChange(index, "name", e.target.value)}
                        />
                        <div className="um-ing-qty-unit-wrap">
                          <input
                            type="number" className="um-nb-input um-ing-qty"
                            placeholder="Qty"
                            value={ing.quantity}
                            onChange={e => handleIngredientChange(index, "quantity", e.target.value)}
                          />
                          <select
                            className="um-nb-select um-ing-unit"
                            value={ing.unit}
                            onChange={e => handleIngredientChange(index, "unit", e.target.value)}
                          >
                            {UNIT_OPTIONS.map(u => <option key={u} value={u}>{u}</option>)}
                          </select>
                        </div>
                        <button
                          type="button" className="um-ing-remove"
                          onClick={() => removeIngredientRow(index)}
                          disabled={ingredients.length === 1}
                          aria-label="Remove ingredient"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                  <button type="button" className="um-btn um-btn-outline um-btn-sm um-add-ing-btn" onClick={addIngredientRow}>
                    + Add Ingredient
                  </button>
                </div>

                {/* ── Section 3: Instructions ── */}
                <div className="um-add-section">
                  <div className="um-add-section-label">
                    <span className="um-add-section-num">03</span>
                    <h2 className="um-add-section-title">Instructions <span className="um-required">*</span></h2>
                  </div>

                  <div className="um-nb-field">
                    <textarea
                      className="um-nb-textarea" name="instructions" rows={9}
                      placeholder={"1. Boil the pasta according to packet instructions.\n2. Heat olive oil in a pan over medium heat.\n3. Add garlic and cook for 1 minute until fragrant.\n4. Toss pasta with sauce and serve hot."}
                      value={form.instructions} onChange={handleChange}
                    />
                    <span className="um-nb-hint">Write each step on a new line, starting with the step number.</span>
                  </div>
                </div>

                {/* ── Section 4: Recipe Photo ── */}
                <div className="um-add-section">
                  <div className="um-add-section-label">
                    <span className="um-add-section-num">04</span>
                    <h2 className="um-add-section-title">Recipe Photo</h2>
                  </div>

                  <div className="um-nb-field">
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={handleImageChange}
                    />

                    {recipeImagePreview ? (
                      <div style={{ position: "relative", display: "inline-block", width: "100%" }}>
                        <img
                          src={recipeImagePreview}
                          alt="Recipe preview"
                          style={{
                            width: "100%", maxHeight: "280px", objectFit: "cover",
                            borderRadius: "12px", border: "2px solid var(--um-border)",
                            display: "block",
                          }}
                        />
                        <div style={{ display: "flex", gap: "0.65rem", marginTop: "0.75rem" }}>
                          <button
                            type="button"
                            className="um-btn um-btn-outline um-btn-sm"
                            onClick={() => imageInputRef.current?.click()}
                          >
                            📷 Change Photo
                          </button>
                          <button
                            type="button"
                            className="um-btn um-btn-ghost um-btn-sm"
                            onClick={() => { setRecipeImage(null); setRecipeImagePreview(null); }}
                            style={{ color: "var(--um-ink-muted)" }}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        onClick={() => imageInputRef.current?.click()}
                        style={{
                          border: "2px dashed rgba(193,68,14,0.35)",
                          borderRadius: "12px",
                          padding: "2.5rem 1.5rem",
                          textAlign: "center",
                          cursor: "pointer",
                          background: "rgba(193,68,14,0.03)",
                          transition: "background 0.2s, border-color 0.2s",
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = "rgba(193,68,14,0.07)"; e.currentTarget.style.borderColor = "rgba(193,68,14,0.55)"; }}
                        onMouseLeave={e => { e.currentTarget.style.background = "rgba(193,68,14,0.03)"; e.currentTarget.style.borderColor = "rgba(193,68,14,0.35)"; }}
                      >
                        <div style={{ fontSize: "2.5rem", marginBottom: "0.5rem" }}>🍽</div>
                        <p style={{ fontFamily: "var(--um-font-serif)", fontSize: "1rem", color: "var(--um-ink)", marginBottom: "0.3rem" }}>
                          Add a photo of your dish
                        </p>
                        <p style={{ fontSize: "0.82rem", color: "var(--um-ink-muted)" }}>
                          Click to upload · PNG or JPG · Recipes with photos get more views
                        </p>
                        <button
                          type="button"
                          className="um-btn um-btn-outline um-btn-sm"
                          style={{ marginTop: "1rem" }}
                          onClick={e => { e.stopPropagation(); imageInputRef.current?.click(); }}
                        >
                          📷 Choose Image
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* ── Section 5: Nutrition Info (optional) ── */}
                <div className="um-add-section">
                  <div className="um-add-section-label">
                    <span className="um-add-section-num">05</span>
                    <h2 className="um-add-section-title">Nutrition Info <span style={{ fontSize: "0.75rem", fontWeight: 400, color: "var(--um-ink-muted)", marginLeft: "0.5rem" }}>(optional, per serving)</span></h2>
                  </div>

                  <p style={{ fontSize: "0.82rem", color: "var(--um-ink-muted)", marginBottom: "1.25rem", lineHeight: 1.5 }}>
                    Fill in any nutritional values you know — leave blank anything you're not sure about. These help students track their diet.
                  </p>

                  <div className="um-nb-row" style={{ flexWrap: "wrap", gap: "0.85rem" }}>
                    {[
                      { key: "calories", label: "Calories", unit: "kcal", placeholder: "450" },
                      { key: "protein",  label: "Protein",  unit: "g",    placeholder: "22" },
                      { key: "carbs",    label: "Carbs",    unit: "g",    placeholder: "55" },
                      { key: "fat",      label: "Fat",      unit: "g",    placeholder: "12" },
                      { key: "fibre",    label: "Fibre",    unit: "g",    placeholder: "4"  },
                      { key: "sugar",    label: "Sugar",    unit: "g",    placeholder: "6"  },
                    ].map(({ key, label, unit, placeholder }) => (
                      <div key={key} className="um-nb-field" style={{ minWidth: "120px", flex: "1 1 120px" }}>
                        <label className="um-nb-label">{label}</label>
                        <div style={{ position: "relative" }}>
                          <input
                            type="number"
                            className="um-nb-input"
                            placeholder={placeholder}
                            min="0"
                            step="0.1"
                            value={nutrition[key]}
                            onChange={e => setNutrition(prev => ({ ...prev, [key]: e.target.value }))}
                            style={{ paddingRight: "2.2rem" }}
                          />
                          <span style={{
                            position: "absolute", right: "0.65rem", top: "50%", transform: "translateY(-50%)",
                            fontSize: "0.72rem", color: "var(--um-ink-muted)", pointerEvents: "none",
                            fontFamily: "var(--um-sans)", letterSpacing: "0.05em",
                          }}>{unit}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ marginTop: "1rem", padding: "0.75rem 1rem", background: "rgba(126,140,94,0.08)", borderRadius: "8px", border: "1px solid rgba(126,140,94,0.2)", fontSize: "0.8rem", color: "var(--um-ink-muted)", lineHeight: 1.5 }}>
                    💡 <strong>Tip:</strong> You can find nutritional values on ingredient packaging, or use a free tool like <em>Cronometer</em> or <em>MyFitnessPal</em> to estimate them.
                  </div>
                </div>

                {/* ── Submit ── */}
                <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: "0.5rem" }}>
                  <button
                    type="submit"
                    className="um-btn um-btn-primary um-btn-lg"
                    disabled={submitting}
                    style={{ minWidth: "200px" }}
                  >
                    {submitting ? "Adding to the cookbook..." : "✦ Create Recipe"}
                  </button>
                </div>

              </form>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default AddRecipe;
