import React, { useState, useEffect } from "react";
import ReactDOM from "react-dom";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const STEPS = [
  {
    emoji: "🍽",
    title: "Browse Recipes",
    body: "Discover hundreds of student-friendly meals filtered by budget, diet, and cuisine.",
    cta: "Browse Recipes",
    path: "/recipes",
  },
  {
    emoji: "📅",
    title: "Plan Your Week",
    body: "Add meals to your Weekly Planner and track your estimated spend in real time.",
    cta: "Open Planner",
    path: "/meal-planner",
  },
  {
    emoji: "🛒",
    title: "Generate Your Shopping List",
    body: "One tap turns your whole week of meals into an organised shopping list.",
    cta: "Shopping List",
    path: "/shopping-list",
  },
];

function OnboardingTour({ onClose }) {
  const [step, setStep] = useState(0);
  const navigate = useNavigate();
  const current = STEPS[step];
  const isLast  = step === STEPS.length - 1;

  const handleCta = () => {
    onClose();
    navigate(current.path);
  };

  return ReactDOM.createPortal(
    <>
      {/* Backdrop */}
      <div style={{
        position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
        background: "rgba(42,30,18,0.65)",
        zIndex: 19998,
      }} />

      {/* Modal */}
      <div
        style={{
          position: "fixed",
          top: "50vh", left: "50vw",
          transform: "translate(-50%, -50%)",
          width: "min(480px, calc(100vw - 2rem))",
          background: "var(--um-cream, #F7EFD9)",
          borderRadius: "18px",
          boxShadow: "0 24px 72px rgba(42,30,18,0.38)",
          padding: "2.5rem 2rem 2rem",
          zIndex: 19999,
          textAlign: "center",
          backgroundImage: "radial-gradient(rgba(42,30,18,0.025) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      >
        {/* Step indicator */}
        <div style={{ display: "flex", justifyContent: "center", gap: "0.45rem", marginBottom: "1.5rem" }}>
          {STEPS.map((_, i) => (
            <div key={i} style={{
              width: i === step ? "24px" : "8px",
              height: "8px",
              borderRadius: "999px",
              background: i === step ? "var(--um-terracotta, #B95A3A)" : "rgba(42,30,18,0.2)",
              transition: "all 0.3s ease",
            }} />
          ))}
        </div>

        {/* Emoji */}
        <div style={{ fontSize: "3rem", marginBottom: "0.75rem", filter: "drop-shadow(0 4px 8px rgba(42,30,18,0.15))" }}>
          {current.emoji}
        </div>

        {/* Step number */}
        <p style={{ fontFamily: "var(--um-script)", fontSize: "1.2rem", color: "var(--um-terracotta)", marginBottom: "0.25rem" }}>
          Step {step + 1} of {STEPS.length}
        </p>

        {/* Title */}
        <h2 style={{ fontFamily: "var(--um-font-serif)", fontSize: "1.75rem", color: "var(--um-ink)", margin: "0 0 0.6rem", fontWeight: 700 }}>
          {current.title}
        </h2>

        {/* Body */}
        <p style={{ color: "rgba(42,30,18,0.72)", fontSize: "0.97rem", lineHeight: 1.65, marginBottom: "2rem", maxWidth: "340px", margin: "0 auto 2rem" }}>
          {current.body}
        </p>

        {/* CTA button — glowing */}
        <button
          onClick={handleCta}
          style={{
            display: "block", width: "100%",
            padding: "0.85rem 1.5rem",
            background: "var(--um-terracotta, #B95A3A)", color: "#fff",
            border: "none", borderRadius: "10px",
            fontFamily: "var(--um-sans)", fontWeight: 700, fontSize: "0.97rem",
            cursor: "pointer", marginBottom: "0.75rem",
            boxShadow: "0 0 0 0 rgba(185,90,58,0.5)",
            animation: "um-tour-glow 1.8s ease-in-out infinite",
          }}
        >
          {current.cta} →
        </button>

        {/* Next / skip row */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button
            onClick={onClose}
            style={{ background: "none", border: "none", color: "rgba(42,30,18,0.45)", fontSize: "0.85rem", cursor: "pointer", fontFamily: "var(--um-sans)" }}
          >
            Skip tour
          </button>
          {!isLast ? (
            <button
              onClick={() => setStep(s => s + 1)}
              style={{ background: "none", border: "none", color: "var(--um-terracotta)", fontSize: "0.85rem", fontWeight: 700, cursor: "pointer", fontFamily: "var(--um-sans)" }}
            >
              Next →
            </button>
          ) : (
            <button
              onClick={onClose}
              style={{ background: "none", border: "none", color: "var(--um-terracotta)", fontSize: "0.85rem", fontWeight: 700, cursor: "pointer", fontFamily: "var(--um-sans)" }}
            >
              Done ✓
            </button>
          )}
        </div>
      </div>
    </>,
    document.body
  );
}

export default OnboardingTour;
