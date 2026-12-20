-- =====================================================
-- fix_ingredients.sql v2
-- Fixes ingredient prices + adds ingredients for ALL recipes
-- Run: psql -U postgres -d unimeal -f fix_ingredients.sql
-- =====================================================

-- Add missing columns if not present
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS is_high_protein BOOLEAN DEFAULT FALSE;
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS meal_type VARCHAR(20);
ALTER TABLE recipes ADD COLUMN IF NOT EXISTS avg_rating DECIMAL(3,1) DEFAULT 0;

-- Create ratings table
CREATE TABLE IF NOT EXISTS recipe_ratings (
  id SERIAL PRIMARY KEY,
  recipe_id INTEGER REFERENCES recipes(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(recipe_id, user_id)
);

-- =====================================================
-- Ingredient prices in PKR (seed estimates, not yet verified)
-- price_per_unit is per 100g (for g/ml) or per item (for each)
-- =====================================================
INSERT INTO ingredients (name, category, calories, protein, carbs, fat, fibre, price_per_unit, unit) VALUES
  ('pasta',                  'pantry',   131,  5.0, 25.0,  1.1, 1.8, 28.4, 'g'),
  ('tinned chopped tomatoes','pantry',    17,  0.9,  3.0,  0.1, 0.7, 35.5, 'g'),
  ('garlic',                 'produce',  149,  6.4, 33.1,  0.5, 2.1, 71, 'each'),
  ('onion',                  'produce',   40,  1.1,  9.3,  0.1, 1.7, 42.6, 'each'),
  ('olive oil',              'pantry',   884,  0.0,  0.0,100.0, 0.0, 88.75, 'ml'),
  ('chicken breast',         'meat',     165, 31.0,  0.0,  3.6, 0.0, 230.75, 'g'),
  ('rice',                   'pantry',   130,  2.7, 28.2,  0.3, 0.4, 31.95, 'g'),
  ('mixed vegetables',       'frozen',    65,  3.3, 10.0,  0.5, 3.5, 53.25, 'g'),
  ('eggs',                   'dairy',    155, 13.0,  1.1, 11.0, 0.0, 78.1, 'each'),
  ('bread',                  'pantry',   265,  9.0, 49.0,  3.2, 2.7, 42.6, 'g'),
  ('cheese',                 'dairy',    402, 25.0,  1.3, 33.0, 0.0, 195.25, 'g'),
  ('cheddar cheese',         'dairy',    402, 25.0,  1.3, 33.0, 0.0, 195.25, 'g'),
  ('butter',                 'dairy',    717,  0.9,  0.1, 81.0, 0.0, 88.75, 'g'),
  ('milk',                   'dairy',     42,  3.4,  5.0,  1.0, 0.0, 35.5, 'ml'),
  ('bell pepper',            'produce',   31,  1.0,  6.0,  0.3, 2.1, 159.75, 'each'),
  ('potato',                 'produce',   77,  2.0, 17.0,  0.1, 2.2, 28.4, 'g'),
  ('tinned beans',           'pantry',   127,  8.7, 21.0,  0.5, 6.4, 49.7, 'g'),
  ('tortilla wraps',         'pantry',   312,  8.8, 51.0,  8.0, 3.1, 63.9, 'each'),
  ('soy sauce',              'pantry',    53,  8.1,  4.9,  0.0, 0.8, 21.3, 'ml'),
  ('frozen peas',            'frozen',    81,  5.4, 14.5,  0.4, 5.1, 42.6, 'g'),
  ('tomato puree',           'pantry',    82,  4.3, 14.0,  0.5, 3.2, 56.8, 'g'),
  ('cumin',                  'pantry',   375, 17.8, 44.2, 22.3,10.5, 53.25, 'g'),
  ('chilli flakes',          'pantry',   282, 12.0, 50.0,  5.8,27.2, 53.25, 'g'),
  ('lemon',                  'produce',   29,  1.1,  9.3,  0.3, 2.8, 88.75, 'each'),
  ('carrot',                 'produce',   41,  0.9,  9.6,  0.2, 2.8, 28.4, 'each'),
  ('chickpeas',              'pantry',   164,  8.9, 27.4,  2.6, 7.6, 49.7, 'g'),
  ('lentils',                'pantry',   116,  9.0, 20.0,  0.4, 7.9, 42.6, 'g'),
  ('coconut milk',           'pantry',   230,  2.3,  3.3, 24.0, 2.2, 99.4, 'ml'),
  ('curry powder',           'pantry',   325, 12.7, 58.2,  9.9,32.6, 63.9, 'g'),
  ('spinach',                'produce',   23,  2.9,  3.6,  0.4, 2.2, 63.9, 'g'),
  ('tomato',                 'produce',   18,  0.9,  3.9,  0.2, 1.2, 71, 'each'),
  ('banana',                 'produce',   89,  1.1, 23.0,  0.3, 2.6, 42.6, 'each'),
  ('oats',                   'pantry',   389, 16.9, 66.3,  6.9,10.6, 28.4, 'g'),
  ('peanut butter',          'pantry',   588, 25.1, 20.1, 49.9, 6.0, 88.75, 'g'),
  ('naan bread',             'pantry',   317,  8.7, 56.0,  6.7, 2.3, 106.5, 'each'),
  ('paneer',                 'dairy',    265, 18.3,  3.7, 20.8, 0.0, 230.75, 'g'),
  ('mixed veg',              'frozen',    65,  3.3, 10.0,  0.5, 3.5, 53.25, 'g'),
  ('spring onion',           'produce',   32,  1.8,  7.3,  0.2, 2.6, 42.6, 'each'),
  ('ginger',                 'produce',   80,  1.8, 18.0,  0.7, 2.0, 28.4, 'g'),
  ('vegetable stock',        'pantry',    10,  0.3,  2.2,  0.1, 0.3, 14.2, 'ml'),
  ('tinned tuna',            'meat',     109, 25.5,  0.0,  0.6, 0.0, 124.25, 'g'),
  ('mayo',                   'pantry',   680,  1.0,  0.6, 75.0, 0.0, 71, 'g'),
  ('sweetcorn',              'produce',   86,  3.2, 19.0,  1.2, 2.7, 42.6, 'g'),
  ('lettuce',                'produce',   15,  1.4,  2.9,  0.2, 1.3, 42.6, 'g'),
  ('quinoa',                 'pantry',   120,  4.4, 21.3,  1.9, 2.8, 124.25, 'g'),
  ('tahini',                 'pantry',   595, 17.0, 21.2, 53.8, 9.3, 159.75, 'g'),
  ('yoghurt',                'dairy',     59,  3.5,  5.0,  3.3, 0.0, 53.25, 'g'),
  ('honey',                  'pantry',   304,  0.3, 82.4,  0.0, 0.2, 106.5, 'g'),
  ('cinnamon',               'pantry',   247,  4.0, 80.6,  1.2,53.1, 71, 'g'),
  ('masoor dal',             'pantry',   116,  9.0, 20.0,  0.4, 7.9, 42.6, 'g'),
  ('tempering spices',       'pantry',   300, 10.0, 50.0,  8.0,15.0, 63.9, 'g'),
  ('mozzarella',             'dairy',    280, 28.0,  3.1, 17.0, 0.0, 230.75, 'g'),
  ('pizza base',             'pantry',   249,  8.0, 50.0,  2.0, 2.5, 142, 'each'),
  ('passata',                'pantry',    32,  1.6,  6.4,  0.2, 1.5, 42.6, 'g'),
  ('basil',                  'produce',   23,  3.2,  2.7,  0.6, 1.6, 88.75, 'g'),
  ('parsley',                'produce',   36,  3.0,  6.3,  0.8, 3.3, 71, 'g'),
  ('black pepper',           'pantry',   255, 10.4, 63.9,  3.3,25.3, 71, 'g'),
  ('salt',                   'pantry',     0,  0.0,  0.0,  0.0, 0.0, 17.75, 'g'),
  ('green chilli',           'produce',   40,  2.0,  9.5,  0.2, 1.5, 53.25, 'each'),
  ('coriander',              'produce',   23,  2.1,  3.7,  0.5, 2.8, 71, 'g'),
  ('spaghetti',              'pantry',   131,  5.0, 25.0,  1.1, 1.8, 28.4, 'g'),
  ('boiled egg',             'dairy',    155, 13.0,  1.1, 11.0, 0.0, 78.1, 'each'),
  ('paprika',                'pantry',   282, 14.1, 53.9, 12.9,34.9, 63.9, 'g'),
  ('chicken thighs',         'meat',     209, 26.0,  0.0, 12.0, 0.0, 159.75, 'g'),
  ('lemon juice',            'produce',   22,  0.4,  6.9,  0.2, 0.3, 35.5, 'ml')
ON CONFLICT (name) DO UPDATE SET
  price_per_unit = EXCLUDED.price_per_unit,
  calories = EXCLUDED.calories,
  protein = EXCLUDED.protein,
  carbs = EXCLUDED.carbs,
  fat = EXCLUDED.fat;

-- =====================================================
-- Add ingredients for ALL recipes by title
-- =====================================================
DO $$
DECLARE r_id INTEGER;
BEGIN

  -- Scrambled Eggs on Toast
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Scrambled Eggs on Toast%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('eggs',2,'each'),('milk',30,'ml'),('butter',10,'g'),('bread',2,'each')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Cheesy Pasta Bake
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Cheesy Pasta Bake%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('pasta',200,'g'),('tinned chopped tomatoes',400,'g'),
      ('garlic',2,'each'),('cheese',60,'g'),('olive oil',15,'ml')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Veggie Wrap
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Veggie Wrap%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('tortilla wraps',1,'each'),('tinned beans',100,'g'),
      ('bell pepper',1,'each'),('cheese',30,'g')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Chicken Fajita Wrap
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Chicken Fajita%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('chicken breast',200,'g'),('bell pepper',1,'each'),('onion',1,'each'),
      ('tortilla wraps',2,'each'),('olive oil',15,'ml'),('cumin',5,'g')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Tomato Soup
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Tomato Soup%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('tinned chopped tomatoes',800,'g'),('onion',1,'each'),
      ('garlic',2,'each'),('olive oil',20,'ml'),('vegetable stock',300,'ml')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Chicken Fried Rice / Egg Fried Rice
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Chicken Fried Rice%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('chicken breast',200,'g'),('rice',200,'g'),
      ('eggs',2,'each'),('frozen peas',100,'g'),
      ('soy sauce',30,'ml'),('olive oil',15,'ml')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Egg Fried Rice
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Egg Fried Rice%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('rice',200,'g'),('eggs',2,'each'),('frozen peas',80,'g'),
      ('soy sauce',30,'ml'),('spring onion',2,'each'),('olive oil',15,'ml')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Veggie Pasta Primavera
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Pasta Primavera%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('pasta',200,'g'),('mixed vegetables',200,'g'),
      ('garlic',2,'each'),('olive oil',20,'ml'),('lemon',1,'each')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Chilli Bean Wrap
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Chilli Bean Wrap%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('tinned beans',200,'g'),('tortilla wraps',2,'each'),
      ('onion',1,'each'),('cumin',5,'g'),('chilli flakes',2,'g')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Veggie Omelette
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Veggie Omelette%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('eggs',3,'each'),('bell pepper',1,'each'),
      ('onion',1,'each'),('cheese',40,'g'),('butter',10,'g')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Garlic Bread
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Garlic Bread%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('bread',200,'g'),('butter',50,'g'),('garlic',3,'each')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Potato Hash
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Hash%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('potato',400,'g'),('onion',1,'each'),
      ('eggs',1,'each'),('olive oil',20,'ml')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Spicy Bean Rice Bowl
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Bean Rice%' OR title ILIKE '%Spicy Bean%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('rice',200,'g'),('tinned beans',200,'g'),
      ('bell pepper',1,'each'),('cumin',5,'g'),('chilli flakes',2,'g')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Chicken Stir Fry
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Chicken Stir Fry%' OR title ILIKE '%Stir Fry%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('chicken breast',300,'g'),('bell pepper',1,'each'),
      ('mixed veg',200,'g'),('soy sauce',30,'ml'),
      ('rice',200,'g'),('olive oil',15,'ml')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Dal Chawal / Classic Dal Takda / Lentil Dal
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Dal%' OR title ILIKE '%Lentil%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('lentils',200,'g'),('onion',1,'each'),('garlic',2,'each'),
      ('tomato',2,'each'),('cumin',5,'g'),('curry powder',8,'g'),
      ('rice',200,'g'),('olive oil',15,'ml')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Paneer Bhurji
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Paneer%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('paneer',200,'g'),('onion',1,'each'),('tomato',2,'each'),
      ('bell pepper',1,'each'),('cumin',5,'g'),
      ('chilli flakes',2,'g'),('olive oil',15,'ml')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Margherita Pizza
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Margherita%' OR title ILIKE '%Pizza%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('pizza base',1,'each'),('passata',100,'g'),
      ('mozzarella',80,'g'),('basil',10,'g'),('olive oil',10,'ml')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Veggie Buddha Bowl
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Buddha Bowl%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('quinoa',100,'g'),('chickpeas',150,'g'),('spinach',100,'g'),
      ('carrot',1,'each'),('tahini',30,'g'),('lemon',1,'each')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Rainbow Protein Salad
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Rainbow%Salad%' OR title ILIKE '%Protein Salad%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('lettuce',100,'g'),('boiled egg',2,'each'),('tinned beans',100,'g'),
      ('sweetcorn',80,'g'),('carrot',1,'each'),('yoghurt',50,'g')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Garlic Butter Pasta
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Garlic Butter Pasta%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('spaghetti',200,'g'),('butter',50,'g'),('garlic',4,'each'),
      ('parsley',15,'g'),('black pepper',2,'g')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Quick Tomato Pasta
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Tomato Pasta%' OR title ILIKE '%Quick Tomato%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('pasta',200,'g'),('tinned chopped tomatoes',400,'g'),
      ('garlic',2,'each'),('olive oil',20,'ml'),('basil',10,'g')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Overnight Oats
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Overnight Oats%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('oats',80,'g'),('milk',200,'ml'),('banana',1,'each'),
      ('honey',15,'g'),('cinnamon',2,'g')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Spicy Grilled Chicken
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Spicy Grilled Chicken%' OR title ILIKE '%Grilled Chicken%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('chicken breast',300,'g'),('paprika',8,'g'),('cumin',5,'g'),
      ('chilli flakes',3,'g'),('garlic',2,'each'),
      ('lemon juice',30,'ml'),('olive oil',20,'ml')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Cheesy Scrambled Eggs
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Cheesy Scrambled%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('eggs',3,'each'),('milk',30,'ml'),('butter',15,'g'),('cheddar cheese',40,'g')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Buttery Mash
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Mash%' OR title ILIKE '%Buttery Mash%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('potato',500,'g'),('butter',40,'g'),('milk',60,'ml')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

  -- Lemon Pea Rice
  SELECT id INTO r_id FROM recipes WHERE title ILIKE '%Lemon Pea Rice%' LIMIT 1;
  IF r_id IS NOT NULL THEN
    DELETE FROM recipe_ingredients WHERE recipe_id = r_id;
    INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
    SELECT r_id, i.id, t.qty, t.u FROM (VALUES
      ('rice',200,'g'),('frozen peas',150,'g'),('lemon',1,'each'),('olive oil',15,'ml')
    ) AS t(n,qty,u) JOIN ingredients i ON i.name=t.n;
  END IF;

END $$;
