import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { motion, useScroll, useTransform } from "framer-motion";
import { useAuth } from "../context/AuthContext";

/* Back-to-top: shown after scrolling 500px */
function useScrollTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 500);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return show;
}

/* ---------------- Static content ---------------- */

const POPULAR_TAGS = ["Dal Chawal", "Pasta", "Salad"];

const MARQUEE_PRICES = [
  { label: "Dal Chawal", gbp: 0.90 },
  { label: "Garlic Butter Pasta", gbp: 1.50 },
  { label: "Egg Fried Rice", gbp: 1.30 },
  { label: "Overnight Oats", gbp: 0.70 },
  { label: "Veggie Buddha Bowl", gbp: 1.80 },
  { label: "Paneer Bhurji", gbp: 2.00 },
];
// Legacy string array kept for reference — replaced by MARQUEE_PRICES
const MARQUEE_ITEMS = [
  "Dal Chawal — £0.90",
  "Garlic Butter Pasta — £1.50",
  "Egg Fried Rice — £1.30",
  "Overnight Oats — £0.70",
  "Veggie Buddha Bowl — £1.80",
  "Paneer Bhurji — £2.00",
];

/* Improvement #4 + #5: real Unsplash images, restricted tag set */
const POPULAR_RECIPES = [
  { name: "Veggie Buddha Bowl",     price: 1.80, time: "20 min", kcal: 380, difficulty: "Easy",   tags: ["Veg", "Easy", "Gluten Free"], image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400", ingredients: ["1 cup quinoa", "1/2 cup chickpeas", "Mixed greens", "Tahini drizzle", "Lemon"], method: "Cook quinoa. Toss greens & chickpeas. Top with tahini and lemon." },
  { name: "Budget Margherita Pizza", price: 2.50, time: "30 min", kcal: 520, difficulty: "Medium", tags: ["Veg", "Easy"],                image: "https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=400", ingredients: ["Pizza base", "Tomato passata", "Mozzarella", "Fresh basil", "Olive oil"], method: "Spread sauce, add cheese, bake 12 min, finish with basil." },
  { name: "Rainbow Protein Salad",   price: 1.20, time: "10 min", kcal: 290, difficulty: "Easy",   tags: ["Veg", "Easy", "High-Protein", "Gluten Free"], image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400", ingredients: ["Lettuce", "Boiled egg", "Beans", "Sweetcorn", "Yoghurt dressing"], method: "Chop, layer, dress. Done in ten." },
  { name: "Garlic Butter Pasta",     price: 1.50, time: "15 min", kcal: 440, difficulty: "Easy",   tags: ["Veg", "Easy"],                image: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400", ingredients: ["200g spaghetti", "4 tbsp butter", "6 cloves garlic", "Parsley", "Pepper"], method: "Boil pasta. Sizzle garlic in butter. Toss." },
  // Spicy Grilled Chicken removed
  { name: "Classic Dal Chawal",      price: 0.90,  time: "35 min", kcal: 520, difficulty: "Easy",   tags: ["Veg", "Easy", "High-Protein", "Gluten Free"], image: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400", ingredients: ["1 cup rice", "1 cup masoor dal", "Onion", "Tomato", "Tempering spices"], method: "Boil dal soft. Cook rice. Tadka, serve hot." },
  { name: "Overnight Oats",          price: 0.70,  time: "5 min",  kcal: 310, difficulty: "Easy",   tags: ["Veg", "Easy"],                image: "https://images.unsplash.com/photo-1571748982800-fa51082c2224?w=400", ingredients: ["1/2 cup oats", "Milk", "Banana", "Honey", "Cinnamon"], method: "Mix in jar. Sleep. Eat." },
  { name: "Egg Fried Rice",          price: 1.30, time: "18 min", kcal: 420, difficulty: "Easy",   tags: ["Easy", "High-Protein", "Gluten Free"], image: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400", ingredients: ["Cold rice", "2 eggs", "Soy sauce", "Spring onion", "Garlic"], method: "Scramble eggs, toss with rice and sauce." },
  { name: "Paneer Bhurji",           price: 2.00, time: "20 min", kcal: 390, difficulty: "Easy",   tags: ["Veg", "Easy", "High-Protein", "Gluten Free"], image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=400", ingredients: ["200g paneer", "Onion", "Tomato", "Green chilli", "Coriander"], method: "Sauté onion-tomato, crumble paneer, finish with herbs." },
];

/* Improvement #7: categories now include sticker images */
const CATEGORIES = [
  { sticker: "/images/sticker-piggy.png",   title: "Under £3",          count: "48 recipes",  href: "/recipes?filter=budget" },
  { sticker: "/images/sticker-veg.png",     title: "Vegetarian",        count: "124 recipes", href: "/recipes?filter=vegetarian" },
  { sticker: "/images/sticker-chicken.png", title: "High Protein",      count: "67 recipes",  href: "/recipes?filter=protein" },
  { sticker: "/images/sticker-thumb.png",   title: "Beginner Friendly", count: "89 recipes",  href: "/recipes?filter=easy" },
];

const TESTIMONIALS = [
  { quote: "I used to spend way too much at the end of the week without realising. UniMeal showed me exactly where my money was going — Dal Chawal every night used to be a guess. Now it's a plan.", who: "Haris, 2nd Year, Lahore" },
  { quote: "The shopping list feature is honestly the most useful thing I've found as a student. I go in, buy exactly what's on the list, and I'm done. No impulse buys, no panic at the till.",     who: "Zara, 1st Year, Karachi" },
  { quote: "I never thought I'd be the kind of person who plans meals. But when you're watching every rupee, the planner actually makes it feel manageable. And the recipes are dead easy.",         who: "Omar, 3rd Year, Islamabad" },
];

/* ---------------- Sub-components ---------------- */

/* Improvement #4 + #6: real food image + price tag in top-left, tap-to-flip at very bottom */
function FlipCard({ r, index, formatPrice }) {
  const [flipped, setFlipped] = useState(false);
  const tilt = index % 2 === 0 ? -1.2 : 1.4;
  return (
    <motion.div
      className="um-flip-wrap reveal"
      initial={{ opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.55, delay: (index % 4) * 0.07 }}
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      <div
        className={`um-flip ${flipped ? "is-flipped" : ""}`}
        onClick={() => setFlipped((f) => !f)}
      >
        <div className="um-flip-face um-flip-front">
          <div className="um-flip-image">
            <img src={r.image} alt={r.name} loading="lazy" />
            <div className="um-flip-cost">{formatPrice(r.price)}</div>
          </div>
          <div className="um-flip-tags">
            {r.tags.map((t) => (
              <span key={t} className="um-stamp-tag">{t}</span>
            ))}
          </div>
          <div className="um-flip-body">
            <p className="um-flip-no">recipe №{String(index + 1).padStart(2, "0")}</p>
            <h3 className="um-flip-title">{r.name}</h3>
            <div className="um-flip-meta">
              <span>⏱ {r.time}</span>
              <span>· {r.kcal} kcal ·</span>
              <span>{r.difficulty}</span>
            </div>
          </div>
          <div className="um-flip-foot um-flip-foot-bottom">tap to flip →</div>
        </div>
        <div className="um-flip-face um-flip-back">
          <p className="um-script-sm">from the pantry</p>
          <h4 className="um-flip-title-sm">{r.name}</h4>
          <ul className="um-ingredient-list">
            {r.ingredients.map((i) => (
              <li key={i}><span>✦</span>{i}</li>
            ))}
          </ul>
          <p className="um-method"><strong>Method.</strong> {r.method}</p>
          <div className="um-flip-back-actions" onClick={e => e.stopPropagation()}>
            <Link
              to={`/recipes?q=${encodeURIComponent(r.name)}`}
              className="um-btn um-btn-primary um-btn-sm"
              style={{ flex: 1, justifyContent: "center" }}
            >
              View Recipe →
            </Link>
          </div>
          <div className="um-flip-foot">{r.kcal} kcal · {r.difficulty} · tap to flip back</div>
        </div>
      </div>
    </motion.div>
  );
}

/* ---------------- Main page ---------------- */

function Home() {
  const [featured, setFeatured] = useState([]);
  const [search, setSearch] = useState("");
  const [showSuggest, setShowSuggest] = useState(false); /* Improvement #2 */
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const { user, token, formatPrice } = useAuth();
  const showScrollTop = useScrollTop();
  const navigate = useNavigate();
  const searchWrapRef = useRef(null);

  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const yBg = useTransform(scrollYProgress, [0, 1], ["0%", "20%"]);
  const yText = useTransform(scrollYProgress, [0, 1], ["0%", "-12%"]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0]);

  /* Preserve existing API call */
  useEffect(() => {
    fetchFeatured();
  }, []);

  const fetchFeatured = async () => {
    try {
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/recipes`);
      const all = res.data || [];
      const cuisines = [];
      const picks = [];
      for (const r of all) {
        if (!cuisines.includes(r.cuisine) && picks.length < 4) {
          picks.push(r);
          cuisines.push(r.cuisine);
        }
      }
      if (picks.length < 4) {
        for (const r of all) {
          if (!picks.find((p) => p.id === r.id) && picks.length < 4) picks.push(r);
        }
      }
      setFeatured(picks);
    } catch (err) {
      console.error(err);
    }
  };

  const onSearchSubmit = (e) => {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/recipes?q=${encodeURIComponent(q)}` : "/recipes");
  };

  const onTagClick = (t) => navigate(`/recipes?q=${encodeURIComponent(t)}`);

  const onSubscribe = (e) => {
    e.preventDefault();
    setSubscribed(true);
    setEmail("");
    setTimeout(() => setSubscribed(false), 6000);
  };

  /* Improvement #2: filtered suggestions */
  const filteredSuggestions = (() => {
    const q = search.trim().toLowerCase();
    if (!q) return POPULAR_RECIPES;
    return POPULAR_RECIPES.filter((r) => r.name.toLowerCase().includes(q));
  })();

  /* Close suggestions on outside click */
  useEffect(() => {
    const onDoc = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setShowSuggest(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  /* Scroll-reveal observer */
  useEffect(() => {
    const els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -60px 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="um-page">
      {/* ================= HERO with background video ================= */}
      <section ref={heroRef} className="um-hero">
        <motion.div className="um-hero-video-wrap" style={{ y: yBg }}>
          <video
            className="hero-video-bg"
            src="/videos/hero.mp4"
            autoPlay
            muted
            loop
            playsInline
          />
          <div className="um-hero-overlay" />
          <div className="um-hero-vignette" />
        </motion.div>

        <motion.div className="um-hero-inner" style={{ opacity: heroOpacity, y: yText }}>
          <div className="um-eyebrow">
            <span className="um-eyebrow-rule" />
            Volume I · Est. 2025
            <span className="um-eyebrow-rule" />
          </div>

          <h1 className="um-hero-title">
            Your <em>Kitchen</em>,<br />
            Your <em>Budget</em>,<br />
            Your <span className="um-underline-sketch">Way</span>.
          </h1>
          <p className="um-hero-script">a digital budget-friendly recipe book.</p>
          {/* Improvement #8: extra spacing under sub */}
          <p className="um-hero-sub um-hero-sub-spaced">
            Hand-picked student suppers, weekly planners, and shopping lists that
            keep you fed without finishing your wallet.
          </p>

          {/* Improvement #2: search with live suggestions */}
          <div className="um-search-wrap" ref={searchWrapRef}>
            <form className="um-search" onSubmit={onSearchSubmit}>
              <span className="um-search-icon" aria-hidden>🔍</span>
              <input
                className="um-search-input"
                type="text"
                placeholder="Search recipes..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setShowSuggest(true); }}
                onFocus={() => setShowSuggest(true)}
              />
              <button type="submit" className="um-search-btn">Search</button>
            </form>
            {showSuggest && (
              <div className="um-suggest" role="listbox">
                <div className="um-suggest-count">
                  {search.trim()
                    ? `Found ${filteredSuggestions.length} recipe${filteredSuggestions.length === 1 ? "" : "s"}`
                    : `Showing ${POPULAR_RECIPES.length} recipes`}
                </div>
                <div className="um-suggest-list">
                  {filteredSuggestions.length === 0 && (
                    <div className="um-suggest-empty">No recipes match.</div>
                  )}
                  {filteredSuggestions.map((r) => (
                    <button
                      key={r.name}
                      type="button"
                      className="um-suggest-item"
                      onMouseDown={(e) => { e.preventDefault(); setSearch(r.name); setShowSuggest(false); }}
                    >
                      <span className="um-suggest-name">{r.name}</span>
                      <span className="um-suggest-price">{formatPrice(r.price)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="um-pop-row">
            <span className="um-pop-label">Popular:</span>
            {POPULAR_TAGS.map((t) => (
              <button key={t} className="um-pill" onClick={() => onTagClick(t)} type="button">
                {t}
              </button>
            ))}
          </div>

          <div className="um-cta-row">
            <Link to="/recipes" className="um-btn um-btn-primary">Get Started →</Link>
            <a href="#how" className="um-btn um-btn-outline">How it Works</a>
            <Link to="/custom-meal-plan" className="um-btn um-btn-outline um-btn-wide">
              Get Custom Meal Plan
            </Link>
          </div>

          <div className="um-stats-row">
            <div className="um-stat"><span className="um-stat-num">25+</span><span className="um-stat-lbl">recipes</span></div>
            <div className="um-stat"><span className="um-stat-num">{formatPrice(3)}</span><span className="um-stat-lbl">max per serving</span></div>
            <div className="um-stat"><span className="um-stat-num">5</span><span className="um-stat-lbl">cuisines</span></div>
          </div>
        </motion.div>

        <div className="um-scroll-cue">
          <span>scroll</span>
          <span className="um-scroll-line" />
        </div>
      </section>

      {/* ================= MARQUEE STRIP ================= */}
      <div className="um-marquee">
        <div className="um-marquee-track">
          {[...MARQUEE_PRICES, ...MARQUEE_PRICES].map((m, i) => (
            <span key={i} className="um-marquee-item">★ {m.label} — {formatPrice(m.gbp)}<span className="um-marquee-sep">✦</span></span>
          ))}
        </div>
      </div>

      {/* ================= FRESH PICKS / RECIPE GRID ================= */}
      <section id="recipes" className="um-section um-bg-paper" style={{ paddingBottom: "3rem" }}>
        <div className="um-container">
          <div className="um-section-head reveal">
            <p className="um-script">chapter one</p>
            <h2 className="um-h2">Popular <em>suppers</em>.</h2>
            <p className="um-section-sub">
              Tap any card to flip it open and read the pantry list. Every dish
              costs less than a coffee and keeps you full.
            </p>
          </div>

          <div className="um-recipe-grid">
            {POPULAR_RECIPES.map((r, i) => (
              <FlipCard key={r.name} r={r} index={i} formatPrice={formatPrice} />
            ))}
          </div>

          {/* Live featured from API (preserved) */}
          {featured.length > 0 && (
            <div className="um-featured-strip">
              <p className="um-script">also fresh from the kitchen</p>
              <div className="um-featured-row">
                {featured.map((recipe) => (
                  <button
                    key={recipe.id}
                    className="um-featured-pill"
                    onClick={() => navigate(`/recipes/${recipe.id}`)}
                  >
                    <span className="um-featured-emoji">🍽️</span>
                    <span className="um-featured-name">{recipe.title}</span>
                    <span className="um-featured-cost">{formatPrice(recipe.cost_per_serving)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="um-center" style={{ marginTop: "2rem", marginBottom: "0" }}>
            <Link to="/recipes" className="um-btn um-btn-primary um-btn-lg">View All Recipes →</Link>
          </div>
        </div>
      </section>

      {/* ================= OUR METHOD ================= */}
      <section id="how" className="um-section um-bg-ink">
        <div className="um-container um-method-grid">
          <div className="um-method-left reveal">
            <p className="um-eyebrow-dark">OUR METHOD</p>
            <h2 className="um-h2 um-h2-light">
              Three notebooks,<br />one full belly.
            </h2>
            <p className="um-method-italic">
              A rhythm passed down across kitchens — and the only system you need
              to eat well on a small budget.
            </p>
          </div>

          <div className="um-method-stack">
            {[
              { n: "01", icon: "🔍", title: "Find Recipes",        body: "Search by ingredient, cuisine, or set your max budget with our price slider." },
              { n: "02", icon: "📅", title: "Plan Your Week",      body: "Drag recipes into your weekly planner and watch your total cost update in real time." },
              { n: "03", icon: "📝", title: "Get Your Shopping List", body: "Generate a consolidated shopping list with automatic cost totals — ready before you leave your room." },
            ].map((m, i) => (
              <div
                key={m.n}
                className="um-method-card reveal"
                style={{ transform: `rotate(${i % 2 === 0 ? -1 : 1.2}deg)`, transitionDelay: `${i * 80}ms` }}
                onClick={() => {
                  if (i === 0) navigate("/recipes");
                  else if (i === 1) navigate(token ? "/meal-planner" : "/login");
                  else navigate(token ? "/shopping-list" : "/login");
                }}
              >
                <span className="um-method-num">{m.n}</span>
                <span className="um-method-icon">{m.icon}</span>
                <h3>{m.title}</h3>
                <p>{m.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= HUMBLE PANTRY ================= */}
      <section className="um-section um-bg-paper um-humble-pantry" style={{ paddingBottom: "3rem" }}>
        <div className="um-container">
          <div className="um-section-head reveal">
            <p className="um-eyebrow-rule-text">THE HUMBLE PANTRY</p>
            <h2 className="um-h2">Built from pennies, <em>tastes like a feast</em>.</h2>
            {/* Improvement #7: bigger, more visible browse-by-category heading */}
            <p className="um-browse-heading">browse by category</p>
          </div>

          <div className="um-cat-grid">
            {CATEGORIES.map((c, i) => (
              <Link
                to={c.href}
                key={c.title}
                className="um-cat-tile reveal"
                style={{ transitionDelay: `${i * 80}ms` }}
              >
                <img src={c.sticker} alt="" className="um-cat-sticker" />
                <span className="um-cat-title">{c.title}</span>
                <span className="um-cat-count">{c.count}</span>
                <span className="um-cat-arrow">→</span>
              </Link>
            ))}
          </div>

          <div className="um-center" style={{ marginTop: "3.5rem" }}>
            <Link to="/recipes" className="um-btn um-btn-primary um-btn-lg">View All Recipes →</Link>
          </div>
        </div>
      </section>

      {/* ================= TESTIMONIALS ================= */}
      <section className="um-section um-bg-warm-white">
        <div className="um-container">
          <div className="um-section-head reveal">
            <p className="um-eyebrow-rule-text">READERS' LETTERS</p>
            <h2 className="um-h2">From the <em>kitchen table</em>.</h2>
          </div>
          <div className="um-letters-grid">
            {TESTIMONIALS.map((t, i) => (
              <figure
                key={t.who}
                className="um-letter reveal"
                style={{ transform: `rotate(${i === 1 ? 0.8 : i === 0 ? -1.4 : 1.1}deg)`, transitionDelay: `${i * 100}ms` }}
              >
                <span className="um-letter-tear" aria-hidden />
                <blockquote>“{t.quote}”</blockquote>
                <figcaption>— {t.who}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ================= NEWSLETTER (Improvement #9: brown bg) ================= */}
      <section className="um-section um-bg-ink um-news-section">
        <div className="um-container um-news-wrap reveal">
          <p className="um-script um-script-light">a weekly letter</p>
          <h2 className="um-h2 um-h2-light">One recipe. <em>Every Sunday</em>.</h2>
          <p className="um-section-sub um-section-sub-light">
            A new budget recipe, the shopping list, and a story from the kitchen —
            delivered before you write your weekly meal plan.
          </p>
          {subscribed && (
            <div className="um-subscribe-banner">
              Thank you for subscribing! Your first recipe arrives this Sunday.
            </div>
          )}
          {!subscribed && (
          <form className="um-news-form um-news-form-dark" onSubmit={onSubscribe}>
            <input
              type="email"
              required
              placeholder="you@university.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="um-news-input"
            />
            <button type="submit" className="um-btn um-news-subscribe-btn">Subscribe</button>
          </form>
          )}
        </div>
      </section>

      {/* ================= CTA BANNER (Improvement #10: vibrant finale) ================= */}
      <section className="um-section um-bg-warm-white um-cta-banner um-cta-finale">
        <div className="um-container um-center reveal">
          <div className="um-finale-glow-wrap">
            <span className="um-finale-glow" aria-hidden />
            <h2 className="um-h2 um-finale-h2">Start saving on your meals <em>today</em>.</h2>
          </div>
          
          <div className="um-cta-row um-center-row">
            {!user ? (
              <>
                <Link to="/register" className="um-btn um-btn-primary um-btn-lg um-finale-signup">Sign Up Free</Link>
                <Link to="/login" className="um-btn um-btn-outline um-btn-lg um-finale-login">Log In</Link>
              </>
            ) : (
              <Link to="/recipes" className="um-btn um-btn-primary um-btn-lg um-finale-signup">Browse Recipes</Link>
            )}
          </div>
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="um-footer">
        <div className="um-container um-footer-grid">
          <div>
            <div className="um-brand um-brand-light">
              <span className="um-brand-serif">Uni</span>
              <span className="um-brand-script">Meal</span>
            </div>
            <p className="um-footer-tag">
              Budget-friendly recipes and meal planning for students.<br />
              Eat well, spend less.
            </p>
          </div>
          <div>
            <h4>Explore</h4>
            <ul>
              <li><Link to="/recipes">Browse Recipes</Link></li>
              <li><Link to="/meal-planner">Weekly Meal Planner</Link></li>
              <li><Link to="/shopping-list">Shopping List</Link></li>
              <li><Link to="/add-recipe">Add Recipes</Link></li>
            </ul>
          </div>
          <div>
            <h4>Support</h4>
            <ul>
              <li><a href="#faq" onClick={e => { e.preventDefault(); import("../components/HelpButton").then(m => m.openHelpDesk()); }}>FAQs</a></li>
              <li className="um-footer-contact-item">
                <span className="um-footer-contact-label">Contact Us</span>
                <span className="um-footer-contact-info">support@unimeal.app</span>
                <span className="um-footer-contact-info">+92-3000-864625</span>
              </li>
              <li><a href="#help" onClick={e => { e.preventDefault(); import("../components/HelpButton").then(m => m.openHelpDesk()); }}>Help Center</a></li>
            </ul>
          </div>
          <div>
            <h4>Company</h4>
            <ul>
              <li><a href="#about">About</a></li>
              <li><a href="https://instagram.com" target="_blank" rel="noreferrer">Instagram</a></li>
              <li><a href="https://twitter.com" target="_blank" rel="noreferrer">Twitter</a></li>
            </ul>
          </div>
        </div>
        <div className="um-container um-footer-bottom">
          <span>© 2025 UniMeal. All rights reserved. Made for students everywhere.</span>
          <span className="um-script-sm">made with garlic, butter & care.</span>
        </div>
      </footer>

      {/* ── Back to top ── */}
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
    </div>
  );
}

export default Home;
