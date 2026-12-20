import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import LoadingScreen from "../components/LoadingScreen";

const BUDGET_OPTIONS = [
  // value = maximum PKR per serving; weekly figure assumes 21 meals
  { label: "Very tight — up to Rs 250 a meal",  sublabel: "(≈ Rs 5,000/week)",  value: 250 },
  { label: "Budget — up to Rs 500 a meal",      sublabel: "(≈ Rs 10,500/week)", value: 500 },
  { label: "Comfortable — up to Rs 800 a meal", sublabel: "(≈ Rs 17,000/week)", value: 800 },
  { label: "Flexible — any price",              sublabel: "(no limit)",         value: 100000 },
];

const TIME_OPTIONS = [
  { label: "Under 15 minutes", value: 15 },
  { label: "15–30 minutes",    value: 30 },
  { label: "30–45 minutes",    value: 45 },
  { label: "Any — I have time", value: 999 },
];

const MEAL_SLOTS = [
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch",     label: "Lunch" },
  { key: "dinner",    label: "Dinner" },
];

function CustomMealPlan() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const { addToast } = useToast();

  const [budget, setBudget]           = useState(null);
  const [isVegetarian, setVegetarian] = useState(false);
  const [isVegan, setVegan]           = useState(false);
  const [isGlutenFree, setGlutenFree] = useState(false);
  const [isHighProtein, setHighProtein] = useState(false);
  const [maxPrepTime, setMaxPrepTime] = useState(null);
  const [mealSlots, setMealSlots]     = useState(["breakfast", "lunch", "dinner"]);
  const [generating, setGenerating]   = useState(false);
  const [errors, setErrors]           = useState({});

  if (!token) {
    return (
      <div className="um-cmp-page">
        <div className="um-cmp-inner">
          <Link to="/" className="um-cmp-back">← Back to home</Link>
          <div className="um-cmp-card">
            <h2 className="um-cmp-card-title">Sign in first</h2>
            <p className="um-cmp-card-sub">You need an account to generate a custom meal plan.</p>
            <div className="um-cmp-actions">
              <Link to="/login" className="um-btn um-btn-primary">Sign In</Link>
              <Link to="/login" className="um-btn um-btn-outline um-btn-outline-light">Create Account</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const toggleSlot = (key) => {
    setMealSlots(prev => prev.includes(key) ? prev.filter(s => s !== key) : [...prev, key]);
  };

  const validate = () => {
    const errs = {};
    if (!budget) errs.budget = "Please choose a weekly budget.";
    if (!maxPrepTime) errs.time = "Please choose how much time you have.";
    if (mealSlots.length === 0) errs.slots = "Please select at least one meal type.";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleGenerate = async () => {
    if (!validate()) return;
    setGenerating(true);
    try {
      await axios.post(
        `${process.env.REACT_APP_API_URL}/api/meal-plans/custom`,
        {
          max_cost_per_serving: budget,
          is_vegetarian: isVegetarian,
          is_vegan: isVegan,
          is_gluten_free: isGlutenFree,
          is_high_protein: isHighProtein,
          max_prep_time: maxPrepTime,
          meal_slots: mealSlots,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      addToast("Your custom meal plan is ready!", "success");
      navigate("/meal-planner");
    } catch (err) {
      const msg = err.response?.data?.error || "Could not generate meal plan. Try relaxing your filters.";
      addToast(msg, "error");
    }
    setGenerating(false);
  };

  if (generating) return <LoadingScreen message="Building your personalised meal plan..." />;

  return (
    <div className="um-cmp-page">
      <div className="um-cmp-inner">

        {/* Fixed back button */}
        <Link to="/" className="um-cmp-back um-cmp-back-visible">← Back to home</Link>

        <div className="um-cmp-hero">
          <p className="um-script um-cmp-script">built just for you</p>
          <h1 className="um-cmp-title">Get Your Custom Meal Plan</h1>
          <p className="um-cmp-subtitle">
            Answer a few quick questions and we'll build a full week of meals that fits your budget and lifestyle.
          </p>
        </div>

        {/* Budget */}
        <div className="um-cmp-section">
          <h2 className="um-cmp-section-title">
            <span className="um-cmp-num">01</span>
            What is your weekly food budget?
          </h2>
          {errors.budget && <p className="um-cmp-field-error">{errors.budget}</p>}
          <div className="um-cmp-option-grid">
            {BUDGET_OPTIONS.map(opt => (
              <button
                key={opt.label}
                type="button"
                className={`um-cmp-option ${budget === opt.value ? "selected" : ""}`}
                onClick={() => { setBudget(opt.value); setErrors(e => ({ ...e, budget: null })); }}
              >
                <span>{opt.label}</span>
                <span style={{ display: "block", fontSize: "0.72rem", opacity: 0.7, marginTop: "0.2rem", fontStyle: "italic" }}>{opt.sublabel}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Dietary */}
        <div className="um-cmp-section">
          <h2 className="um-cmp-section-title">
            <span className="um-cmp-num">02</span>
            Any dietary preferences?
          </h2>
          <p className="um-cmp-section-hint">Select all that apply. Leave blank for no restrictions.</p>
          <div className="um-cmp-pill-row">
            <label className={`um-cmp-pill ${isVegetarian ? "selected" : ""}`}>
              <input type="checkbox" checked={isVegetarian}
                onChange={e => { setVegetarian(e.target.checked); if (!e.target.checked) setVegan(false); }} />
              Vegetarian
            </label>
            <label className={`um-cmp-pill ${isVegan ? "selected" : ""}`}>
              <input type="checkbox" checked={isVegan}
                onChange={e => { setVegan(e.target.checked); if (e.target.checked) setVegetarian(true); }} />
              Vegan
            </label>
            <label className={`um-cmp-pill ${isGlutenFree ? "selected" : ""}`}>
              <input type="checkbox" checked={isGlutenFree}
                onChange={e => setGlutenFree(e.target.checked)} />
              Gluten Free
            </label>
            <label className={`um-cmp-pill ${isHighProtein ? "selected" : ""}`}>
              <input type="checkbox" checked={isHighProtein}
                onChange={e => setHighProtein(e.target.checked)} />
              High Protein
            </label>
          </div>
        </div>

        {/* Time */}
        <div className="um-cmp-section">
          <h2 className="um-cmp-section-title">
            <span className="um-cmp-num">03</span>
            How much time can you spend cooking per meal?
          </h2>
          {errors.time && <p className="um-cmp-field-error">{errors.time}</p>}
          <div className="um-cmp-option-grid">
            {TIME_OPTIONS.map(opt => (
              <button
                key={opt.label}
                type="button"
                className={`um-cmp-option ${maxPrepTime === opt.value ? "selected" : ""}`}
                onClick={() => { setMaxPrepTime(opt.value); setErrors(e => ({ ...e, time: null })); }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Meal slots */}
        <div className="um-cmp-section">
          <h2 className="um-cmp-section-title">
            <span className="um-cmp-num">04</span>
            Which meals do you want to plan?
          </h2>
          {errors.slots && <p className="um-cmp-field-error">{errors.slots}</p>}
          <div className="um-cmp-pill-row">
            {MEAL_SLOTS.map(slot => (
              <label
                key={slot.key}
                className={`um-cmp-pill ${mealSlots.includes(slot.key) ? "selected" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={mealSlots.includes(slot.key)}
                  onChange={() => { toggleSlot(slot.key); setErrors(e => ({ ...e, slots: null })); }}
                />
                {slot.label}
              </label>
            ))}
          </div>
        </div>

        {/* Generate */}
        <div className="um-cmp-generate-wrap">
          <button
            type="button"
            className="um-cmp-generate-btn"
            onClick={handleGenerate}
            disabled={generating}
          >
            Generate My Meal Plan
          </button>
          <p className="um-cmp-generate-note">
            This will fill your current week's planner. You can edit it afterwards.
          </p>
        </div>

      </div>
    </div>
  );
}

export default CustomMealPlan;
