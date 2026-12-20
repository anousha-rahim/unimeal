-- 009: shopping lists keep custom items (SHP-6), and sign-up records that the
-- user agreed to the privacy policy and terms of use (SEC-6, OTH-2).

-- A custom item has no ingredient row: it carries its own name and an
-- optional free-text quantity ("2 packs") and price.
ALTER TABLE shopping_list_items ALTER COLUMN ingredient_id  DROP NOT NULL;
ALTER TABLE shopping_list_items ALTER COLUMN total_quantity DROP NOT NULL;
ALTER TABLE shopping_list_items ALTER COLUMN unit           DROP NOT NULL;
ALTER TABLE shopping_list_items ADD COLUMN IF NOT EXISTS custom_name     VARCHAR(100);
ALTER TABLE shopping_list_items ADD COLUMN IF NOT EXISTS custom_quantity VARCHAR(50);
ALTER TABLE shopping_list_items DROP CONSTRAINT IF EXISTS shopping_list_items_named;
ALTER TABLE shopping_list_items ADD CONSTRAINT shopping_list_items_named
  CHECK (ingredient_id IS NOT NULL OR custom_name IS NOT NULL);

ALTER TABLE users ADD COLUMN IF NOT EXISTS accepted_terms_at TIMESTAMP;
