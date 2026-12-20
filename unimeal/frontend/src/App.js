import React, { useState, useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import HelpButton from "./components/HelpButton";
import OnboardingTour from "./components/OnboardingTour";
import Recipes from "./pages/Recipes";
import RecipeDetail from "./pages/RecipeDetail";
import MealPlanner from "./pages/MealPlanner";
import ShoppingList from "./pages/ShoppingList";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AddRecipe from "./pages/AddRecipe";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import Home from "./pages/Home";
import CustomMealPlan from "./pages/CustomMealPlan";
import GroupKitchen from "./pages/GroupKitchen";
import AdminPrices from "./pages/AdminPrices";
import AdminOverview from "./pages/AdminOverview";
import AdminRecipes from "./pages/AdminRecipes";
import MaintainerLayout from "./components/MaintainerLayout";
import Legal from "./pages/Legal";
import { ThemeProvider } from "./context/ThemeContext";
import { TempRecipesProvider } from "./context/TempRecipesContext";
import { NotificationProvider } from "./context/NotificationContext";
import { useAuth } from "./context/AuthContext";

function AppInner() {
  const { user } = useAuth();
  const location = useLocation();
  const [showTour, setShowTour] = useState(false);
  const prevUserRef = React.useRef(user); // initialise to current user so page-refresh doesn't re-trigger

  // Show onboarding tour only on a real login (null→user transition),
  // and only once ever (persisted in localStorage so it survives refreshes)
  useEffect(() => {
    const wasLoggedOut = prevUserRef.current === null;
    const isNowLoggedIn = !!user;
    if (wasLoggedOut && isNowLoggedIn) {
      // Show tour on every login
      // Not on a Group Kitchen invite: the tour would cover the Join button
      // and its "Browse Recipes" step would take them away from the invite.
      setTimeout(() => {
        const path = window.location.pathname;
        if (!path.startsWith("/group/join/") && !path.startsWith("/admin")) setShowTour(true);
      }, 900);
    }
    prevUserRef.current = user ?? null;
  }, [user]);

  // The maintainer console has its own layout, without the student navbar
  if (location.pathname === "/admin" || location.pathname.startsWith("/admin/")) {
    return (
      <Routes>
        <Route path="/admin" element={<MaintainerLayout />}>
          <Route index          element={<AdminOverview />} />
          <Route path="prices"  element={<AdminPrices />} />
          <Route path="recipes" element={<AdminRecipes />} />
          <Route path="*"       element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    );
  }

  return (
    <div className="um-page">
      <Navbar />
      <Routes>
        <Route path="/"                 element={<Home />} />
        <Route path="/recipes"          element={<Recipes />} />
        <Route path="/recipes/:id"      element={<RecipeDetail />} />
        <Route path="/add-recipe"       element={<AddRecipe />} />
        <Route path="/meal-planner"     element={<MealPlanner />} />
        <Route path="/shopping-list"    element={<ShoppingList />} />
        <Route path="/login"            element={<Login />} />
        <Route path="/register"         element={<Register />} />
        <Route path="/profile"          element={<Profile />} />
        <Route path="/custom-meal-plan" element={<CustomMealPlan />} />
        <Route path="/group"            element={<GroupKitchen />} />
        <Route path="/group/join/:code" element={<GroupKitchen />} />
        <Route path="/privacy"          element={<Legal />} />
        <Route path="/terms"            element={<Legal />} />
        <Route path="*"                 element={<NotFound />} />
      </Routes>
      <HelpButton />
      {showTour && <OnboardingTour onClose={() => setShowTour(false)} />}
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <TempRecipesProvider>
        <NotificationProvider>
          <AppInner />
        </NotificationProvider>
      </TempRecipesProvider>
    </ThemeProvider>
  );
}

export default App;
