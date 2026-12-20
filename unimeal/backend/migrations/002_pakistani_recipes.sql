-- =====================================================
-- 002_pakistani_recipes.sql
-- Adds local Pakistani recipes (SRS 4.2, DAT-6) and the ingredients they need.
-- Ingredient prices are PKR estimates and are marked as not yet verified:
-- the Data and QA Lead should replace them with dated prices collected near GIKI.
-- Cost per serving is computed from the ingredients (DAT-3).
-- Prices: per 100 g / 100 ml for weighed items, per item for 'each'.
-- =====================================================

INSERT INTO ingredients (name, category, price_per_unit, unit, price_updated_at, verified_by) VALUES
  ('onion',             'produce',  40, 'each', CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('tomato',            'produce',  35, 'each', CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('garlic',            'produce',  25, 'each', CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('green chilli',      'produce',   3, 'each', CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('eggs',              'dairy',    35, 'each', CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('potato',            'produce',  12, 'g',    CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('rice',              'pantry',   40, 'g',    CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('masoor dal',        'pantry',   45, 'g',    CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('chickpeas',         'pantry',   50, 'g',    CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('ginger',            'produce',  60, 'g',    CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('chicken thighs',    'meat',    120, 'g',    CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('spinach',           'produce',  25, 'g',    CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('cumin',             'pantry',  150, 'g',    CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('salt',              'pantry',    6, 'g',    CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('coriander',         'produce',  60, 'g',    CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('cooking oil',       'pantry',   60, 'ml',   CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('ghee',              'dairy',    90, 'g',    CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('atta',              'pantry',   14, 'g',    CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('red chilli powder', 'pantry',   80, 'g',    CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('turmeric',          'pantry',   80, 'g',    CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('garam masala',      'pantry',  160, 'g',    CURRENT_DATE, 'Seed estimate (not yet verified)'),
  ('beef mince',        'meat',    150, 'g',    CURRENT_DATE, 'Seed estimate (not yet verified)')
ON CONFLICT (name) DO NOTHING;

-- Recipes (cost_per_serving is filled in from the ingredients below)
INSERT INTO recipes (title, description, instructions, cost_per_serving, prep_time, difficulty, cuisine, servings,
                     is_vegetarian, is_vegan, is_gluten_free, is_high_protein, meal_type)
SELECT v.* FROM (VALUES
  ('Aloo Anday', 'Potato and boiled egg curry, a hostel favourite that stretches a few eggs a long way.',
   E'1. Boil the eggs for 9 minutes, peel and set aside.\n2. Fry chopped onion in oil until golden.\n3. Add chopped tomatoes, chilli powder, turmeric and salt; cook until the oil separates.\n4. Add cubed potatoes and a cup of water; simmer for 15 minutes.\n5. Add the eggs and simmer 5 more minutes.',
   0::numeric, 30, 'easy', 'Pakistani', 2, TRUE, FALSE, TRUE, TRUE, 'lunch'),
  ('Chana Masala', 'Spiced chickpea curry. Cheap, filling and fully plant-based.',
   E'1. Soak chickpeas overnight, then boil until soft (or use a pressure cooker).\n2. Fry onion, garlic and ginger in oil.\n3. Add tomatoes, chilli powder, garam masala and salt; cook into a thick masala.\n4. Stir in the chickpeas with some of their water and simmer 10 minutes.',
   0, 35, 'easy', 'Pakistani', 3, TRUE, TRUE, TRUE, TRUE, 'dinner'),
  ('Masoor Daal', 'Red lentils with a garlic and ghee tarka. Serve with rice or roti.',
   E'1. Rinse the lentils and boil with turmeric and salt for 20 minutes until soft.\n2. Fry onion and tomato, then stir into the daal.\n3. For the tarka, heat ghee, fry sliced garlic and chilli powder, and pour over the daal.\n4. Finish with chopped coriander.',
   0, 30, 'easy', 'Pakistani', 3, TRUE, FALSE, TRUE, TRUE, 'lunch'),
  ('Anda Paratha', 'Flaky whole-wheat paratha with an egg cooked into it.',
   E'1. Knead atta with water and a pinch of salt into a soft dough; rest 10 minutes.\n2. Roll out, spread ghee, fold and roll again.\n3. Cook on a hot tawa, brushing with ghee.\n4. Crack an egg on top, flip and cook until set.',
   0, 20, 'medium', 'Pakistani', 2, TRUE, FALSE, FALSE, FALSE, 'breakfast'),
  ('Chicken Karahi', 'Tomato-based chicken karahi cooked in one pan, good for sharing.',
   E'1. Heat oil and brown the chicken pieces.\n2. Add chopped tomatoes, ginger, garlic and salt; cover and cook 15 minutes.\n3. Uncover and cook on high heat until the oil separates.\n4. Add chilli powder, garam masala and slit green chillies; cook 5 more minutes.',
   0, 45, 'medium', 'Pakistani', 4, FALSE, FALSE, TRUE, TRUE, 'dinner'),
  ('Aloo Keema', 'Beef mince with potatoes in a simple masala.',
   E'1. Fry onion in oil until golden, then add garlic and ginger.\n2. Add the mince and cook until browned.\n3. Add tomatoes, chilli powder, garam masala and salt; cook into a masala.\n4. Add cubed potatoes and a little water; cover and cook 20 minutes.',
   0, 45, 'medium', 'Pakistani', 4, FALSE, FALSE, TRUE, TRUE, 'dinner'),
  ('Palak Aloo', 'Spinach and potatoes with cumin. A cheap vegan side or main.',
   E'1. Heat oil and crackle the cumin seeds.\n2. Add onion and garlic and fry until soft.\n3. Add cubed potatoes, chilli powder and salt; cook 10 minutes.\n4. Add chopped spinach and cook until wilted and the potatoes are soft.',
   0, 30, 'easy', 'Pakistani', 3, TRUE, TRUE, TRUE, FALSE, 'lunch'),
  ('Anda Bhurji', 'Spicy scrambled eggs with onion, tomato and green chilli.',
   E'1. Fry chopped onion in oil until soft.\n2. Add tomato, green chilli, turmeric and salt.\n3. Pour in beaten eggs and stir until just set.\n4. Finish with chopped coriander. Serve with paratha or bread.',
   0, 15, 'easy', 'Pakistani', 2, TRUE, FALSE, TRUE, TRUE, 'breakfast')
) AS v(title, description, instructions, cost_per_serving, prep_time, difficulty, cuisine, servings,
       is_vegetarian, is_vegan, is_gluten_free, is_high_protein, meal_type)
WHERE NOT EXISTS (SELECT 1 FROM recipes r WHERE r.title = v.title);

-- Ingredients per whole recipe (unit always matches the ingredient's own unit)
INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
SELECT r.id, i.id, t.qty, i.unit
FROM (VALUES
  ('Aloo Anday', 'potato', 300), ('Aloo Anday', 'eggs', 4), ('Aloo Anday', 'onion', 1),
  ('Aloo Anday', 'tomato', 2), ('Aloo Anday', 'cooking oil', 30), ('Aloo Anday', 'red chilli powder', 5),
  ('Aloo Anday', 'turmeric', 3), ('Aloo Anday', 'salt', 5),

  ('Chana Masala', 'chickpeas', 250), ('Chana Masala', 'onion', 1), ('Chana Masala', 'tomato', 2),
  ('Chana Masala', 'garlic', 1), ('Chana Masala', 'ginger', 10), ('Chana Masala', 'cooking oil', 30),
  ('Chana Masala', 'garam masala', 5), ('Chana Masala', 'red chilli powder', 5), ('Chana Masala', 'salt', 5),

  ('Masoor Daal', 'masoor dal', 200), ('Masoor Daal', 'onion', 1), ('Masoor Daal', 'tomato', 1),
  ('Masoor Daal', 'garlic', 1), ('Masoor Daal', 'turmeric', 3), ('Masoor Daal', 'red chilli powder', 5),
  ('Masoor Daal', 'ghee', 20), ('Masoor Daal', 'salt', 5), ('Masoor Daal', 'coriander', 10),

  ('Anda Paratha', 'atta', 200), ('Anda Paratha', 'ghee', 40), ('Anda Paratha', 'eggs', 2),
  ('Anda Paratha', 'salt', 2),

  ('Chicken Karahi', 'chicken thighs', 500), ('Chicken Karahi', 'tomato', 4), ('Chicken Karahi', 'ginger', 20),
  ('Chicken Karahi', 'garlic', 1), ('Chicken Karahi', 'green chilli', 3), ('Chicken Karahi', 'cooking oil', 60),
  ('Chicken Karahi', 'red chilli powder', 5), ('Chicken Karahi', 'garam masala', 5), ('Chicken Karahi', 'salt', 6),

  ('Aloo Keema', 'beef mince', 400), ('Aloo Keema', 'potato', 300), ('Aloo Keema', 'onion', 1),
  ('Aloo Keema', 'tomato', 2), ('Aloo Keema', 'garlic', 1), ('Aloo Keema', 'ginger', 10),
  ('Aloo Keema', 'cooking oil', 40), ('Aloo Keema', 'garam masala', 5), ('Aloo Keema', 'red chilli powder', 5),
  ('Aloo Keema', 'salt', 5),

  ('Palak Aloo', 'spinach', 400), ('Palak Aloo', 'potato', 300), ('Palak Aloo', 'onion', 1),
  ('Palak Aloo', 'garlic', 1), ('Palak Aloo', 'cooking oil', 30), ('Palak Aloo', 'cumin', 3),
  ('Palak Aloo', 'red chilli powder', 3), ('Palak Aloo', 'salt', 4),

  ('Anda Bhurji', 'eggs', 4), ('Anda Bhurji', 'onion', 1), ('Anda Bhurji', 'tomato', 1),
  ('Anda Bhurji', 'green chilli', 2), ('Anda Bhurji', 'cooking oil', 15), ('Anda Bhurji', 'turmeric', 1),
  ('Anda Bhurji', 'salt', 2), ('Anda Bhurji', 'coriander', 5)
) AS t(recipe_title, ingredient_name, qty)
JOIN recipes r     ON r.title = t.recipe_title
JOIN ingredients i ON i.name  = t.ingredient_name
ON CONFLICT (recipe_id, ingredient_id) DO NOTHING;

-- DAT-3: cost per serving from ingredient quantities and unit prices
UPDATE recipes r
   SET cost_per_serving = c.per_serving
  FROM (
    SELECT ri.recipe_id,
           ROUND(SUM(CASE WHEN i.unit = 'each' THEN ri.quantity * i.price_per_unit
                          ELSE ri.quantity / 100.0 * i.price_per_unit END)
                 / NULLIF(MAX(rec.servings), 0)) AS per_serving
      FROM recipe_ingredients ri
      JOIN ingredients i ON i.id = ri.ingredient_id
      JOIN recipes rec   ON rec.id = ri.recipe_id
     WHERE rec.cuisine = 'Pakistani'
       AND rec.title IN ('Aloo Anday', 'Chana Masala', 'Masoor Daal', 'Anda Paratha',
                         'Chicken Karahi', 'Aloo Keema', 'Palak Aloo', 'Anda Bhurji')
     GROUP BY ri.recipe_id
  ) c
 WHERE r.id = c.recipe_id;
