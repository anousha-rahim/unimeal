import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import Footer from "../components/Footer";
import LoadingScreen from "../components/LoadingScreen";
import SetBudgetModal from "../components/SetBudgetModal";

const DIETARY_SUGGESTIONS = [
  "Vegetarian", "Vegan", "Gluten-free", "Dairy-free",
  "Nut-free", "High-protein", "Halal", "Pescatarian", "Low-budget", "Kosher",
];

function Profile() {
  const { user, token, login, logout, formatPrice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const savedSectionRef = useRef(null);
  const { addToast } = useToast();
  const [savedRecipes, setSavedRecipes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Edit profile modal
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editDietary, setEditDietary] = useState([]);
  const [customDiet, setCustomDiet] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [avatarSrc, setAvatarSrc] = useState(null);
  const fileRef = useRef(null);
  const editFileRef = useRef(null);

  // Password change modal
  const [pwOpen, setPwOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Logout confirmation modal
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  // ACC-8: delete account confirmation
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDeleteError("");
    setDeleting(true);
    try {
      await axios.delete(`${process.env.REACT_APP_API_URL}/api/auth/account`, {
        headers: { Authorization: `Bearer ${token}` },
        data: { password: deletePassword },
      });
      setDeleteOpen(false);
      logout();
      addToast("Your account and personal data have been deleted.", "info");
      navigate("/");
    } catch (err) {
      setDeleteError(err.response?.data?.error || "Could not delete your account.");
    }
    setDeleting(false);
  };
  // Budget modal
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    setEditName(user.display_name || "");
    setEditBio(user.bio || "");
    const prefs = [];
    if (user.is_vegetarian) prefs.push("Vegetarian");
    if (user.is_vegan) prefs.push("Vegan");
    if (user.is_gluten_free) prefs.push("Gluten-free");
    setEditDietary(prefs);
    fetchSavedRecipes();
  }, [user]);

  // Scroll to saved recipes section if navigated with state or hash
  useEffect(() => {
    const shouldScroll = location.state?.scrollTo === "saved" || location.hash === "#saved";
    if (shouldScroll && savedSectionRef.current) {
      setTimeout(() => {
        savedSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 400);
    }
  }, [location, savedSectionRef.current]);

  useEffect(() => {
    const els = document.querySelectorAll(".reveal");
    if (!els.length) return;
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); } });
    }, { threshold: 0.06 });
    els.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [savedRecipes]);

  const fetchSavedRecipes = async () => {
    try {
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/recipes/saved/list`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSavedRecipes(res.data);
    } catch (err) {
      console.error("Failed to fetch saved recipes:", err);
    }
    setLoading(false);
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setAvatarSrc(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const updatedUser = {
        ...user,
        display_name: editName,
        bio: editBio,
        is_vegetarian: editDietary.includes("Vegetarian"),
        is_vegan: editDietary.includes("Vegan"),
        is_gluten_free: editDietary.includes("Gluten-free"),
      };
      try {
        await axios.patch(`${process.env.REACT_APP_API_URL}/api/auth/profile`, {
          display_name: editName,
          bio: editBio,
          is_vegetarian: updatedUser.is_vegetarian,
          is_vegan: updatedUser.is_vegan,
          is_gluten_free: updatedUser.is_gluten_free,
        }, { headers: { Authorization: `Bearer ${token}` } });
      } catch { /* update local only */ }
      login(updatedUser, token);
      addToast("Profile updated!", "success");
      setEditOpen(false);
    } catch (err) {
      addToast("Could not update profile", "error");
    }
    setSavingEdit(false);
  };

  // Password change handler
  const openPwModal = () => {
    setOldPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPwError("");
    setShowOld(false);
    setShowNew(false);
    setShowConfirm(false);
    setPwOpen(true);
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwError("");
    if (!oldPassword) { setPwError("Please enter your current password."); return; }
    if (!newPassword) { setPwError("Please enter a new password."); return; }
    if (newPassword.length < 6) { setPwError("New password must be at least 6 characters."); return; }
    if (newPassword !== confirmPassword) { setPwError("New passwords do not match. Please re-enter."); return; }
    setPwSaving(true);
    try {
      await axios.patch(`${process.env.REACT_APP_API_URL}/api/auth/password`, {
        old_password: oldPassword,
        new_password: newPassword,
      }, { headers: { Authorization: `Bearer ${token}` } });
      addToast("Password updated successfully!", "success");
      setPwOpen(false);
    } catch (err) {
      const msg = err.response?.data?.error || "Could not update password. Please check your current password.";
      setPwError(msg);
    }
    setPwSaving(false);
  };

  const handleSaveBudget = async (newBudget) => {
    try {
      await axios.patch(`${process.env.REACT_APP_API_URL}/api/auth/profile`,
        { weekly_budget: newBudget },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      login({ ...user, weekly_budget: newBudget }, token);
      addToast(`Budget set to ${formatPrice(newBudget, { decimals: 0 })}/week`, "success");
    } catch {
      addToast("Could not save budget", "error");
    }
    setBudgetModalOpen(false);
  };

  const addCustomDiet = () => {
    const t = customDiet.trim();
    if (!t || editDietary.includes(t)) return;
    setEditDietary(prev => [...prev, t]);
    setCustomDiet("");
  };

  const unsaveRecipe = async (id, e) => {
    e.stopPropagation();
    try {
      await axios.post(`${process.env.REACT_APP_API_URL}/api/recipes/${id}/save`, {},
        { headers: { Authorization: `Bearer ${token}` } });
      setSavedRecipes(prev => prev.filter(r => r.id !== id));
      addToast("Recipe removed from saved", "info");
    } catch { addToast("Could not remove recipe", "error"); }
  };

  if (!user) return null;
  if (loading) return <LoadingScreen message="Loading your profile..." />;

  const initial = user.display_name ? user.display_name.charAt(0).toUpperCase() : "?";
  const firstName = user.display_name ? user.display_name.split(" ")[0] : "friend";
  const dietaryTags = [
    user.is_vegetarian && "Vegetarian",
    user.is_vegan && "Vegan",
    user.is_gluten_free && "Gluten Free",
  ].filter(Boolean);

  // Eye toggle button style
  const eyeBtnStyle = {
    position: "absolute", right: "0.75rem", top: "50%", transform: "translateY(-50%)",
    background: "none", border: "none", cursor: "pointer", color: "var(--um-ink-muted)",
    fontSize: "1rem", padding: "0 0.2rem", lineHeight: 1,
  };

  return (
    <div className="um-inner-page">

      {/* ── Account section ── */}
      <div className="um-section um-bg-paper" style={{ paddingTop: "3rem" }}>
        <div className="um-container">

          <div style={{ marginBottom: "2.5rem" }}>
            <p className="um-script" style={{ color: "var(--um-terracotta)", fontSize: "1.6rem", marginBottom: "0.2rem" }}>
              welcome back,
            </p>
            <h1 style={{
              fontFamily: "var(--um-font-serif)",
              fontSize: "clamp(2rem, 5vw, 3.2rem)",
              fontWeight: 700,
              color: "var(--um-ink)",
              lineHeight: 1.1,
            }}>
              Your kitchen, {firstName}.
            </h1>
          </div>

          <div className="um-profile-account-grid">

            {/* Profile card */}
            <article className="um-profile-card-main">
              <div className="um-profile-avatar-center">
                <div style={{ position: "relative", display: "inline-block" }}>
                  {avatarSrc ? (
                    <img src={avatarSrc} alt="Profile" className="um-profile-avatar-lg" />
                  ) : (
                    <div className="um-profile-avatar-initial-lg">{initial}</div>
                  )}
                  <button
                    className="um-profile-avatar-cam-btn"
                    onClick={() => fileRef.current?.click()}
                    title="Change photo"
                    aria-label="Upload profile picture"
                  >
                    📷
                  </button>
                  <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleAvatarChange} />
                </div>
              </div>
              <h2 className="um-profile-card-name">{user.display_name}</h2>
              <p className="um-profile-card-username um-script" style={{ color: "var(--um-terracotta)" }}>
                @{user.username || user.email?.split("@")[0]}
              </p>
              {user.bio && <p className="um-profile-card-bio">{user.bio}</p>}
              <button
                className="um-btn um-btn-outline"
                style={{ marginTop: "1.5rem" }}
                onClick={() => setEditOpen(true)}
              >
                Edit profile
              </button>
            </article>

            {/* Account details card */}
            <article className="um-profile-details-card-main">
              <h3 style={{
                fontFamily: "var(--um-font-serif)", fontSize: "1.25rem",
                fontWeight: 600, color: "var(--um-ink)", marginBottom: "1.5rem",
              }}>
                Account details
              </h3>

              <dl className="um-profile-detail-grid">
                <div className="um-profile-detail-item">
                  <dt className="um-profile-detail-label">👤 Full name</dt>
                  <dd className="um-profile-detail-val">{user.display_name}</dd>
                </div>
                <div className="um-profile-detail-item">
                  <dt className="um-profile-detail-label">✉ Email</dt>
                  <dd className="um-profile-detail-val">{user.email}</dd>
                </div>
                <div className="um-profile-detail-item">
                  <dt className="um-profile-detail-label">@ Username</dt>
                  <dd className="um-profile-detail-val">@{user.username || user.email?.split("@")[0]}</dd>
                </div>
                <div className="um-profile-detail-item">
                  <dt className="um-profile-detail-label">🔖 Saved recipes</dt>
                  <dd className="um-profile-detail-val">{savedRecipes.length} recipes</dd>
                </div>
                <div className="um-profile-detail-item">
                  <dt className="um-profile-detail-label">💰 Weekly budget</dt>
                  <dd className="um-profile-detail-val">
                    {user.weekly_budget
                      ? `${formatPrice(parseFloat(user.weekly_budget))} / week`
                      : <span style={{ color: "var(--um-ink-muted)", fontStyle: "italic" }}>Not set</span>
                    }
                  </dd>
                </div>
                </dl>

              {/* Dietary preferences */}
              <div style={{ marginTop: "2rem", paddingTop: "1.5rem", borderTop: "1px solid var(--um-border)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
                  <span style={{ color: "var(--um-terracotta)" }}>🌿</span>
                  <h4 style={{
                    fontFamily: "var(--um-font-serif)", fontSize: "1.05rem",
                    fontWeight: 600, color: "var(--um-ink)",
                  }}>
                    Dietary preferences
                  </h4>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                  {dietaryTags.length > 0 ? dietaryTags.map(t => (
                    <span key={t} className="um-stamp-tag um-tag-veg">{t}</span>
                  )) : (
                    <span style={{ color: "var(--um-ink-muted)", fontSize: "0.9rem" }}>No preferences set</span>
                  )}
                  <button
                    onClick={() => setEditOpen(true)}
                    style={{
                      background: "none", border: "1px dashed var(--um-border)",
                      borderRadius: "999px", padding: "0.25rem 0.75rem",
                      fontSize: "0.85rem", color: "var(--um-ink-muted)", cursor: "pointer",
                    }}
                  >
                    + Add preference
                  </button>
                </div>
              </div>

              {/* Actions */}
              <div style={{ marginTop: "2rem", display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                <button className="um-btn um-btn-primary" onClick={() => setEditOpen(true)}>
                  Edit Account
                </button>
                <button className="um-btn um-btn-outline" onClick={() => setBudgetModalOpen(true)}>
                  💰 Set Budget
                </button>
                <button
                  className="um-btn um-btn-ghost"
                  onClick={() => setLogoutConfirmOpen(true)}
                  style={{ color: "var(--um-ink-muted)" }}
                >
                  Log Out
                </button>
                <button
                  className="um-btn um-btn-ghost"
                  onClick={() => { setDeletePassword(""); setDeleteError(""); setDeleteOpen(true); }}
                  style={{ color: "var(--um-terracotta)" }}
                >
                  Delete Account
                </button>
              </div>
            </article>

          </div>
        </div>
      </div>

      {/* ── Saved Recipes ── */}
      <div ref={savedSectionRef} id="saved" className="um-section um-bg-warm-white" style={{ paddingTop: "2rem" }}>
        <div className="um-container">
          <div className="um-profile-section-header">
            <div>
              <p className="um-script" style={{ color: "var(--um-terracotta)", fontSize: "1.4rem", marginBottom: "0.15rem" }}>
                your little cookbook
              </p>
              <h2 className="um-section-heading">Saved Recipes</h2>
            </div>
            <span style={{ fontSize: "0.9rem", color: "var(--um-ink-muted)", alignSelf: "flex-end" }}>
              {savedRecipes.length} recipes
            </span>
          </div>

          {savedRecipes.length === 0 ? (
            <div className="um-empty-state">
              <div className="um-empty-icon">🔖</div>
              <h3>Nothing saved yet</h3>
              <p>Browse recipes and tap Save to build your collection.</p>
              <Link to="/recipes" className="um-btn um-btn-primary" style={{ marginTop: "1rem" }}>
                Browse Recipes
              </Link>
            </div>
          ) : (
            <div className="um-profile-cookbook-grid">
              {savedRecipes.map((recipe, idx) => (
                <article
                  key={recipe.id}
                  className="um-profile-cookbook-card reveal"
                  style={{ transitionDelay: `${(idx % 4) * 80}ms` }}
                  onClick={() => navigate(`/recipes/${recipe.id}`)}
                >
                  <div className="um-profile-cookbook-img">
                    {recipe.image_url ? (
                      <img src={recipe.image_url} alt={recipe.title} loading="lazy" />
                    ) : (
                      <div className="um-recipe-pin-placeholder"><span>🍽</span></div>
                    )}
                    <span className="um-cookbook-card-tag">
                      {recipe.cuisine || (recipe.is_vegetarian ? "Vegetarian" : "Recipe")}
                    </span>
                    <button
                      className="um-cookbook-unsave"
                      onClick={(e) => unsaveRecipe(recipe.id, e)}
                      title="Remove from saved"
                      aria-label="Remove from saved"
                    >
                      ♥
                    </button>
                  </div>
                  <div className="um-profile-cookbook-body">
                    <h3 className="um-profile-cookbook-title">{recipe.title}</h3>
                    <div className="um-pin-meta">
                      <span>⏱ {recipe.prep_time} min</span>
                      <span className="um-pin-dot">·</span>
                      <span className="um-script" style={{ color: "var(--um-terracotta)", fontSize: "1rem" }}>
                        {formatPrice(recipe.cost_per_serving)}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Edit Profile Modal ── */}
      {editOpen && (
        <div className="um-modal-overlay" onClick={() => setEditOpen(false)}>
          <div className="um-modal-box um-profile-edit-modal" onClick={e => e.stopPropagation()}>
            <div className="um-modal-header">
              <h3 className="um-modal-title" style={{ fontFamily: "var(--um-font-serif)", fontSize: "1.5rem" }}>
                Edit your profile
              </h3>
              <button className="um-modal-close" onClick={() => setEditOpen(false)}>✕</button>
            </div>

            <form onSubmit={handleSaveEdit} className="um-profile-edit-form">
              {/* Avatar editor */}
              <div style={{ display: "flex", alignItems: "center", gap: "1.25rem", marginBottom: "1.5rem" }}>
                <div style={{ position: "relative" }}>
                  {avatarSrc ? (
                    <img src={avatarSrc} alt="Profile" style={{ width: 80, height: 80, borderRadius: "50%", objectFit: "cover" }} />
                  ) : (
                    <div className="um-profile-avatar-initial-sm">{initial}</div>
                  )}
                  <button
                    type="button"
                    onClick={() => editFileRef.current?.click()}
                    aria-label="Upload picture"
                    style={{
                      position: "absolute", bottom: -4, right: -4,
                      width: 28, height: 28, borderRadius: "50%",
                      background: "var(--um-terracotta)", border: "2px solid white",
                      color: "white", cursor: "pointer", fontSize: "0.7rem",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}
                  >
                    📷
                  </button>
                </div>
                <div>
                  <button type="button" onClick={() => editFileRef.current?.click()} className="um-btn um-btn-outline um-btn-sm">
                    Upload photo
                  </button>
                  {avatarSrc && (
                    <button
                      type="button"
                      onClick={() => setAvatarSrc(null)}
                      style={{ display: "block", marginTop: "0.4rem", background: "none", border: "none", fontSize: "0.8rem", color: "var(--um-ink-muted)", cursor: "pointer" }}
                    >
                      Remove
                    </button>
                  )}
                  <p style={{ fontSize: "0.75rem", color: "var(--um-ink-muted)", marginTop: "0.25rem" }}>PNG or JPG, up to ~2MB.</p>
                </div>
                <input ref={editFileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleAvatarChange} />
              </div>

              <div className="um-form-field">
                <label className="um-form-label">Full name</label>
                <input type="text" className="um-form-input" value={editName} onChange={e => setEditName(e.target.value)} placeholder="Your name" />
              </div>

              <div className="um-form-field">
                <label className="um-form-label">Bio</label>
                <textarea className="um-review-textarea" value={editBio} onChange={e => setEditBio(e.target.value)} placeholder="A short bio about yourself" rows={3} />
              </div>

              {/* Password change button — opens separate modal */}
              <div className="um-form-field">
                <label className="um-form-label">Password</label>
                <button
                  type="button"
                  className="um-btn um-btn-outline um-btn-sm"
                  onClick={() => { setEditOpen(false); openPwModal(); }}
                  style={{ width: "fit-content" }}
                >
                  🔑 Change Password
                </button>
              </div>

              <div className="um-form-field">
                <label className="um-form-label">Dietary Preferences</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
                  {editDietary.map(d => (
                    <span key={d} style={{
                      display: "inline-flex", alignItems: "center", gap: "0.3rem",
                      background: "rgba(193,68,14,0.08)", border: "1px solid rgba(193,68,14,0.25)",
                      borderRadius: "999px", padding: "0.2rem 0.65rem", fontSize: "0.85rem", color: "var(--um-ink)",
                    }}>
                      {d}
                      <button type="button" onClick={() => setEditDietary(prev => prev.filter(x => x !== d))}
                        style={{ background: "none", border: "none", cursor: "pointer", color: "var(--um-ink-muted)", lineHeight: 1 }}>✕</button>
                    </span>
                  ))}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.75rem" }}>
                  {DIETARY_SUGGESTIONS.filter(s => !editDietary.includes(s)).map(s => (
                    <button key={s} type="button" onClick={() => setEditDietary(prev => [...prev, s])}
                      style={{ background: "none", border: "1px dashed var(--um-border)", borderRadius: "999px", padding: "0.2rem 0.65rem", fontSize: "0.8rem", color: "var(--um-ink-muted)", cursor: "pointer" }}>
                      + {s}
                    </button>
                  ))}
                </div>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <input type="text" className="um-form-input" value={customDiet} onChange={e => setCustomDiet(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addCustomDiet(); } }}
                    placeholder="Add a custom preference" style={{ flex: 1 }} />
                  <button type="button" className="um-btn um-btn-primary um-btn-sm" onClick={addCustomDiet}>Add</button>
                </div>
              </div>

              <div className="um-modal-actions">
                <button type="button" className="um-btn um-btn-outline" onClick={() => setEditOpen(false)}>Cancel</button>
                <button type="submit" className="um-btn um-btn-primary" disabled={savingEdit}>
                  {savingEdit ? "Saving..." : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Password Change Modal ── */}
      {pwOpen && (
        <div className="um-modal-overlay" onClick={() => setPwOpen(false)}>
          <div className="um-modal-box" style={{ maxWidth: "520px", width: "95vw" }} onClick={e => e.stopPropagation()}>
            <div className="um-modal-header">
              <h3 className="um-modal-title" style={{ fontFamily: "var(--um-font-serif)", fontSize: "1.4rem" }}>
                Change Password
              </h3>
              <button className="um-modal-close" onClick={() => setPwOpen(false)}>✕</button>
            </div>

            <form onSubmit={handlePasswordChange} style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
              <p style={{ fontSize: "0.88rem", color: "var(--um-ink-muted)", marginBottom: "0.25rem" }}>
                Enter your current password to verify your identity, then choose a new one.
              </p>

              {pwError && (
                <div className="um-auth-error" style={{ fontSize: "0.88rem" }}>{pwError}</div>
              )}

              {/* Current password */}
              <div className="um-form-field">
                <label className="um-form-label">Current Password <span style={{ color: "var(--um-terracotta)" }}>*</span></label>
                <div style={{ position: "relative" }}>
                  <input
                    type={showOld ? "text" : "password"}
                    className="um-form-input"
                    value={oldPassword}
                    onChange={e => setOldPassword(e.target.value)}
                    placeholder="Enter your current password"
                    autoComplete="current-password"
                    style={{ paddingRight: "2.75rem", border: "2px solid var(--um-border, rgba(42,30,18,0.25))", borderRadius: "10px", width: "100%", boxSizing: "border-box" }}
                  />
                  <button type="button" style={eyeBtnStyle} onClick={() => setShowOld(v => !v)} aria-label="Toggle visibility">
                    {showOld ? "🙈" : "👁"}
                  </button>
                </div>
              </div>

              {/* Divider */}
              <div style={{ borderTop: "1px dashed var(--um-border)", paddingTop: "0.5rem" }}>
                <p style={{ fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--um-ink-muted)", marginBottom: "0.75rem" }}>New Password</p>
              </div>

              {/* New password */}
              <div className="um-form-field" style={{ marginTop: "-0.5rem" }}>
                <label className="um-form-label">New Password <span style={{ color: "var(--um-terracotta)" }}>*</span></label>
                <div style={{ position: "relative" }}>
                  <input
                    type={showNew ? "text" : "password"}
                    className="um-form-input"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    autoComplete="new-password"
                    style={{ paddingRight: "2.75rem", border: "2px solid var(--um-border, rgba(42,30,18,0.25))", borderRadius: "10px", width: "100%", boxSizing: "border-box" }}
                  />
                  <button type="button" style={eyeBtnStyle} onClick={() => setShowNew(v => !v)} aria-label="Toggle visibility">
                    {showNew ? "🙈" : "👁"}
                  </button>
                </div>
                {newPassword && newPassword.length < 6 && (
                  <p style={{ fontSize: "0.78rem", color: "var(--um-terracotta)", marginTop: "0.3rem" }}>Must be at least 6 characters.</p>
                )}
              </div>

              {/* Confirm new password */}
              <div className="um-form-field">
                <label className="um-form-label">Confirm New Password <span style={{ color: "var(--um-terracotta)" }}>*</span></label>
                <div style={{ position: "relative" }}>
                  <input
                    type={showConfirm ? "text" : "password"}
                    className="um-form-input"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Retype your new password"
                    autoComplete="new-password"
                    style={{ paddingRight: "2.75rem", border: "2px solid var(--um-border, rgba(42,30,18,0.25))", borderRadius: "10px", width: "100%", boxSizing: "border-box" }}
                  />
                  <button type="button" style={eyeBtnStyle} onClick={() => setShowConfirm(v => !v)} aria-label="Toggle visibility">
                    {showConfirm ? "🙈" : "👁"}
                  </button>
                </div>
                {confirmPassword && newPassword !== confirmPassword && (
                  <p style={{ fontSize: "0.78rem", color: "var(--um-terracotta)", marginTop: "0.3rem" }}>Passwords don't match yet.</p>
                )}
                {confirmPassword && newPassword === confirmPassword && newPassword.length >= 6 && (
                  <p style={{ fontSize: "0.78rem", color: "var(--um-sage-deep, #5c7a3e)", marginTop: "0.3rem" }}>✓ Passwords match!</p>
                )}
              </div>

              <div className="um-modal-actions">
                <button type="button" className="um-btn um-btn-outline" onClick={() => setPwOpen(false)}>Cancel</button>
                <button
                  type="submit"
                  className="um-btn um-btn-primary"
                  disabled={pwSaving || !oldPassword || !newPassword || newPassword !== confirmPassword || newPassword.length < 6}
                >
                  {pwSaving ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Logout Confirmation Modal ── */}
      {logoutConfirmOpen && (
        <div className="um-modal-overlay" onClick={() => setLogoutConfirmOpen(false)}>
          <div className="um-modal-box" style={{ maxWidth: "420px", textAlign: "center" }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem" }}>👋</div>
            <h3 style={{ fontFamily: "var(--um-font-serif)", fontSize: "1.4rem", color: "var(--um-ink)", marginBottom: "0.5rem" }}>
              Leaving so soon?
            </h3>
            <p style={{ color: "var(--um-ink-muted)", fontSize: "0.95rem", marginBottom: "1.75rem" }}>
              Are you sure you want to log out?
            </p>
            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center" }}>
              <button className="um-btn um-btn-outline" onClick={() => setLogoutConfirmOpen(false)}>
                Stay logged in
              </button>
              <button className="um-btn um-btn-primary" onClick={logout} style={{ background: "var(--um-terracotta)" }}>
                Yes, log out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Account Modal (ACC-8) ── */}
      {deleteOpen && (
        <div className="um-modal-overlay" onClick={() => setDeleteOpen(false)}>
          <div className="um-modal-box" style={{ maxWidth: "440px" }} onClick={e => e.stopPropagation()}>
            <h3 className="um-modal-title">Delete your account?</h3>
            <p className="um-modal-body">
              This permanently deletes your account, meal plans, shopping lists, saved recipes and ratings.
              Recipes you added stay in the catalogue without your name. This cannot be undone.
            </p>
            <form onSubmit={handleDeleteAccount}>
              <label className="um-form-label" htmlFor="delete-password">Enter your password to confirm</label>
              <input
                id="delete-password"
                type="password"
                className="um-form-input"
                value={deletePassword}
                onChange={e => setDeletePassword(e.target.value)}
                autoComplete="current-password"
                style={{ width: "100%", boxSizing: "border-box", marginTop: "0.35rem", border: "2px solid var(--um-border, rgba(42,30,18,0.25))", borderRadius: "10px" }}
              />
              {deleteError && (
                <p style={{ fontSize: "0.85rem", color: "var(--um-terracotta)", marginTop: "0.5rem" }}>{deleteError}</p>
              )}
              <div className="um-modal-actions" style={{ marginTop: "1.25rem" }}>
                <button type="button" className="um-btn um-btn-outline" onClick={() => setDeleteOpen(false)}>Keep my account</button>
                <button type="submit" className="um-btn um-btn-danger" disabled={deleting || !deletePassword}>
                  {deleting ? "Deleting..." : "Delete account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Budget Modal ── */}
      <SetBudgetModal
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        currentBudget={user?.weekly_budget ? parseFloat(user.weekly_budget) : null}
        onSave={handleSaveBudget}
      />

      <Footer />
    </div>
  );
}

export default Profile;
