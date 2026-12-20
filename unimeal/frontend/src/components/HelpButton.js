import React, { useState } from "react";

const FAQS = [
  { q: "How do I add a recipe to my meal plan?", a: "Go to the Planner page, click the '+' button in any day/meal slot, then search for a recipe and click it to add it." },
  { q: "How do I generate a shopping list?", a: "Once you have meals in your Planner, go to the Shopping page and click 'Generate Shopping List from Planner'. Your list will be built automatically." },
  { q: "Can I filter recipes by budget?", a: "Yes. On the Recipes page, use the budget slider to show only recipes within your price range. You can also type a budget manually." },
  { q: "How do I save a recipe?", a: "Open any recipe and click the 'Save' button. You must be logged in. Find saved recipes on your Profile page." },
  { q: "How do I add my own recipe?", a: "Click '+Add' in the navigation bar. Fill in the recipe details, ingredients, and instructions, then click 'Create Recipe'." },
  { q: "How do I change my weekly budget?", a: "Budget tracking is based on the total cost of meals you add to your planner. Aim to keep the weekly total within your target." },
  { q: "What does the custom meal plan do?", a: "It walks you through a short quiz about your budget, diet preferences, and cooking time, then builds a personalised week of meals." },
  { q: "Can I print my shopping list?", a: "Yes — on the Shopping List page, click 'Print List'. The list is formatted cleanly for printing." },
  { q: "How do I contact support?", a: "Email us at support@unimeal.app or call +92-3000-UNIMEAL. We respond within 24 hours." },
  { q: "How do I rate a recipe?", a: "Open any recipe, scroll to 'Leave your verdict' at the bottom, pick your star rating and write a review, then press Submit." },
];

// Global trigger — footer links call this
let _setOpen = null;
export function openHelpDesk() {
  if (_setOpen) _setOpen(true);
}

function HelpButton() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(null);

  // Register global trigger
  React.useEffect(() => {
    _setOpen = setOpen;
    return () => { _setOpen = null; };
  }, []);

  const filtered = FAQS.filter(f =>
    f.q.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="um-help-wrap">
      {open && (
        <div className="um-help-panel">
          <div className="um-help-header">
            <span className="um-help-title">Help Desk</span>
            <button className="um-help-close" onClick={() => setOpen(false)} aria-label="Close help">✕</button>
          </div>

          <input
            className="um-help-search"
            type="text"
            placeholder="Search for help..."
            value={query}
            onChange={e => { setQuery(e.target.value); setExpanded(null); }}
          />

          <div className="um-help-faq-list">
            {filtered.length === 0 && (
              <p className="um-help-empty">No results found.</p>
            )}
            {filtered.map((faq, i) => (
              <div key={i} className="um-help-faq-item">
                <button
                  className={`um-help-faq-q ${expanded === i ? "active" : ""}`}
                  onClick={() => setExpanded(expanded === i ? null : i)}
                >
                  <span>{faq.q}</span>
                  <span className="um-help-chevron">{expanded === i ? "▲" : "▼"}</span>
                </button>
                {expanded === i && (
                  <p className="um-help-faq-a">{faq.a}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        className="um-help-btn"
        onClick={() => setOpen(o => !o)}
        aria-label="Help"
      >
        ?
      </button>
    </div>
  );
}

export default HelpButton;
