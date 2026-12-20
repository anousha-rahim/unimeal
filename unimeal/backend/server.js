const express = require("express");
const cors = require("cors");
require("dotenv").config();

// Import route files
const authRoutes = require("./routes/auth");
const recipeRoutes = require("./routes/recipes");
const mealPlanRoutes = require("./routes/mealPlans");
const shoppingListRoutes = require("./routes/shoppingLists");
const customMealPlanRoutes = require("./routes/customMealPlan"); // NEW
const groupRoutes = require("./routes/groups");
const adminRoutes = require("./routes/admin");
const metaRoutes = require("./routes/meta");

const app = express();

// ==========================================
// MIDDLEWARE
// ==========================================
app.use(express.json());

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true,
}));

// ==========================================
// ROUTES
// ==========================================
app.use("/api/auth", authRoutes);
app.use("/api/recipes", recipeRoutes);
app.use("/api/meal-plans", mealPlanRoutes);
app.use("/api/shopping-lists", shoppingListRoutes);
app.use("/api/meal-plans/custom", customMealPlanRoutes); // NEW — custom plan generator
app.use("/api/groups", groupRoutes);       // Group Kitchen (SRS 4.8)
app.use("/api/admin", adminRoutes);        // data maintainers (SRS 4.6)
app.use("/api/meta", metaRoutes);          // reference data, e.g. eating-out price

// Basic health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "UniMeal API is running." });
});

// ==========================================
// START SERVER
// ==========================================
const PORT = process.env.PORT || 5000;
const migrate = require("./db/migrate");

// Bring the database schema up to date, then start listening
migrate()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`UniMeal server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
