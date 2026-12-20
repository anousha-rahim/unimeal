import React, { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import Footer from "../components/Footer";

// OTH-2 / SEC-6: privacy policy and terms of use, at /privacy and /terms.
// Both live on one page; the route scrolls to the right section.

const UPDATED = "21 December 2026";

const h2 = { fontFamily: "var(--um-serif)", fontSize: "2rem", color: "var(--um-ink)", margin: "0 0 0.5rem", scrollMarginTop: "6rem" };
const h3 = { fontFamily: "var(--um-serif)", fontSize: "1.2rem", color: "var(--um-ink)", margin: "1.5rem 0 0.4rem" };
const p  = { color: "var(--um-ink-soft, var(--um-ink))", lineHeight: 1.7, margin: "0 0 0.75rem" };
const muted = { fontSize: "0.85rem", color: "var(--um-ink-mute)", margin: "0 0 1.5rem" };

function Legal() {
  const { pathname } = useLocation();
  const section = pathname === "/terms" ? "terms" : "privacy";

  useEffect(() => {
    document.getElementById(section)?.scrollIntoView({ block: "start" });
  }, [section]);

  return (
    <div className="um-inner-page">
      <div className="um-page-banner um-bg-ink">
        <div className="um-container um-page-banner-inner">
          <p className="um-script um-script-light">the small print</p>
          <h1 className="um-page-banner-title">Privacy &amp; Terms</h1>
          <p className="um-page-banner-sub">What we collect, why, and the rules for using UniMeal</p>
        </div>
      </div>

      <div className="um-section um-bg-paper">
        <div className="um-container" style={{ maxWidth: 760 }}>
          <p style={{ ...muted, display: "flex", gap: "1rem", flexWrap: "wrap" }}>
            <span>Last updated {UPDATED}</span>
            <Link to="/privacy">Privacy policy</Link>
            <Link to="/terms">Terms of use</Link>
          </p>

          <section id="privacy" style={{ marginBottom: "3rem" }}>
            <h2 style={h2}>Privacy policy</h2>

            <h3 style={h3}>What we collect</h3>
            <p style={p}>Only what the app needs to plan your meals:</p>
            <ul style={{ ...p, paddingLeft: "1.25rem" }}>
              <li>your display name and email address, to identify your account;</li>
              <li>your password, stored only as a bcrypt hash and never in plain text;</li>
              <li>your weekly food budget, if you set one;</li>
              <li>your dietary flags (vegetarian, vegan, gluten-free). We never ask about medical conditions.</li>
            </ul>
            <p style={p}>
              Your profile also has an optional short bio, which is empty unless you choose to write one.
              The meal plans, shopping lists, saved recipes, ratings and recipes you create are stored so the app can show them back to you.
            </p>

            <h3 style={h3}>What other people can see</h3>
            <p style={p}>
              Your plans, shopping lists, budget and profile are private: the server checks on every request that they are yours.
              Recipes you add and reviews you post are public, along with your display name.
              If you join a Group Kitchen, the members of that group see the shared plan, the shared list, the cost split and each other's display names.
            </p>

            <h3 style={h3}>What we don't do</h3>
            <p style={p}>
              We do not sell or share your data, show advertising, or use tracking cookies.
              Your login token is kept in your browser so you stay signed in for up to 7 days.
              Sharing a list on WhatsApp only opens WhatsApp with text you can read first; UniMeal reads nothing from WhatsApp.
            </p>

            <h3 style={h3}>Deleting your data</h3>
            <p style={p}>
              You can delete your account from your Profile at any time. This removes your account, plans, shopping lists,
              saved recipes and ratings. Recipes you created stay in the catalogue without your name on them.
            </p>
          </section>

          <section id="terms" style={{ marginBottom: "2rem" }}>
            <h2 style={h2}>Terms of use</h2>

            <h3 style={h3}>Using UniMeal</h3>
            <p style={p}>
              UniMeal is free for all users. Guests can browse and read recipes; you need an account to save, rate or add recipes,
              plan meals, set a budget or make a shopping list. Keep your password to yourself and use one account per person.
            </p>

            <h3 style={h3}>Prices and nutrition are estimates</h3>
            <p style={p}>
              Ingredient prices are collected by hand for the GIKI area and dated; real prices change, so every cost, total and
              saving in the app is an estimate. Nutrition figures are estimates too and are not medical or dietary advice.
            </p>

            <h3 style={h3}>Content you add</h3>
            <p style={p}>
              When you add a recipe, photo or review, you confirm you have the right to share it and that it is written in your own words.
              Don't post anything offensive, misleading or copied. You keep ownership of what you post, and you let UniMeal show it in the app.
            </p>

            <h3 style={h3}>Reporting content</h3>
            <p style={p}>
              If a recipe, photo, review or price looks wrong or breaks these rules, tell us using the contact details at the bottom of
              this page. We will check it and remove or correct it if needed.
            </p>

            <h3 style={h3}>Changes</h3>
            <p style={p}>
              We may update these terms and the privacy policy. The date at the top shows when they last changed.
            </p>
          </section>
        </div>
      </div>
      <Footer />
    </div>
  );
}

export default Legal;
