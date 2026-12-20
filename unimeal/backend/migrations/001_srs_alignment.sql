-- =====================================================
-- 001_srs_alignment.sql
-- Brings an existing UniMeal database in line with SRS v1.0.
-- Applied once, automatically, when the server starts (see db/migrate.js).
--
--  * PKR everywhere (SRS 1.2, BUD-5): widens money columns and, if the
--    database still holds the old seed estimates, converts them to PKR.
--  * DAT-1 / DAT-5: each ingredient price carries a date and a verifier.
--  * MES-1..3: a planner slot can be marked as a mess meal.
-- =====================================================

-- Settings table; app_settings.currency = 'PKR' marks a converted database
CREATE TABLE IF NOT EXISTS app_settings (
    key   VARCHAR(50) PRIMARY KEY,
    value TEXT NOT NULL
);

-- Columns some databases only gained lazily
ALTER TABLE users   ADD COLUMN IF NOT EXISTS weekly_budget   NUMERIC(10,2);
ALTER TABLE users   ADD COLUMN IF NOT EXISTS bio             TEXT;
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS is_high_protein BOOLEAN DEFAULT FALSE;
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS meal_type       VARCHAR(20);
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS avg_rating      DECIMAL(3,1) DEFAULT 0;

CREATE TABLE IF NOT EXISTS recipe_ratings (
    id         SERIAL PRIMARY KEY,
    recipe_id  INTEGER REFERENCES recipes(id) ON DELETE CASCADE,
    user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
    rating     INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    review     TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(recipe_id, user_id)
);

-- Money columns wide enough for rupee amounts
ALTER TABLE users               ALTER COLUMN weekly_budget    TYPE NUMERIC(10,2);
ALTER TABLE recipes             ALTER COLUMN cost_per_serving TYPE NUMERIC(10,2);
ALTER TABLE ingredients         ALTER COLUMN price_per_unit   TYPE NUMERIC(10,2);
ALTER TABLE shopping_lists      ALTER COLUMN estimated_total  TYPE NUMERIC(12,2);
ALTER TABLE shopping_list_items ALTER COLUMN estimated_cost   TYPE NUMERIC(10,2);
ALTER TABLE shopping_list_items ALTER COLUMN total_quantity   TYPE NUMERIC(10,2);

-- DAT-1 / DAT-5: dated, attributed prices
ALTER TABLE ingredients ADD COLUMN IF NOT EXISTS price_updated_at DATE NOT NULL DEFAULT CURRENT_DATE;
ALTER TABLE ingredients ADD COLUMN IF NOT EXISTS verified_by      VARCHAR(100);

-- MES-1: a slot can be a mess meal, which has no recipe
ALTER TABLE meal_plan_entries ADD COLUMN IF NOT EXISTS is_mess BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE meal_plan_entries ALTER COLUMN recipe_id DROP NOT NULL;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'meal_plan_entries_recipe_or_mess') THEN
    ALTER TABLE meal_plan_entries
      ADD CONSTRAINT meal_plan_entries_recipe_or_mess CHECK (is_mess OR recipe_id IS NOT NULL);
  END IF;
END $$;

-- One-time conversion of the old seed estimates to PKR (1 GBP = PKR 355).
-- Skipped on a database created from the current schema.sql, which is PKR from the start.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM app_settings WHERE key = 'currency' AND value = 'PKR') THEN
    UPDATE ingredients SET price_per_unit = ROUND(price_per_unit * 355, 2);
    UPDATE recipes             SET cost_per_serving = ROUND(cost_per_serving * 355);
    UPDATE users               SET weekly_budget    = ROUND(weekly_budget * 355) WHERE weekly_budget IS NOT NULL;
    UPDATE shopping_lists      SET estimated_total  = ROUND(estimated_total * 355, 2);
    UPDATE shopping_list_items SET estimated_cost   = ROUND(estimated_cost * 355, 2);
    INSERT INTO app_settings (key, value) VALUES ('currency', 'PKR')
      ON CONFLICT (key) DO UPDATE SET value = 'PKR';
  END IF;
END $$;

-- DAT-1: prices that nobody has verified yet say so
UPDATE ingredients SET verified_by = 'Seed estimate (not yet verified)' WHERE verified_by IS NULL;
