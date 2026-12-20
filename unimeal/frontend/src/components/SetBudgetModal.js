import React, { useState, useEffect } from "react";
import ReactDOM from "react-dom";
import { useAuth } from "../context/AuthContext";

const PRESETS = [
  { label: "Under £15",  value: 14 },
  { label: "£15–£25",    value: 22 },
  { label: "£25–£40",    value: 32 },
  { label: "£40+",       value: 50 },
];
const MIN = 5;
const MAX = 100;

function SetBudgetModal({ open, onClose, currentBudget, onSave }) {
  const { formatPrice } = useAuth();
  const [localBudget, setLocalBudget] = useState(currentBudget || 25);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setLocalBudget(currentBudget || 25);
  }, [open, currentBudget]);

  if (!open) return null;

  const activePreset = PRESETS.find(p => p.value === localBudget) || null;

  const handleSave = async () => {
    setSaving(true);
    await onSave(localBudget);
    setSaving(false);
  };

  const handleInputChange = (e) => {
    const v = parseFloat(e.target.value);
    if (!isNaN(v) && v >= 1 && v <= 200) setLocalBudget(v);
  };

  const modal = (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(42,30,18,0.55)",
          zIndex: 9999,
        }}
      />
      {/* Modal box */}
      <div
        className="um-modal-box"
        onClick={e => e.stopPropagation()}
        style={{
          position: "fixed",
          top: "50vh", left: "50vw",
          transform: "translate(-50%, -50%)",
          width: "min(480px, calc(100vw - 2rem))",
          maxHeight: "90vh", overflowY: "auto",
          zIndex: 10000,
        }}
      >
        {/* Header */}
        <div className="um-modal-header">
          <h3 className="um-modal-title" style={{ fontFamily: "var(--um-font-serif)", fontSize: "1.4rem" }}>
            Set your weekly budget
          </h3>
          <button className="um-modal-close" onClick={onClose}>✕</button>
        </div>

        {/* Script label */}
        <p style={{ fontFamily: "var(--um-script)", fontSize: "1.35rem", color: "var(--um-terracotta)", margin: "0.5rem 0 1.25rem", lineHeight: 1 }}>
          how much do you want to spend per week?
        </p>

        {/* Big number display */}
        <div style={{ textAlign: "center", margin: "0 0 1.25rem" }}>
          <span style={{ fontFamily: "var(--um-font-serif)", fontSize: "3.5rem", fontWeight: 700, color: "var(--um-ink)", lineHeight: 1 }}>
            {formatPrice(localBudget, { decimals: 0 })}
          </span>
          <span style={{ fontSize: "1rem", color: "var(--um-ink-muted)", marginLeft: "0.5rem" }}>/week</span>
        </div>

        {/* Slider */}
        <input
          type="range"
          min={MIN} max={MAX} step={0.5}
          value={localBudget}
          onChange={e => setLocalBudget(parseFloat(e.target.value))}
          style={{ width: "100%", accentColor: "var(--um-terracotta)", marginBottom: "0.4rem" }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.2em", color: "var(--um-ink-muted)", marginBottom: "1.25rem" }}>
          <span>£{MIN}</span>
          <span>£50</span>
          <span>£{MAX}</span>
        </div>

        {/* Quick-pick pills */}
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1.25rem" }}>
          {PRESETS.map(p => {
            const active = activePreset?.value === p.value;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => setLocalBudget(p.value)}
                style={{
                  padding: "0.35rem 0.85rem", borderRadius: "999px", fontSize: "0.85rem",
                  border: `2px solid ${active ? "var(--um-terracotta)" : "rgba(42,30,18,0.25)"}`,
                  background: active ? "var(--um-terracotta)" : "var(--um-cream)",
                  color: active ? "var(--um-cream)" : "var(--um-ink)",
                  cursor: "pointer", fontFamily: "var(--um-sans)", transition: "all 0.15s",
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Manual input */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.5rem" }}>
          <label style={{ fontFamily: "var(--um-font-serif)", fontSize: "0.9rem", color: "var(--um-ink-muted)", whiteSpace: "nowrap" }}>
            or type a number:
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flex: 1 }}>
            <span style={{ fontFamily: "var(--um-font-serif)", color: "var(--um-ink)", fontSize: "1.1rem" }}>£</span>
            <input
              type="number" min={1} max={200} step={1}
              value={Math.round(localBudget)}
              onChange={handleInputChange}
              className="um-nb-input"
              style={{ width: "90px", textAlign: "center" }}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="um-modal-actions">
          <button className="um-btn um-btn-outline" onClick={onClose}>Cancel</button>
          <button
            className="um-btn um-btn-primary"
            onClick={handleSave}
            disabled={saving}
            style={{ background: "var(--um-terracotta)" }}
          >
            {saving ? "Saving…" : "Save Budget"}
          </button>
        </div>
      </div>
    </>
  );

  return ReactDOM.createPortal(modal, document.body);
}

export default SetBudgetModal;
