import React, { useState, useEffect } from "react";
import ReactDOM from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import Footer from "../components/Footer";

const FOOD_IMAGES = [
  "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=300&h=220&fit=crop",
  "https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=300&h=220&fit=crop",
  "https://images.unsplash.com/photo-1574653853027-5382a3d23a15?w=300&h=220&fit=crop",
  "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=300&h=220&fit=crop",
  "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=300&h=220&fit=crop",
  "https://images.unsplash.com/photo-1571748982800-fa51082c2224?w=300&h=220&fit=crop",
];

function RecipeSlider({ reverse }) {
  const doubled = [...FOOD_IMAGES, ...FOOD_IMAGES];
  return (
    <div className={`um-auth-marquee-track ${reverse ? "um-auth-marquee-track-reverse" : ""}`}>
      {doubled.map((src, i) => (
        <div key={i} className="um-auth-food-card">
          <img src={src} alt="" loading="lazy" />
        </div>
      ))}
    </div>
  );
}

function Login() {
  // ?mode=signup opens the sign-up tab; ?next=/path returns there after
  // logging in (e.g. a Group Kitchen invite). Only same-site paths are allowed.
  const params = new URLSearchParams(window.location.search);
  const nextParam = params.get("next") || "";
  const afterAuth = /^\/(?![/\\])/.test(nextParam) ? nextParam : "/recipes";
  const [mode, setMode] = useState(params.get("mode") === "signup" ? "signup" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isVegetarian, setIsVegetarian] = useState(false);
  const [isVegan, setIsVegan] = useState(false);
  const [isGlutenFree, setIsGlutenFree] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState("email"); // "email" | "sent" | "verify"
  const [forgotEmail, setForgotEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [forgotError, setForgotError] = useState("");
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  // Lock scroll when forgot password modal is open
  useEffect(() => {
    if (showForgotModal) {
      document.documentElement.style.overflow = "hidden";
    } else {
      document.documentElement.style.overflow = "";
    }
    return () => { document.documentElement.style.overflow = ""; };
  }, [showForgotModal]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/auth/login`, { email, password });
      login(res.data.user, res.data.token);
      addToast(`Welcome back, ${res.data.user.display_name || "Chef"}!`, "success");
      navigate(afterAuth);
    } catch (err) {
      setError(err.response?.data?.error || "Login failed. Please try again.");
    }
    setLoading(false);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setLoading(true);
    try {
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/auth/register`, {
        email, password,
        display_name: displayName,
        is_vegetarian: isVegetarian,
        is_vegan: isVegan,
        is_gluten_free: isGlutenFree,
      });
      login(res.data.user, res.data.token);
      addToast("Welcome to UniMeal! Your kitchen awaits.", "success");
      navigate(afterAuth);
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed. Please try again.");
    }
    setLoading(false);
  };

  return (
    <div className="um-auth-page" style={{ position: "relative" }}>
      {/* Blurred food mosaic background */}
      <div className="um-auth-bg">
        <div className="um-auth-bg-inner">
          <div className="um-auth-marquee-row"><RecipeSlider /></div>
          <div className="um-auth-marquee-row"><RecipeSlider reverse /></div>
          <div className="um-auth-marquee-row"><RecipeSlider /></div>
        </div>
      </div>
      <div className="um-auth-overlay" />

      {/* Card */}
      <div className="um-auth-card-wrap">
        <Link to="/" className="um-auth-back">← Back to home</Link>

        <div className="um-auth-card">
          {/* Logo */}
          <div className="um-auth-logo-wrap">
            <div className="um-auth-chef-hat">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="28" height="28">
                <path d="M6 13.87A4 4 0 017.41 6a5.11 5.11 0 0111 0 4 4 0 011.44 7.84V17H6v-3.13z"/>
                <line x1="6" y1="17" x2="18" y2="17"/>
              </svg>
            </div>
            <h1 className="um-auth-brand">
              <span className="um-brand-serif">Uni</span>
              <span className="um-brand-script" style={{ color: "var(--um-terracotta)" }}>Meal</span>
            </h1>
          </div>

          {/* Tab toggle */}
          <div className="um-auth-tabs">
            <button
              className={`um-auth-tab ${mode === "login" ? "active" : ""}`}
              onClick={() => { setMode("login"); setError(""); }}
            >
              Log In
            </button>
            <button
              className={`um-auth-tab ${mode === "signup" ? "active" : ""}`}
              onClick={() => { setMode("signup"); setError(""); }}
            >
              Sign Up
            </button>
          </div>

          <p className="um-auth-tagline">
            {mode === "login" ? "Welcome back, chef!" : "Join the recipe book"}
          </p>

          {error && <div className="um-auth-error">{error}</div>}

          {mode === "login" ? (
            <form onSubmit={handleLogin} className="um-auth-form-inner">
              <div className="um-form-field">
                <label className="um-form-label">Email address</label>
                <div className="um-form-input-wrap">
                  <span className="um-form-input-icon">@</span>
                  <input
                    type="email"
                    className="um-form-input"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@university.ac.uk"
                    required
                  />
                </div>
              </div>
              <div className="um-form-field">
                <label className="um-form-label">Password</label>
                <div className="um-form-input-wrap">
                  <span className="um-form-input-icon">🔒</span>
                  <input
                    type={showPassword ? "text" : "password"}
                    className="um-form-input"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    className="um-form-eye-btn"
                    onClick={() => setShowPassword(s => !s)}
                    tabIndex={-1}
                  >
                    {showPassword ? "🙈" : "👁"}
                  </button>
                </div>
              </div>
              <div style={{ textAlign: "right", marginTop: "-0.5rem", marginBottom: "0.25rem" }}>
                <button
                  type="button"
                  onClick={() => { setShowForgotModal(true); setForgotStep("email"); setForgotEmail(""); setVerificationCode(""); setForgotError(""); }}
                  style={{ background: "none", border: "none", color: "var(--um-terracotta)", fontSize: "0.82rem", cursor: "pointer", padding: 0, fontFamily: "var(--um-sans)", textDecoration: "underline", letterSpacing: "0.01em" }}
                >
                  Forgot password?
                </button>
              </div>
              <button type="submit" className="um-btn um-btn-primary um-auth-submit-btn" disabled={loading}>
                {loading ? "Opening the door..." : "Login Now"}
              </button>
              <button type="button" className="um-auth-google-btn">
                <svg width="18" height="18" viewBox="0 0 48 48" style={{ marginRight: 8 }}>
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                </svg>
                Login with Google
              </button>
              <p className="um-auth-switch">
                Don't have an account? <button type="button" className="um-auth-switch-link" onClick={() => setMode("signup")}>Sign Up</button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="um-auth-form-inner">
              <div className="um-form-field">
                <label className="um-form-label">Your name</label>
                <div className="um-form-input-wrap">
                  <span className="um-form-input-icon">✏</span>
                  <input
                    type="text"
                    className="um-form-input"
                    value={displayName}
                    onChange={e => setDisplayName(e.target.value)}
                    placeholder="e.g. Hassan"
                    required
                  />
                </div>
              </div>
              <div className="um-form-field">
                <label className="um-form-label">Email address</label>
                <div className="um-form-input-wrap">
                  <span className="um-form-input-icon">@</span>
                  <input
                    type="email"
                    className="um-form-input"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@university.ac.uk"
                    required
                  />
                </div>
              </div>
              <div className="um-form-field">
                <label className="um-form-label">Password</label>
                <div className="um-form-input-wrap">
                  <span className="um-form-input-icon">🔒</span>
                  <input
                    type={showPassword ? "text" : "password"}
                    className="um-form-input"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    required
                  />
                  <button
                    type="button"
                    className="um-form-eye-btn"
                    onClick={() => setShowPassword(s => !s)}
                    tabIndex={-1}
                  >
                    {showPassword ? "🙈" : "👁"}
                  </button>
                </div>
              </div>
              <div className="um-form-field">
                <label className="um-form-label">Dietary preferences</label>
                <div className="um-diet-pills">
                  <label className={`um-diet-pill ${isVegetarian ? "active" : ""}`}>
                    <input type="checkbox" checked={isVegetarian} onChange={e => setIsVegetarian(e.target.checked)} />
                    Vegetarian
                  </label>
                  <label className={`um-diet-pill ${isVegan ? "active" : ""}`}>
                    <input type="checkbox" checked={isVegan} onChange={e => { setIsVegan(e.target.checked); if (e.target.checked) setIsVegetarian(true); }} />
                    Vegan
                  </label>
                  <label className={`um-diet-pill ${isGlutenFree ? "active" : ""}`}>
                    <input type="checkbox" checked={isGlutenFree} onChange={e => setIsGlutenFree(e.target.checked)} />
                    Gluten Free
                  </label>
                </div>
              </div>
              <button type="submit" className="um-btn um-btn-primary um-auth-submit-btn" disabled={loading}>
                {loading ? "Setting up your kitchen..." : "Create Account"}
              </button>
              <p className="um-auth-switch">
                Already have an account? <button type="button" className="um-auth-switch-link" onClick={() => setMode("login")}>Sign In</button>
              </p>
            </form>
          )}
        </div>
      </div>

      <Footer />

      {/* ── Forgot Password Modal ── */}
      {showForgotModal && ReactDOM.createPortal(
        <>
          <div
            onClick={() => setShowForgotModal(false)}
            style={{
              position: "fixed",
              top: 0, left: 0, right: 0, bottom: 0,
              background: "rgba(42,30,18,0.6)",
              zIndex: 9999,
            }}
          />
          <div
            onClick={e => e.stopPropagation()}
            style={{
              position: "fixed",
              top: "50vh",
              left: "50vw",
              transform: "translate(-50%, -50%)",
              background: "var(--um-cream)", borderRadius: "12px", padding: "2.25rem 2rem",
              width: "min(400px, calc(100vw - 2rem))",
              boxShadow: "0 20px 60px rgba(42,30,18,0.35)",
              backgroundImage: "radial-gradient(rgba(42,30,18,0.025) 1px, transparent 1px)",
              backgroundSize: "18px 18px",
              maxHeight: "90vh",
              overflowY: "auto",
              zIndex: 10000,
            }}
          >
            {/* Header */}
            <div style={{ marginBottom: "1.5rem" }}>
              <p style={{ fontFamily: "var(--um-script)", fontSize: "1.6rem", color: "var(--um-terracotta)", lineHeight: 1, margin: "0 0 0.25rem" }}>
                {forgotStep === "verify" ? "almost there" : "happens to everyone"}
              </p>
              <h2 style={{ fontFamily: "var(--um-serif)", fontSize: "1.7rem", color: "var(--um-ink)", margin: 0 }}>
                {forgotStep === "verify" ? "Enter your code" : "Reset password"}
              </h2>
            </div>

            {forgotError && (
              <div style={{ background: "rgba(185,90,58,0.1)", border: "1.5px solid var(--um-terracotta)", borderRadius: "6px", padding: "0.6rem 0.9rem", marginBottom: "1rem", color: "var(--um-terracotta)", fontSize: "0.85rem", fontFamily: "var(--um-sans)" }}>
                {forgotError}
              </div>
            )}

            {forgotStep === "email" && (
              <>
                <p style={{ fontSize: "0.9rem", color: "var(--um-ink-mute)", marginBottom: "1.25rem", lineHeight: 1.5, fontFamily: "var(--um-sans)" }}>
                  Enter your email address and we'll send you a verification code.
                </p>
                <div className="um-form-field">
                  <label className="um-form-label">Email address</label>
                  <div className="um-form-input-wrap">
                    <span className="um-form-input-icon">@</span>
                    <input
                      type="email"
                      className="um-form-input"
                      value={forgotEmail}
                      onChange={e => setForgotEmail(e.target.value)}
                      placeholder="you@university.ac.uk"
                    />
                  </div>
                </div>
                <div style={{ display: "flex", gap: "0.75rem", marginTop: "1.5rem" }}>
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    style={{ flex: 1, padding: "0.75rem", borderRadius: "999px", border: "2px solid rgba(42,30,18,0.2)", background: "transparent", fontFamily: "var(--um-sans)", fontSize: "0.88rem", fontWeight: 600, cursor: "pointer", color: "var(--um-ink)", transition: "border-color 0.2s" }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!forgotEmail.trim() || !forgotEmail.includes("@")) {
                        setForgotError("Please enter a valid email address.");
                        return;
                      }
                      setForgotError("");
                      setForgotStep("sent");
                    }}
                    style={{ flex: 1, padding: "0.75rem", borderRadius: "999px", border: "none", background: "var(--um-terracotta)", color: "var(--um-cream)", fontFamily: "var(--um-sans)", fontSize: "0.88rem", fontWeight: 600, cursor: "pointer", transition: "background 0.2s" }}
                  >
                    Send code
                  </button>
                </div>
              </>
            )}

            {forgotStep === "sent" && (
              <>
                <div style={{ textAlign: "center", padding: "1rem 0 1.25rem" }}>
                  <div style={{ fontSize: "3rem", marginBottom: "0.75rem" }}>📬</div>
                  <h3 style={{ fontFamily: "var(--um-serif)", fontSize: "1.3rem", color: "var(--um-ink)", margin: "0 0 0.5rem" }}>Verification code sent!</h3>
                  <p style={{ fontSize: "0.88rem", color: "var(--um-ink-mute)", lineHeight: 1.55, fontFamily: "var(--um-sans)", margin: 0 }}>
                    We've sent a 6-digit code to <strong style={{ color: "var(--um-ink)" }}>{forgotEmail}</strong>. Check your inbox and enter the code below.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { setForgotStep("verify"); setForgotError(""); }}
                  style={{ width: "100%", marginTop: "0.5rem", padding: "0.8rem", borderRadius: "999px", border: "none", background: "var(--um-ink)", color: "var(--um-cream)", fontFamily: "var(--um-sans)", fontSize: "0.88rem", fontWeight: 600, cursor: "pointer" }}
                >
                  Enter verification code →
                </button>
                <p style={{ textAlign: "center", marginTop: "1rem", fontSize: "0.8rem", color: "var(--um-ink-mute)", fontFamily: "var(--um-sans)" }}>
                  Didn't get it?{" "}
                  <button type="button" onClick={() => setForgotStep("email")} style={{ background: "none", border: "none", color: "var(--um-terracotta)", cursor: "pointer", fontSize: "0.8rem", textDecoration: "underline", padding: 0 }}>
                    Re-enter email
                  </button>
                </p>
              </>
            )}

            {forgotStep === "verify" && (
              <>
                <p style={{ fontSize: "0.88rem", color: "var(--um-ink-mute)", marginBottom: "1.25rem", lineHeight: 1.5, fontFamily: "var(--um-sans)" }}>
                  Enter the 6-digit code sent to <strong style={{ color: "var(--um-ink)" }}>{forgotEmail}</strong>
                </p>
                <div className="um-form-field">
                  <label className="um-form-label">Verification code</label>
                  <div className="um-form-input-wrap">
                    <span className="um-form-input-icon">🔑</span>
                    <input
                      type="text"
                      className="um-form-input"
                      value={verificationCode}
                      onChange={e => setVerificationCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="123456"
                      maxLength={6}
                      style={{ letterSpacing: "0.3em", fontWeight: 700, fontSize: "1.1rem" }}
                    />
                  </div>
                </div>
                <div style={{ display: "flex", gap: "0.75rem", marginTop: "1.5rem" }}>
                  <button
                    type="button"
                    onClick={() => setForgotStep("sent")}
                    style={{ flex: 1, padding: "0.75rem", borderRadius: "999px", border: "2px solid rgba(42,30,18,0.2)", background: "transparent", fontFamily: "var(--um-sans)", fontSize: "0.88rem", fontWeight: 600, cursor: "pointer", color: "var(--um-ink)" }}
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (verificationCode.length < 6) { setForgotError("Please enter the full 6-digit code."); return; }
                      setForgotError("");
                      addToast("Password reset link sent! Check your email.", "success");
                      setShowForgotModal(false);
                    }}
                    style={{ flex: 1, padding: "0.75rem", borderRadius: "999px", border: "none", background: "var(--um-terracotta)", color: "var(--um-cream)", fontFamily: "var(--um-sans)", fontSize: "0.88rem", fontWeight: 600, cursor: "pointer" }}
                  >
                    Verify code
                  </button>
                </div>
              </>
            )}

            {/* Close X */}
            <button
              type="button"
              onClick={() => setShowForgotModal(false)}
              style={{ position: "absolute", top: "1rem", right: "1rem", background: "none", border: "none", fontSize: "1.2rem", cursor: "pointer", color: "var(--um-ink-mute)", lineHeight: 1 }}
            >
              ✕
            </button>
          </div>
        </>
      , document.body)}
    </div>
  );
}

export default Login;
