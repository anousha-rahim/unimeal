-- =====================================================
-- 005_group_kitchen_and_maintainers.sql
-- SRS 4.6 (DAT-2, DAT-4), 4.8 Group Kitchen (GRP-1 to GRP-5) and BUD-4 / TBD-1.
-- =====================================================

-- ---------- DAT-2: data maintainers ----------
-- Ordinary users are 'student'. Make a maintainer with:
--   npm run make-maintainer -- someone@example.com
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'student';
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_role_check') THEN
    ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('student', 'maintainer'));
  END IF;
END $$;

-- ---------- DAT-4 / TBD-2: when a price counts as stale ----------
-- 30 days is a placeholder until the team agrees TBD-2.
INSERT INTO app_settings (key, value) VALUES ('stale_price_days', '30')
  ON CONFLICT (key) DO NOTHING;

-- ---------- GRP-1, GRP-5: groups of 2 to 6 roommates ----------
CREATE TABLE IF NOT EXISTS groups (
    id           SERIAL PRIMARY KEY,
    name         VARCHAR(100) NOT NULL,
    created_by   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    invite_code  VARCHAR(32) NOT NULL UNIQUE,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- A student belongs to at most one group at a time.
CREATE TABLE IF NOT EXISTS group_members (
    group_id   INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (group_id, user_id),
    UNIQUE (user_id)
);

-- ---------- GRP-2: one shared plan per group per week ----------
-- A plan now belongs to exactly one owner: a user or a group.
ALTER TABLE meal_plans ADD COLUMN IF NOT EXISTS group_id INTEGER REFERENCES groups(id) ON DELETE CASCADE;
ALTER TABLE meal_plans ALTER COLUMN user_id DROP NOT NULL;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'meal_plans_one_owner') THEN
    ALTER TABLE meal_plans ADD CONSTRAINT meal_plans_one_owner
      CHECK ((user_id IS NULL) <> (group_id IS NULL));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'meal_plans_group_week_key') THEN
    ALTER TABLE meal_plans ADD CONSTRAINT meal_plans_group_week_key UNIQUE (group_id, week_start);
  END IF;
END $$;

-- ---------- BUD-4 / TBD-1: what a meal costs when eating out at GIKI ----------
-- Single-person meals from the menus of the three main campus restaurants
-- (Ayan Garden, Raju, Hot & Spicy), from menu photos dated 20/12/2026.
-- The eating-out price used for savings is the median of these.
CREATE TABLE IF NOT EXISTS eating_out_prices (
    id           SERIAL PRIMARY KEY,
    restaurant   VARCHAR(100) NOT NULL,
    item         VARCHAR(100) NOT NULL,
    price        NUMERIC(10,2) NOT NULL,
    collected_on DATE NOT NULL,
    source       VARCHAR(100) NOT NULL,
    UNIQUE (restaurant, item)
);

INSERT INTO eating_out_prices (restaurant, item, price, collected_on, source) VALUES
  ('Hot & Spicy', 'Chicken Biryani (single)',      150, DATE '2026-12-20', 'Menu photo'),
  ('Hot & Spicy', 'Zinger Burger',                 350, DATE '2026-12-20', 'Menu photo'),
  ('Hot & Spicy', 'Fillet Burger (single)',        400, DATE '2026-12-20', 'Menu photo'),
  ('Hot & Spicy', 'Pizza Paratha',                 350, DATE '2026-12-20', 'Menu photo'),
  ('Hot & Spicy', 'Crunchy Pasta',                 500, DATE '2026-12-20', 'Menu photo'),
  ('Hot & Spicy', 'Flaming Pasta',                 400, DATE '2026-12-20', 'Menu photo'),
  ('Hot & Spicy', 'Mexican Sandwich',              400, DATE '2026-12-20', 'Menu photo'),
  ('Hot & Spicy', 'Small Pizza',                   350, DATE '2026-12-20', 'Menu photo'),
  ('Raju',        'Chicken Shawarma',              300, DATE '2026-12-20', 'Menu photo'),
  ('Raju',        'Zinger Burger',                 350, DATE '2026-12-20', 'Menu photo'),
  ('Raju',        'Chicken Paratha Roll',          300, DATE '2026-12-20', 'Menu photo'),
  ('Raju',        'Chicken Chowmein',              450, DATE '2026-12-20', 'Menu photo'),
  ('Raju',        'Chicken Manchurian with Egg Rice', 450, DATE '2026-12-20', 'Menu photo'),
  ('Raju',        'Egg Fried Rice Special',        250, DATE '2026-12-20', 'Menu photo'),
  ('Raju',        'Club Sandwich',                 350, DATE '2026-12-20', 'Menu photo'),
  ('Raju',        'Creamy Pasta',                  550, DATE '2026-12-20', 'Menu photo'),
  ('Ayan Garden', 'Chicken Shawarma',              250, DATE '2026-12-20', 'Menu photo'),
  ('Ayan Garden', 'Zinger Burger',                 400, DATE '2026-12-20', 'Menu photo'),
  ('Ayan Garden', 'Chicken Roll',                  250, DATE '2026-12-20', 'Menu photo'),
  ('Ayan Garden', 'Zinger + Fries',                450, DATE '2026-12-20', 'Menu photo'),
  ('Ayan Garden', 'Club Sandwich',                 350, DATE '2026-12-20', 'Menu photo'),
  ('Ayan Garden', 'Creamy Pasta',                  450, DATE '2026-12-20', 'Menu photo'),
  ('Ayan Garden', 'Chicken Wrap',                  400, DATE '2026-12-20', 'Menu photo'),
  ('Ayan Garden', 'Chicken Shawarma Platter',      450, DATE '2026-12-20', 'Menu photo')
ON CONFLICT (restaurant, item) DO NOTHING;
