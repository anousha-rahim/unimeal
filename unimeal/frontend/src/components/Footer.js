import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { openHelpDesk } from "./HelpButton";
import { useAuth } from "../context/AuthContext";

function Footer() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showLoginAlert, setShowLoginAlert] = useState(false);

  const handleFaq = (e) => { e.preventDefault(); openHelpDesk(); };

  const requireLogin = (e, path) => {
    if (!user) {
      e.preventDefault();
      setShowLoginAlert(true);
      setTimeout(() => setShowLoginAlert(false), 3000);
    }
  };

  return (
    <footer className="um-footer">
      {/* Login required toast */}
      {showLoginAlert && (
        <div style={{
          position: "fixed", bottom: "5rem", left: "50%", transform: "translateX(-50%)",
          background: "var(--um-ink)", color: "var(--um-cream)", padding: "0.75rem 1.5rem",
          borderRadius: "999px", fontFamily: "var(--um-sans)", fontSize: "0.88rem",
          zIndex: 9999, boxShadow: "0 4px 20px rgba(0,0,0,0.3)", whiteSpace: "nowrap",
          animation: "um-fade-in 0.2s ease",
        }}>
          🔒 You must be logged in to use that feature
        </div>
      )}

      <div className="um-container um-footer-grid">
        <div className="um-footer-brand-col">
          <div className="um-brand um-brand-light">
            <span className="um-brand-serif">Uni</span>
            <span className="um-brand-script">Meal</span>
          </div>
          <p className="um-footer-tag">
            Budget-friendly recipes and meal planning for students.
            <br />Eat well, spend less.
          </p>
        </div>

        <div className="um-footer-link-col">
          <h4 className="um-footer-col-title">Explore</h4>
          <ul className="um-footer-links">
            <li><Link to="/recipes">Browse Recipes</Link></li>
            <li><Link to="/meal-planner" onClick={e => requireLogin(e, "/meal-planner")}>Weekly Meal Planner</Link></li>
            <li><Link to="/shopping-list" onClick={e => requireLogin(e, "/shopping-list")}>Shopping List</Link></li>
            <li><Link to="/add-recipe" onClick={e => requireLogin(e, "/add-recipe")}>Add Recipes</Link></li>
          </ul>
        </div>

        <div className="um-footer-link-col">
          <h4 className="um-footer-col-title">Support</h4>
          <ul className="um-footer-links">
            <li><a href="#faq" onClick={handleFaq}>FAQs</a></li>
            <li className="um-footer-contact-item">
              <span className="um-footer-contact-label">Contact Us</span>
              <span className="um-footer-contact-info">support@unimeal.app</span>
              <span className="um-footer-contact-info">+92-3000-864625</span>
            </li>
            <li><a href="#help" onClick={handleFaq}>Help Center</a></li>
          </ul>
        </div>

        <div className="um-footer-link-col">
          <h4 className="um-footer-col-title">Company</h4>
          <ul className="um-footer-links">
            <li><a href="#about" onClick={e => e.preventDefault()}>About</a></li>
            <li><Link to="/privacy">Privacy Policy</Link></li>
            <li><Link to="/terms">Terms of Use</Link></li>
            <li><a href="https://instagram.com" target="_blank" rel="noreferrer">Instagram</a></li>
            <li><a href="https://twitter.com" target="_blank" rel="noreferrer">Twitter</a></li>
          </ul>
        </div>
      </div>

      <div className="um-container um-footer-bottom">
        <span>© 2025 UniMeal. All rights reserved. Made for students everywhere.</span>
        <span className="um-script-sm">made with garlic, butter &amp; care.</span>
      </div>
    </footer>
  );
}

export default Footer;
