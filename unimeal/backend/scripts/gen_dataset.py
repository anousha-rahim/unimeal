#!/usr/bin/env python3
"""Generates backend/migrations/006_local_dataset.sql (DAT-6).
Usage: python3 backend/scripts/gen_dataset.py backend/migrations/006_local_dataset.sql

All prices are PKR estimates for the GIKI / Swabi area, late 2026, NOT verified:
they are stored with verified_by = 'Seed estimate (not yet verified)' so the
data maintainers can confirm or replace them on the Prices screen.
Prices: per 100 g / 100 ml for weighed items, per item for 'each'.
Nutrition: per 100 g, rough public-reference values (estimates).
"""
import sys

SEED = "Seed estimate (not yet verified)"

# --- 1. Re-estimate existing seed prices at local levels -------------------
# (name: price). Only rows still marked as seed estimates are changed.
REPRICE = {
    # produce
    "onion": 25, "tomato": 20, "garlic": 30, "green chilli": 2, "potato": 10,
    "ginger": 60, "spinach": 12, "coriander": 30, "lemon": 15, "carrot": 12,
    "spring onion": 8, "bell pepper": 50, "banana": 20, "lettuce": 40,
    "basil": 150, "parsley": 80, "lemon juice": 30, "sweetcorn": 90,
    # dairy & eggs
    "eggs": 32, "boiled egg": 32, "milk": 22, "yoghurt": 28, "butter": 260,
    "paneer": 180, "cheese": 280, "cheddar cheese": 300, "mozzarella": 300,
    "ghee": 60,
    # meat & fish
    "chicken thighs": 80, "chicken breast": 110, "beef mince": 130, "tinned tuna": 300,
    # pantry
    "rice": 32, "masoor dal": 36, "chickpeas": 32, "lentils": 40, "atta": 13,
    "salt": 6, "cooking oil": 55, "olive oil": 350, "cumin": 200,
    "red chilli powder": 150, "turmeric": 100, "garam masala": 250,
    "black pepper": 300, "cinnamon": 250, "paprika": 300, "chilli flakes": 150,
    "curry powder": 150, "tempering spices": 200, "bread": 50, "naan bread": 35,
    "tomato puree": 70, "pasta": 60, "spaghetti": 60, "pizza base": 150,
    "tortilla wraps": 60, "oats": 100, "quinoa": 400, "tahini": 350,
    "mayo": 110, "soy sauce": 60, "coconut milk": 120, "passata": 90,
    "tinned beans": 80, "tinned chopped tomatoes": 80, "vegetable stock": 5,
    "honey": 250, "peanut butter": 150,
    # frozen
    "frozen peas": 55, "mixed vegetables": 60, "mixed veg": 60,
}

# --- 2. New ingredients ----------------------------------------------------
# name, category, unit, price, kcal, protein, carbs, fat, fibre (per 100 g)
NEW_INGREDIENTS = [
    # produce
    ("cauliflower", "produce", "each", 120, 25, 1.9, 5.0, 0.3, 2.0),
    ("cabbage", "produce", "each", 100, 25, 1.3, 5.8, 0.1, 2.5),
    ("okra", "produce", "g", 30, 33, 1.9, 7.5, 0.2, 3.2),
    ("aubergine", "produce", "g", 20, 25, 1.0, 5.9, 0.2, 3.0),
    ("bottle gourd", "produce", "each", 80, 14, 0.6, 3.4, 0.0, 0.5),
    ("pumpkin", "produce", "g", 15, 26, 1.0, 6.5, 0.1, 0.5),
    ("bitter gourd", "produce", "g", 25, 17, 1.0, 3.7, 0.2, 2.8),
    ("turnip", "produce", "g", 12, 28, 0.9, 6.4, 0.1, 1.8),
    ("radish", "produce", "g", 10, 16, 0.7, 3.4, 0.1, 1.6),
    ("cucumber", "produce", "each", 20, 15, 0.7, 3.6, 0.1, 0.5),
    ("fenugreek leaves", "produce", "g", 30, 49, 4.4, 6.0, 0.9, 1.1),
    ("mustard greens", "produce", "g", 15, 27, 2.9, 4.7, 0.4, 3.2),
    ("mint", "produce", "g", 40, 44, 3.3, 8.4, 0.7, 6.8),
    ("green peas", "produce", "g", 30, 81, 5.4, 14.5, 0.4, 5.1),
    ("mushrooms", "produce", "g", 100, 22, 3.1, 3.3, 0.3, 1.0),
    ("sweet potato", "produce", "g", 20, 86, 1.6, 20.1, 0.1, 3.0),
    ("taro root", "produce", "g", 30, 112, 1.5, 26.5, 0.2, 4.1),
    ("round gourd", "produce", "g", 25, 21, 1.4, 3.4, 0.2, 1.0),
    ("apple", "produce", "each", 50, 52, 0.3, 13.8, 0.2, 2.4),
    ("guava", "produce", "each", 25, 68, 2.6, 14.3, 1.0, 5.4),
    ("orange", "produce", "each", 25, 47, 0.9, 11.8, 0.1, 2.4),
    ("green beans", "produce", "g", 30, 31, 1.8, 7.0, 0.2, 2.7),
    # pulses & grains
    ("moong dal", "pantry", "g", 40, 347, 24.0, 63.0, 1.2, 16.3),
    ("mash dal", "pantry", "g", 50, 341, 25.0, 59.0, 1.6, 18.3),
    ("chana dal", "pantry", "g", 32, 360, 22.0, 61.0, 5.0, 17.0),
    ("red kidney beans", "pantry", "g", 55, 333, 24.0, 60.0, 0.8, 25.0),
    ("black chickpeas", "pantry", "g", 30, 364, 19.0, 61.0, 6.0, 17.0),
    ("white lobia", "pantry", "g", 45, 336, 23.5, 60.0, 1.3, 10.6),
    ("sella rice", "pantry", "g", 30, 360, 7.0, 80.0, 0.6, 1.0),
    ("besan", "pantry", "g", 35, 387, 22.0, 58.0, 6.7, 10.8),
    ("maida", "pantry", "g", 16, 364, 10.3, 76.3, 1.0, 2.7),
    ("suji", "pantry", "g", 20, 360, 12.7, 72.8, 1.1, 3.9),
    ("makai atta", "pantry", "g", 18, 361, 6.9, 76.9, 3.9, 7.3),
    ("vermicelli", "pantry", "g", 50, 356, 12.0, 74.0, 1.5, 2.5),
    ("macaroni", "pantry", "g", 50, 371, 13.0, 75.0, 1.5, 3.2),
    ("instant noodles", "pantry", "each", 60, 450, 9.0, 60.0, 19.0, 2.5),
    ("bun", "pantry", "each", 25, 280, 8.0, 50.0, 5.0, 2.0),
    ("dried dates", "pantry", "g", 100, 282, 2.5, 75.0, 0.4, 8.0),
    # sugar, tea & baking
    ("sugar", "pantry", "g", 17, 387, 0.0, 100.0, 0.0, 0.0),
    ("jaggery", "pantry", "g", 30, 383, 0.4, 98.0, 0.1, 0.0),
    ("tea leaves", "pantry", "g", 180, 1, 0.0, 0.3, 0.0, 0.0),
    ("corn flour", "pantry", "g", 40, 381, 0.3, 91.0, 0.1, 0.9),
    ("baking soda", "pantry", "g", 40, 0, 0.0, 0.0, 0.0, 0.0),
    ("custard powder", "pantry", "g", 150, 355, 0.5, 88.0, 0.1, 0.5),
    # spices & condiments
    ("coriander powder", "pantry", "g", 120, 298, 12.4, 55.0, 17.8, 41.9),
    ("cumin seeds", "pantry", "g", 200, 375, 17.8, 44.2, 22.3, 10.5),
    ("green cardamom", "pantry", "g", 900, 311, 10.8, 68.5, 6.7, 28.0),
    ("cloves", "pantry", "g", 600, 274, 6.0, 65.5, 13.0, 33.9),
    ("bay leaves", "pantry", "g", 300, 313, 7.6, 75.0, 8.4, 26.3),
    ("nigella seeds", "pantry", "g", 150, 345, 16.0, 50.0, 22.0, 10.0),
    ("carom seeds", "pantry", "g", 150, 305, 16.0, 43.0, 25.0, 39.0),
    ("fennel seeds", "pantry", "g", 120, 345, 15.8, 52.3, 14.9, 39.8),
    ("mustard seeds", "pantry", "g", 100, 508, 26.1, 28.1, 36.2, 12.2),
    ("whole red chillies", "pantry", "g", 150, 318, 12.0, 56.6, 17.3, 27.2),
    ("dried fenugreek", "pantry", "g", 300, 323, 23.0, 58.0, 6.4, 24.6),
    ("chaat masala", "pantry", "g", 250, 300, 10.0, 50.0, 5.0, 15.0),
    ("biryani masala", "pantry", "each", 140, 300, 10.0, 50.0, 10.0, 15.0),
    ("nihari masala", "pantry", "each", 140, 300, 10.0, 50.0, 10.0, 15.0),
    ("tamarind", "pantry", "g", 60, 239, 2.8, 62.5, 0.6, 5.1),
    ("dried plums", "pantry", "g", 150, 240, 2.2, 63.9, 0.4, 7.1),
    ("vinegar", "pantry", "ml", 15, 18, 0.0, 0.0, 0.0, 0.0),
    ("ketchup", "pantry", "g", 45, 112, 1.0, 26.0, 0.1, 0.3),
    ("chilli sauce", "pantry", "ml", 50, 90, 1.0, 20.0, 0.5, 1.0),
    ("mixed pickle", "pantry", "g", 60, 150, 1.5, 8.0, 12.0, 3.0),
    ("ginger garlic paste", "pantry", "g", 70, 90, 3.0, 18.0, 0.5, 2.0),
    ("chicken stock cube", "pantry", "each", 25, 250, 10.0, 25.0, 12.0, 0.0),
    # nuts & dried fruit
    ("almonds", "pantry", "g", 350, 579, 21.2, 21.6, 49.9, 12.5),
    ("raisins", "pantry", "g", 180, 299, 3.1, 79.2, 0.5, 3.7),
    ("peanuts", "pantry", "g", 120, 567, 25.8, 16.1, 49.2, 8.5),
    ("desiccated coconut", "pantry", "g", 150, 660, 6.9, 23.7, 64.5, 16.3),
    # dairy
    ("cream", "dairy", "ml", 90, 340, 2.1, 2.8, 36.0, 0.0),
    ("khoya", "dairy", "g", 160, 421, 14.6, 20.5, 31.2, 0.0),
    # meat & fish
    ("chicken bone-in", "meat", "g", 75, 215, 18.6, 0.0, 15.1, 0.0),
    ("chicken mince", "meat", "g", 110, 143, 17.4, 0.0, 8.1, 0.0),
    ("chicken liver", "meat", "g", 60, 119, 16.9, 0.7, 4.8, 0.0),
    ("beef bone-in", "meat", "g", 130, 250, 26.0, 0.0, 15.0, 0.0),
    ("beef boneless", "meat", "g", 160, 217, 26.1, 0.0, 11.8, 0.0),
    ("mutton", "meat", "g", 280, 294, 25.0, 0.0, 21.0, 0.0),
    ("fish fillet", "meat", "g", 150, 105, 20.0, 0.0, 2.5, 0.0),
    # frozen & ready
    ("frozen paratha", "frozen", "each", 40, 326, 6.5, 40.0, 15.5, 2.0),
    ("frozen shami kebab", "frozen", "each", 45, 200, 12.0, 15.0, 10.0, 3.0),
    ("frozen samosa", "frozen", "each", 25, 262, 4.5, 30.0, 14.0, 2.5),
    # other
    ("chickpea flour papdi", "other", "g", 80, 500, 8.0, 55.0, 27.0, 4.0),
    ("rose syrup", "other", "ml", 60, 290, 0.0, 72.0, 0.0, 0.0),
    ("tea masala", "other", "g", 400, 300, 6.0, 60.0, 5.0, 20.0),
]

# --- 3. New Pakistani recipes ----------------------------------------------
# title, description, steps, prep_time, difficulty, servings,
# vegetarian, vegan, gluten_free, high_protein, meal_type, [(ingredient, qty)]
R = []
def rec(title, desc, steps, time, diff, serves, veg, vegan, gf, hp, meal, ings):
    R.append((title, desc, steps, time, diff, serves, veg, vegan, gf, hp, meal, ings))

BASE = [("onion", 1), ("tomato", 2), ("cooking oil", 30), ("salt", 5), ("red chilli powder", 4), ("turmeric", 2)]

# Daals and pulses
rec("Daal Chawal", "Yellow masoor daal over plain rice: the cheapest complete meal in any hostel.",
    ["Boil the daal with turmeric and salt until soft, about 20 minutes.", "Cook the rice separately with a pinch of salt.",
     "Fry onion and tomato with chilli powder and stir into the daal.", "Finish with a cumin and garlic tarka and serve over the rice."],
    40, "easy", 3, True, True, True, True, "lunch",
    [("masoor dal", 200), ("rice", 250), ("onion", 1), ("tomato", 1), ("garlic", 1), ("cumin seeds", 3), ("cooking oil", 30), ("turmeric", 2), ("red chilli powder", 4), ("salt", 6)])
rec("Moong Daal", "Light, quick yellow moong daal with a garlic tarka.",
    ["Rinse the daal and boil with turmeric and salt for 15 minutes.", "Fry chopped onion and tomato with chilli powder.",
     "Stir the masala into the daal and simmer 5 minutes.", "Pour over a tarka of oil, cumin seeds and sliced garlic."],
    25, "easy", 3, True, True, True, True, "lunch",
    [("moong dal", 200), ("onion", 1), ("tomato", 1), ("garlic", 1), ("cumin seeds", 3), ("cooking oil", 30), ("turmeric", 2), ("red chilli powder", 4), ("salt", 5), ("coriander", 5)])
rec("Daal Mash", "Dry-style white lentils, Lahori dhaba style, with ginger and green chilli.",
    ["Soak the mash daal for 1 hour, then boil until just tender (not mushy).", "Fry onion, ginger and green chilli in oil.",
     "Add the daal, chilli powder and salt; stir-fry on low heat for 5 minutes.", "Top with sliced ginger and coriander."],
    50, "medium", 3, True, True, True, True, "dinner",
    [("mash dal", 200), ("onion", 1), ("ginger", 15), ("green chilli", 3), ("cooking oil", 40), ("red chilli powder", 4), ("salt", 5), ("coriander", 5)])
rec("Chana Daal", "Split chickpea daal cooked thick, good with roti.",
    ["Soak the chana daal for 30 minutes and boil until soft.", "Fry onion, garlic and tomato with the spices.",
     "Add the daal and a little water; simmer 10 minutes.", "Finish with garam masala and coriander."],
    45, "easy", 3, True, True, True, True, "dinner",
    [("chana dal", 200), ("onion", 1), ("tomato", 2), ("garlic", 1), ("cooking oil", 30), ("turmeric", 2), ("red chilli powder", 4), ("garam masala", 2), ("salt", 5), ("coriander", 5)])
rec("Daal Gosht", "Chana daal slow-cooked with beef: a filling dinner that feeds four.",
    ["Brown the beef with onion, ginger garlic paste and spices.", "Add water and cook covered until the beef is tender, about 1 hour.",
     "Add soaked chana daal and cook until soft.", "Finish with garam masala, green chillies and coriander."],
    90, "medium", 4, False, False, True, True, "dinner",
    [("beef bone-in", 500), ("chana dal", 200), ("onion", 2), ("tomato", 2), ("ginger garlic paste", 20), ("cooking oil", 50), ("red chilli powder", 6), ("turmeric", 2), ("garam masala", 3), ("salt", 8), ("green chilli", 3)])
rec("Lobia Masala", "White lobia beans in a tomato masala. High protein, very cheap.",
    ["Soak the lobia overnight and boil until soft.", "Fry onion, garlic and tomatoes into a masala with the spices.",
     "Add the beans with some cooking water and simmer 15 minutes.", "Finish with garam masala and coriander."],
    45, "easy", 3, True, True, True, True, "lunch",
    [("white lobia", 200), ("onion", 1), ("tomato", 2), ("garlic", 1), ("cooking oil", 30), ("red chilli powder", 4), ("turmeric", 2), ("garam masala", 2), ("salt", 5), ("coriander", 5)])
rec("Rajma Chawal", "Red kidney beans in a thick gravy, served over rice.",
    ["Soak the rajma overnight and boil until completely soft.", "Fry onion, ginger garlic paste and tomatoes with the spices.",
     "Add the beans and simmer 20 minutes, mashing a few to thicken.", "Serve over boiled rice."],
    60, "easy", 3, True, True, True, True, "dinner",
    [("red kidney beans", 200), ("rice", 250), ("onion", 1), ("tomato", 2), ("ginger garlic paste", 10), ("cooking oil", 30), ("red chilli powder", 4), ("coriander powder", 4), ("garam masala", 2), ("salt", 6)])
rec("Kala Chana", "Black chickpea curry, a classic cheap protein.",
    ["Soak the chickpeas overnight and boil until soft.", "Fry onion and tomato with ginger garlic paste and spices.",
     "Add the chickpeas and their water; simmer 15 minutes.", "Finish with chaat masala and lemon."],
    50, "easy", 3, True, True, True, True, "lunch",
    [("black chickpeas", 200), ("onion", 1), ("tomato", 2), ("ginger garlic paste", 10), ("cooking oil", 30), ("red chilli powder", 4), ("coriander powder", 4), ("chaat masala", 3), ("salt", 5), ("lemon", 1)])
rec("Khichri", "Rice and moong daal cooked together. Easy on the stomach and the wallet.",
    ["Rinse rice and moong daal together and soak 20 minutes.", "Fry cumin seeds and onion in ghee.",
     "Add the rice, daal, turmeric, salt and 4 cups of water.", "Cover and cook on low heat until soft, about 20 minutes. Serve with yoghurt."],
    35, "easy", 3, True, False, True, False, "dinner",
    [("rice", 150), ("moong dal", 100), ("onion", 1), ("cumin seeds", 3), ("ghee", 25), ("turmeric", 2), ("salt", 5), ("yoghurt", 150)])

# Vegetables
rec("Aloo Gobi", "Cauliflower and potatoes with cumin and turmeric.",
    ["Heat oil and crackle the cumin seeds.", "Add onion, then the potatoes and cauliflower florets.",
     "Add turmeric, chilli powder and salt; cover and cook on low heat 15 minutes.", "Add tomatoes and cook uncovered until dry. Finish with coriander."],
    30, "easy", 3, True, True, True, False, "lunch",
    [("cauliflower", 1), ("potato", 300), ("onion", 1), ("tomato", 1), ("cumin seeds", 3), ("cooking oil", 40), ("turmeric", 2), ("red chilli powder", 4), ("salt", 5), ("coriander", 5)])
rec("Bhindi Masala", "Okra stir-fried with onion and tomato until crisp at the edges.",
    ["Wash and fully dry the okra, then cut into pieces.", "Fry the okra in oil until no longer sticky; set aside.",
     "Fry onion and tomato with the spices.", "Add the okra back and cook 5 minutes."],
    30, "easy", 2, True, True, True, False, "lunch",
    [("okra", 400), ("onion", 1), ("tomato", 1), ("cooking oil", 40), ("turmeric", 2), ("red chilli powder", 4), ("coriander powder", 3), ("salt", 4)])
rec("Baingan Bharta", "Smoky mashed aubergine cooked with onion and tomato.",
    ["Roast the aubergine over a flame or on a tawa until the skin is charred.", "Peel and mash the flesh.",
     "Fry onion, garlic, green chilli and tomato with the spices.", "Add the aubergine and cook 10 minutes."],
    35, "easy", 2, True, True, True, False, "dinner",
    [("aubergine", 500), ("onion", 1), ("tomato", 2), ("garlic", 1), ("green chilli", 2), ("cooking oil", 30), ("red chilli powder", 3), ("salt", 4), ("coriander", 5)])
rec("Aloo Matar", "Potatoes and peas in a light tomato gravy.",
    ["Fry onion with ginger garlic paste.", "Add tomatoes and spices and cook into a masala.",
     "Add cubed potatoes, peas and a cup of water.", "Cover and cook until the potatoes are soft, about 15 minutes."],
    30, "easy", 3, True, True, True, False, "dinner",
    [("potato", 400), ("green peas", 200), ("onion", 1), ("tomato", 2), ("ginger garlic paste", 10), ("cooking oil", 30), ("turmeric", 2), ("red chilli powder", 4), ("salt", 5), ("garam masala", 2)])
rec("Aloo Baingan", "Potato and aubergine curry, soft and lightly spiced.",
    ["Fry onion until golden.", "Add tomatoes and the spices and cook into a masala.",
     "Add cubed potatoes and aubergine and a splash of water.", "Cover and cook 20 minutes until soft."],
    35, "easy", 3, True, True, True, False, "lunch",
    [("potato", 250), ("aubergine", 300)] + BASE)
rec("Kaddu ki Sabzi", "Sweet-and-sour pumpkin with nigella seeds, tamarind and a little sugar.",
    ["Heat oil and fry onion and nigella seeds.", "Add cubed pumpkin, turmeric, chilli powder and salt.",
     "Cover and cook until the pumpkin is soft, about 15 minutes.", "Mash lightly and add a pinch of sugar and tamarind."],
    25, "easy", 3, True, True, True, False, "lunch",
    [("pumpkin", 500), ("onion", 1), ("nigella seeds", 2), ("cooking oil", 30), ("turmeric", 2), ("red chilli powder", 3), ("sugar", 5), ("tamarind", 10), ("salt", 4)])
rec("Lauki ki Sabzi", "Bottle gourd with tomato. One of the cheapest vegetables at the market.",
    ["Peel the bottle gourd and cut into cubes.", "Fry onion and tomato with the spices.",
     "Add the gourd, cover and cook in its own water for 15 minutes.", "Finish with green chilli and coriander."],
    30, "easy", 3, True, True, True, False, "dinner",
    [("bottle gourd", 1), ("green chilli", 2), ("coriander", 5)] + BASE)
rec("Mix Sabzi", "Mixed seasonal vegetables cooked together. Uses up what is left.",
    ["Fry onion with cumin seeds.", "Add potatoes, carrots, peas and cauliflower with the spices.",
     "Cover and cook on low heat 20 minutes.", "Add tomatoes and cook until dry."],
    35, "easy", 4, True, True, True, False, "dinner",
    [("potato", 200), ("carrot", 2), ("green peas", 150), ("cauliflower", 1), ("cumin seeds", 3)] + BASE)
rec("Sarson ka Saag with Makki Roti", "Mustard greens and spinach cooked down with butter, with corn roti.",
    ["Boil the mustard greens and spinach with green chilli until very soft, then blend coarsely.",
     "Stir in a spoon of makai atta and cook 10 minutes.", "Fry garlic and onion in ghee and pour over.",
     "Knead makai atta with warm water, pat into rotis and cook on a tawa."],
    75, "medium", 3, True, False, True, False, "dinner",
    [("mustard greens", 500), ("spinach", 200), ("green chilli", 3), ("garlic", 1), ("onion", 1), ("ghee", 40), ("makai atta", 300), ("salt", 6), ("butter", 20)])
rec("Aloo Methi", "Potatoes with fresh fenugreek leaves.",
    ["Heat oil and fry cumin seeds and garlic.", "Add cubed potatoes, turmeric, chilli and salt.",
     "Cover and cook 10 minutes.", "Add chopped fenugreek leaves and cook until wilted and the potatoes are soft."],
    30, "easy", 3, True, True, True, False, "lunch",
    [("potato", 400), ("fenugreek leaves", 150), ("garlic", 1), ("cumin seeds", 3), ("cooking oil", 30), ("turmeric", 2), ("red chilli powder", 3), ("salt", 5)])
rec("Palak Paneer", "Paneer cubes in a smooth spinach gravy.",
    ["Blanch the spinach and blend into a puree.", "Fry onion, ginger garlic paste and tomato with the spices.",
     "Add the spinach and simmer 5 minutes.", "Add cubed paneer and a splash of cream."],
    35, "medium", 3, True, False, True, True, "dinner",
    [("spinach", 400), ("paneer", 200), ("onion", 1), ("tomato", 1), ("ginger garlic paste", 10), ("cooking oil", 30), ("garam masala", 2), ("salt", 5), ("cream", 30)])
rec("Matar Paneer", "Paneer and peas in a tomato and onion gravy.",
    ["Fry onion with ginger garlic paste until golden.", "Add tomatoes and spices and cook until the oil separates.",
     "Add peas and a cup of water; cook 10 minutes.", "Add paneer cubes and simmer 5 minutes."],
    35, "medium", 3, True, False, True, True, "dinner",
    [("paneer", 200), ("green peas", 200), ("onion", 1), ("tomato", 2), ("ginger garlic paste", 10), ("cooking oil", 30), ("turmeric", 2), ("red chilli powder", 4), ("garam masala", 2), ("salt", 5)])

# Chicken
rec("Chicken Biryani", "Layered spiced chicken and rice: the weekend favourite.",
    ["Marinate chicken in yoghurt, ginger garlic paste and biryani masala for 30 minutes.", "Fry sliced onions until golden; add tomatoes and the chicken and cook until done.",
     "Boil the rice until three-quarters cooked and drain.", "Layer rice over the chicken, add mint and green chillies, cover tightly and steam 15 minutes."],
    75, "medium", 4, False, False, True, True, "dinner",
    [("chicken bone-in", 600), ("sella rice", 500), ("onion", 2), ("tomato", 2), ("yoghurt", 150), ("ginger garlic paste", 20), ("biryani masala", 1), ("cooking oil", 80), ("mint", 10), ("green chilli", 4), ("salt", 8)])
rec("Yakhni Pulao", "Chicken pulao cooked in its own stock with whole spices.",
    ["Boil the chicken with onion, garlic, ginger and whole spices to make a yakhni (stock).", "Strain the stock and keep the chicken.",
     "Fry sliced onion in oil, add the chicken, then the soaked rice and the stock.", "Cook until the water dries, then steam on low heat for 10 minutes."],
    70, "medium", 4, False, False, True, True, "dinner",
    [("chicken bone-in", 600), ("sella rice", 500), ("onion", 2), ("ginger garlic paste", 20), ("cumin seeds", 4), ("cloves", 2), ("green cardamom", 2), ("bay leaves", 1), ("black pepper", 3), ("cooking oil", 60), ("salt", 8)])
rec("Chicken Qorma", "Mild, rich chicken in a yoghurt and fried-onion gravy.",
    ["Fry sliced onions until deep brown, then blend with the yoghurt.", "Brown the chicken in oil with whole spices and ginger garlic paste.",
     "Add the onion-yoghurt paste and spices and cook covered 20 minutes.", "Finish with garam masala and a little kewra if you have it."],
    60, "medium", 4, False, False, True, True, "dinner",
    [("chicken bone-in", 750), ("onion", 3), ("yoghurt", 200), ("ginger garlic paste", 20), ("cooking oil", 80), ("red chilli powder", 5), ("coriander powder", 5), ("green cardamom", 2), ("garam masala", 3), ("salt", 8)])
rec("Chicken Handi", "Boneless chicken in a creamy tomato gravy, cooked in one pot.",
    ["Fry onion and ginger garlic paste, then add tomatoes and spices.", "Add boneless chicken and cook until done.",
     "Stir in yoghurt and cream and simmer 5 minutes.", "Finish with green chillies, ginger strips and coriander."],
    40, "medium", 3, False, False, True, True, "dinner",
    [("chicken breast", 500), ("onion", 1), ("tomato", 3), ("ginger garlic paste", 15), ("yoghurt", 100), ("cream", 50), ("cooking oil", 50), ("red chilli powder", 4), ("garam masala", 2), ("salt", 6), ("green chilli", 3)])
rec("Chicken Jalfrezi", "Chicken stir-fried with capsicum, onion and tomato in a tangy sauce.",
    ["Fry boneless chicken strips in oil until sealed.", "Add ginger garlic paste, spices and tomato puree.",
     "Add sliced capsicum, onion and tomato and stir-fry 5 minutes.", "Add a splash of vinegar and chilli sauce."],
    30, "easy", 3, False, False, True, True, "dinner",
    [("chicken breast", 450), ("bell pepper", 2), ("onion", 1), ("tomato", 2), ("ginger garlic paste", 10), ("tomato puree", 40), ("vinegar", 10), ("chilli sauce", 15), ("cooking oil", 40), ("red chilli powder", 3), ("salt", 5)])
rec("Tawa Chicken Tikka", "Yoghurt-marinated chicken pieces cooked on a tawa. No oven needed.",
    ["Mix yoghurt, ginger garlic paste, chilli powder, lemon juice and salt.", "Marinate the chicken for at least 30 minutes.",
     "Cook on a hot tawa with a little oil, turning, until charred and cooked through.", "Serve with onion rings and mint raita."],
    45, "easy", 3, False, False, True, True, "dinner",
    [("chicken bone-in", 600), ("yoghurt", 150), ("ginger garlic paste", 15), ("red chilli powder", 6), ("lemon", 1), ("cooking oil", 30), ("chaat masala", 3), ("salt", 6), ("onion", 1)])
rec("Aloo Chicken Shorba", "Thin chicken and potato salan, the everyday home curry.",
    ["Fry onion until golden, add ginger garlic paste and the chicken.", "Add tomatoes and spices and cook until the oil separates.",
     "Add potatoes and 3 cups of water.", "Simmer 20 minutes until the potatoes are soft. Finish with garam masala."],
    45, "easy", 4, False, False, True, True, "dinner",
    [("chicken bone-in", 500), ("potato", 300), ("ginger garlic paste", 15), ("garam masala", 2)] + BASE)
rec("Chicken Matar Pulao", "One-pot chicken and peas rice: fewer steps than biryani.",
    ["Fry onion, add chicken and ginger garlic paste.", "Add tomatoes, spices and peas; cook 10 minutes.",
     "Add soaked rice and water (1.5 times the rice).", "Cook until the water dries, then steam 10 minutes."],
    45, "easy", 4, False, False, True, True, "dinner",
    [("chicken bone-in", 500), ("rice", 400), ("green peas", 150), ("ginger garlic paste", 15), ("garam masala", 3)] + BASE)

# Beef, mutton, liver, fish
rec("Nihari", "Slow-cooked beef in a spiced, thickened gravy. A Sunday project.",
    ["Brown the beef in oil with ginger garlic paste.", "Add the nihari masala and plenty of water; cook on low heat for 3 hours.",
     "Thicken with atta mixed in water and simmer 15 minutes.", "Serve with ginger strips, green chillies, lemon and naan."],
    210, "hard", 4, False, False, False, True, "dinner",
    [("beef bone-in", 700), ("nihari masala", 1), ("ginger garlic paste", 20), ("atta", 40), ("cooking oil", 80), ("ginger", 20), ("green chilli", 3), ("lemon", 1), ("salt", 6)])
rec("Aloo Gosht", "Beef and potato curry.",
    ["Brown the beef with onion and ginger garlic paste.", "Add tomatoes and spices; cook until the oil separates.",
     "Add water and cook covered until the beef is tender, about 1 hour.", "Add potatoes and cook 20 minutes more."],
    90, "medium", 4, False, False, True, True, "dinner",
    [("beef bone-in", 500), ("potato", 400), ("ginger garlic paste", 15), ("garam masala", 3)] + BASE)
rec("Keema Matar", "Beef mince with peas, quick enough for a weeknight.",
    ["Fry onion until golden, add ginger garlic paste.", "Add the mince and cook until browned.",
     "Add tomatoes and spices; cook into a masala.", "Add peas, cover and cook 10 minutes."],
    35, "easy", 3, False, False, True, True, "dinner",
    [("beef mince", 400), ("green peas", 200), ("ginger garlic paste", 10), ("garam masala", 2)] + BASE)
rec("Shami Kebab", "Beef and chana daal patties. Make a batch and freeze them.",
    ["Boil the beef with chana daal, garlic, ginger and whole spices until dry.", "Grind into a smooth mixture.",
     "Mix in chopped onion, green chilli, mint and an egg.", "Shape into patties and shallow-fry until golden."],
    90, "medium", 4, False, False, True, True, "lunch",
    [("beef boneless", 400), ("chana dal", 100), ("garlic", 1), ("ginger", 15), ("onion", 1), ("green chilli", 3), ("mint", 5), ("eggs", 1), ("cooking oil", 60), ("garam masala", 3), ("salt", 6)])
rec("Chapli Kabab", "Peshawari-style flat mince kababs with tomato and coriander.",
    ["Mix the mince with chopped onion, tomato, green chilli, coriander and crushed spices.", "Add a beaten egg and a spoon of makai atta to bind.",
     "Flatten into large thin patties.", "Shallow-fry in oil until crisp on both sides."],
    35, "medium", 4, False, False, True, True, "dinner",
    [("beef mince", 500), ("onion", 1), ("tomato", 2), ("green chilli", 3), ("coriander", 10), ("eggs", 1), ("makai atta", 20), ("coriander powder", 5), ("chilli flakes", 4), ("cooking oil", 60), ("salt", 6)])
rec("Kabuli Pulao", "Afghan-style beef pulao with carrots and raisins, popular across KP.",
    ["Cook the beef with onion and water until tender; keep the stock.", "Fry julienned carrots and raisins in a little oil with sugar; set aside.",
     "Add soaked rice to the beef and stock; cook until dry.", "Top with the carrots and raisins and steam 10 minutes."],
    90, "medium", 4, False, False, True, True, "dinner",
    [("beef boneless", 500), ("sella rice", 500), ("onion", 2), ("carrot", 3), ("raisins", 40), ("sugar", 10), ("cumin seeds", 4), ("garam masala", 3), ("cooking oil", 70), ("salt", 8)])
rec("Bhuna Gosht", "Mutton cooked down until the masala clings to the meat.",
    ["Brown the mutton with onion and ginger garlic paste.", "Add yoghurt and spices; cook until the oil separates.",
     "Add a little water and cook covered until tender, about 1 hour.", "Uncover and fry (bhuno) until dry."],
    100, "hard", 4, False, False, True, True, "dinner",
    [("mutton", 600), ("onion", 2), ("tomato", 2), ("yoghurt", 100), ("ginger garlic paste", 20), ("cooking oil", 70), ("red chilli powder", 6), ("coriander powder", 5), ("garam masala", 3), ("salt", 7)])
rec("Kaleji Masala", "Chicken liver stir-fried in a tomato masala. Ready in 20 minutes.",
    ["Wash the liver and cut into pieces.", "Fry onion and ginger garlic paste, then the liver.",
     "Add tomatoes and spices and cook 10 minutes.", "Finish with green chilli and coriander."],
    20, "easy", 2, False, False, True, True, "dinner",
    [("chicken liver", 400), ("ginger garlic paste", 10), ("green chilli", 2), ("coriander", 5)] + BASE)
rec("Lahori Fish Fry", "Fish in a spiced besan batter, fried crisp.",
    ["Mix besan, carom seeds, chilli powder, ginger garlic paste, lemon juice and salt with a little water.", "Coat the fish pieces and rest 20 minutes.",
     "Shallow- or deep-fry until golden.", "Sprinkle with chaat masala and serve with lemon."],
    40, "medium", 3, False, False, True, True, "dinner",
    [("fish fillet", 500), ("besan", 80), ("carom seeds", 3), ("red chilli powder", 5), ("ginger garlic paste", 10), ("lemon", 1), ("chaat masala", 3), ("cooking oil", 100), ("salt", 5)])

# Rice
rec("Matar Pulao", "Peas pulao with whole spices. Good on its own or with raita.",
    ["Fry onion with cumin seeds, cloves and a bay leaf.", "Add peas and soaked rice and stir 2 minutes.",
     "Add water (1.5 times the rice) and salt.", "Cook until dry, then steam 10 minutes."],
    35, "easy", 3, True, True, True, False, "lunch",
    [("rice", 300), ("green peas", 200), ("onion", 1), ("cumin seeds", 3), ("cloves", 1), ("bay leaves", 1), ("cooking oil", 40), ("salt", 6)])
rec("Masala Macaroni", "Pakistani-style macaroni with vegetables, ketchup and chilli sauce.",
    ["Boil the macaroni and drain.", "Fry onion, then add the capsicum, carrot and spices.",
     "Stir in the ketchup and chilli sauce.", "Toss with the macaroni."],
    25, "easy", 3, True, True, False, False, "dinner",
    [("macaroni", 300), ("bell pepper", 1), ("carrot", 1), ("onion", 1), ("ketchup", 40), ("chilli sauce", 20), ("cooking oil", 30), ("red chilli powder", 3), ("salt", 4)])
rec("Masala Noodles", "Instant noodles cooked with egg and vegetables: the 2 a.m. hostel meal, upgraded.",
    ["Fry onion, capsicum and a green chilli in oil.", "Add water and the noodles with their tastemaker.",
     "Cook until most of the water has gone.", "Push to one side, scramble an egg and mix through."],
    10, "easy", 1, False, False, False, False, "dinner",
    [("instant noodles", 2), ("eggs", 1), ("onion", 1), ("bell pepper", 1), ("green chilli", 1), ("cooking oil", 10)])

# Breakfast
rec("Aloo Paratha", "Whole-wheat paratha stuffed with spiced potato.",
    ["Boil and mash the potatoes with onion, green chilli, coriander and spices.", "Make a soft atta dough.",
     "Stuff a ball of dough with the filling and roll out gently.", "Cook on a tawa with ghee until golden on both sides."],
    40, "medium", 3, True, False, False, False, "breakfast",
    [("atta", 300), ("potato", 400), ("onion", 1), ("green chilli", 2), ("coriander", 5), ("ghee", 40), ("red chilli powder", 3), ("salt", 5)])
rec("Mooli Paratha", "Paratha stuffed with grated radish, a winter breakfast.",
    ["Grate the radish, salt it and squeeze out the water.", "Mix with green chilli, coriander and carom seeds.",
     "Stuff into balls of atta dough and roll out.", "Cook on a tawa with ghee."],
    40, "medium", 3, True, False, False, False, "breakfast",
    [("atta", 300), ("radish", 300), ("green chilli", 2), ("coriander", 5), ("carom seeds", 2), ("ghee", 40), ("salt", 5)])
rec("Gobi Paratha", "Paratha stuffed with spiced grated cauliflower.",
    ["Grate the cauliflower finely and mix with spices and coriander.", "Make a soft atta dough.",
     "Stuff and roll out the parathas.", "Cook on a tawa with ghee."],
    40, "medium", 3, True, False, False, False, "breakfast",
    [("atta", 300), ("cauliflower", 1), ("green chilli", 2), ("coriander", 5), ("ghee", 40), ("red chilli powder", 3), ("salt", 5)])
rec("Besan Chilla", "Savoury gram-flour pancakes with onion and tomato. Gluten-free.",
    ["Whisk besan with water into a thick batter.", "Mix in chopped onion, tomato, green chilli, coriander and spices.",
     "Pour onto a hot greased tawa and spread thin.", "Cook both sides until golden."],
    20, "easy", 2, True, True, True, True, "breakfast",
    [("besan", 150), ("onion", 1), ("tomato", 1), ("green chilli", 1), ("coriander", 5), ("carom seeds", 1), ("cooking oil", 20), ("salt", 3)])
rec("Halwa Puri", "The Sunday-morning classic: suji halwa, chana and fried puris.",
    ["Roast suji in ghee until golden, then add sugar syrup and cardamom; stir until thick.", "Cook boiled chickpeas in a spiced onion and tomato masala.",
     "Knead maida into a stiff dough, roll small puris and deep-fry until puffed.", "Serve all three together."],
    75, "hard", 4, True, False, False, False, "breakfast",
    [("suji", 150), ("sugar", 150), ("ghee", 80), ("green cardamom", 2), ("chickpeas", 200), ("maida", 300), ("cooking oil", 200), ("onion", 1), ("tomato", 1), ("red chilli powder", 3), ("salt", 5)])
rec("Tamatar Anda", "Eggs poached in a spiced tomato masala, eaten with paratha.",
    ["Fry onion until soft, add tomatoes and spices and cook into a thick masala.", "Make wells and crack in the eggs.",
     "Cover and cook on low heat until the eggs are set.", "Finish with green chilli and coriander."],
    20, "easy", 2, True, False, True, True, "breakfast",
    [("eggs", 4), ("onion", 1), ("tomato", 3), ("green chilli", 1), ("coriander", 5), ("cooking oil", 20), ("red chilli powder", 3), ("turmeric", 1), ("salt", 3)])
rec("Desi Masala Omelette", "Omelette with onion, tomato, green chilli and coriander.",
    ["Beat the eggs with salt and chilli powder.", "Stir in finely chopped onion, tomato, green chilli and coriander.",
     "Pour into a hot oiled pan.", "Cook until set, then fold."],
    10, "easy", 1, True, False, True, True, "breakfast",
    [("eggs", 3), ("onion", 1), ("tomato", 1), ("green chilli", 1), ("coriander", 3), ("cooking oil", 10), ("red chilli powder", 1), ("salt", 2)])
rec("Suji Kheer", "Semolina cooked in milk with sugar and almonds. Warm and cheap.",
    ["Roast the suji in ghee for 2 minutes.", "Add milk and cook, stirring, for 10 minutes.",
     "Add sugar and cardamom.", "Top with chopped almonds."],
    15, "easy", 2, True, False, False, False, "breakfast",
    [("suji", 80), ("milk", 500), ("sugar", 40), ("ghee", 10), ("green cardamom", 1), ("almonds", 15)])

# Snacks and sides
rec("Chana Chaat", "Boiled chickpeas with onion, tomato, chutney and chaat masala.",
    ["Boil the chickpeas until soft (or use leftover chana).", "Mix with chopped onion, tomato, cucumber and green chilli.",
     "Add tamarind water, chaat masala and lemon.", "Top with papdi for crunch."],
    15, "easy", 2, True, True, True, True, "lunch",
    [("chickpeas", 200), ("onion", 1), ("tomato", 1), ("cucumber", 1), ("green chilli", 1), ("tamarind", 15), ("chaat masala", 4), ("lemon", 1), ("chickpea flour papdi", 30)])
rec("Fruit Chaat", "Seasonal fruit with chaat masala and lemon. The iftar staple.",
    ["Chop the apple, banana, guava and orange.", "Mix with a little sugar and chaat masala.",
     "Squeeze over lemon juice.", "Chill for 15 minutes before eating."],
    15, "easy", 3, True, True, True, False, "breakfast",
    [("apple", 2), ("banana", 2), ("guava", 2), ("orange", 2), ("chaat masala", 3), ("sugar", 15), ("lemon", 1)])
rec("Aloo Pakoras", "Potato and onion fritters in spiced besan batter.",
    ["Mix besan with water, carom seeds, chilli powder and salt into a thick batter.", "Stir in thinly sliced potato, onion, spinach and green chilli.",
     "Drop spoonfuls into hot oil.", "Fry until crisp and golden. Serve with ketchup or chutney."],
    25, "easy", 3, True, True, True, False, "lunch",
    [("besan", 150), ("potato", 150), ("onion", 1), ("spinach", 50), ("green chilli", 2), ("carom seeds", 2), ("red chilli powder", 3), ("cooking oil", 150), ("salt", 4)])
rec("Dahi Baray", "Soft lentil dumplings soaked in spiced yoghurt.",
    ["Soak mash daal for 4 hours and grind into a smooth, airy batter.", "Fry spoonfuls into dumplings, then soak them in warm water.",
     "Whisk yoghurt with sugar and salt.", "Squeeze the baray, cover with yoghurt and top with chaat masala and tamarind."],
    60, "medium", 4, True, False, True, True, "lunch",
    [("mash dal", 200), ("yoghurt", 500), ("sugar", 20), ("chaat masala", 4), ("tamarind", 15), ("cooking oil", 150), ("salt", 4)])
rec("Kheera Raita", "Cucumber and mint yoghurt. Cools down any spicy meal.",
    ["Whisk the yoghurt until smooth.", "Grate the cucumber and squeeze out the water.",
     "Mix with chopped mint, roasted cumin and salt.", "Serve chilled."],
    10, "easy", 3, True, False, True, False, "lunch",
    [("yoghurt", 400), ("cucumber", 1), ("mint", 5), ("cumin seeds", 2), ("salt", 3)])
rec("Kachumber Salad", "Chopped onion, tomato and cucumber with lemon and chilli.",
    ["Finely chop the onion, tomato and cucumber.", "Add green chilli and coriander.",
     "Season with salt, chaat masala and lemon juice.", "Serve straight away."],
    10, "easy", 3, True, True, True, False, "lunch",
    [("onion", 1), ("tomato", 2), ("cucumber", 2), ("green chilli", 1), ("coriander", 5), ("lemon", 1), ("chaat masala", 2), ("salt", 2)])

# Desserts
rec("Rice Kheer", "Slow-cooked rice pudding with cardamom and almonds.",
    ["Soak the rice for 30 minutes and crush it lightly.", "Simmer in milk on low heat, stirring often, for 40 minutes.",
     "Add sugar and cardamom and cook until thick.", "Top with sliced almonds and chill."],
    60, "easy", 4, True, False, True, False, "dinner",
    [("rice", 80), ("milk", 1000), ("sugar", 120), ("green cardamom", 2), ("almonds", 20)])
rec("Suji ka Halwa", "Semolina halwa with ghee, sugar and nuts.",
    ["Roast the suji in ghee on low heat until golden and fragrant.", "Boil water with sugar and cardamom.",
     "Pour the syrup into the suji carefully and stir until it thickens.", "Top with almonds and raisins."],
    25, "easy", 4, True, False, False, False, "breakfast",
    [("suji", 200), ("ghee", 100), ("sugar", 200), ("green cardamom", 2), ("almonds", 20), ("raisins", 20)])
rec("Meethi Sevaiyan", "Sweet vermicelli cooked in milk, the Eid classic.",
    ["Roast the vermicelli in ghee until golden.", "Add milk and bring to the boil.",
     "Add sugar and cardamom and cook 10 minutes.", "Top with almonds and dates."],
    20, "easy", 4, True, False, False, False, "breakfast",
    [("vermicelli", 150), ("milk", 1000), ("sugar", 100), ("ghee", 20), ("green cardamom", 2), ("almonds", 15), ("dried dates", 30)])
rec("Gajar ka Halwa", "Carrots slow-cooked in milk with sugar and khoya. A winter treat.",
    ["Grate the carrots.", "Cook them in milk until the milk dries, about 45 minutes.",
     "Add ghee and sugar and fry until glossy.", "Stir in khoya and top with almonds."],
    70, "medium", 4, True, False, True, False, "dinner",
    [("carrot", 8), ("milk", 1000), ("sugar", 150), ("ghee", 50), ("khoya", 100), ("green cardamom", 2), ("almonds", 20)])


def q(s):
    return "'" + str(s).replace("'", "''") + "'"

def b(x):
    return "TRUE" if x else "FALSE"


def main(path):
    ing_names = {i[0] for i in NEW_INGREDIENTS} | set(REPRICE)
    errors = []
    titles = set()
    for r in R:
        if r[0] in titles:
            errors.append(f"duplicate recipe {r[0]}")
        titles.add(r[0])
        seen = set()
        for name, _ in r[11]:
            if name in seen:
                errors.append(f"{r[0]}: ingredient {name} twice")
            seen.add(name)
            if name not in ing_names:
                errors.append(f"{r[0]}: unknown ingredient {name}")
    if errors:
        sys.exit("\n".join(errors))

    out = []
    w = out.append
    w("-- =====================================================")
    w("-- 006_local_dataset.sql  (generated by backend/scripts/gen_dataset.py: edit that, not this)")
    w("-- DAT-6: brings the catalogue to at least 150 ingredients and 60 local recipes.")
    w("-- All prices are PKR ESTIMATES for the GIKI area, not verified prices:")
    w(f"-- they are stored with verified_by = '{SEED}' so data maintainers can")
    w("-- confirm or replace them on the Prices screen (DAT-2, DAT-4).")
    w("-- Prices: per 100 g / 100 ml for weighed items, per item for 'each'.")
    w("-- =====================================================")
    w("")
    w("-- 1. Re-estimate earlier seed prices at local levels (the first set was")
    w("--    converted from UK supermarket prices). Verified prices are not touched.")
    w("UPDATE ingredients i SET price_per_unit = v.price, price_updated_at = CURRENT_DATE")
    w("  FROM (VALUES")
    rows = [f"    ({q(n)}, {p})" for n, p in sorted(REPRICE.items())]
    w(",\n".join(rows))
    w("  ) AS v(name, price)")
    w(f" WHERE i.name = v.name AND (i.verified_by IS NULL OR i.verified_by = {q(SEED)});")
    w("")
    w("-- 2. New ingredients")
    w("INSERT INTO ingredients (name, category, unit, price_per_unit, calories, protein, carbs, fat, fibre, price_updated_at, verified_by) VALUES")
    rows = [f"  ({q(n)}, {q(c)}, {q(u)}, {p}, {k}, {pr}, {ca}, {f}, {fi}, CURRENT_DATE, {q(SEED)})"
            for (n, c, u, p, k, pr, ca, f, fi) in NEW_INGREDIENTS]
    w(",\n".join(rows))
    w("ON CONFLICT (name) DO NOTHING;")
    w("")
    w("-- 3. New Pakistani recipes (cost is computed in step 5)")
    w("INSERT INTO recipes (title, description, instructions, cost_per_serving, prep_time, difficulty, cuisine, servings,")
    w("                     is_vegetarian, is_vegan, is_gluten_free, is_high_protein, meal_type)")
    w("SELECT v.title, v.description, v.instructions, 0, v.prep_time, v.difficulty, 'Pakistani', v.servings,")
    w("       v.veg, v.vegan, v.gf, v.hp, v.meal")
    w("FROM (VALUES")
    rows = []
    for (t, d, steps, tm, df, sv, veg, vg, gf, hp, meal, _) in R:
        instr = "\\n".join(f"{i}. {s}" for i, s in enumerate(steps, 1))
        rows.append(f"  ({q(t)}, {q(d)}, E{q(instr)}, {tm}, {q(df)}, {sv}, {b(veg)}, {b(vg)}, {b(gf)}, {b(hp)}, {q(meal)})")
    w(",\n".join(rows))
    w(") AS v(title, description, instructions, prep_time, difficulty, servings, veg, vegan, gf, hp, meal)")
    w("WHERE NOT EXISTS (SELECT 1 FROM recipes r WHERE r.title = v.title);")
    w("")
    w("-- 4. Their ingredients (quantity in the ingredient's own unit)")
    w("INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)")
    w("SELECT r.id, i.id, t.qty, i.unit")
    w("FROM (VALUES")
    rows = [f"  ({q(t)}, {q(n)}, {qty})" for (t, *_rest) in R for (n, qty) in _rest[-1]]
    w(",\n".join(rows))
    w(") AS t(recipe_title, ingredient_name, qty)")
    w("JOIN recipes r     ON r.title = t.recipe_title AND r.created_by IS NULL")
    w("JOIN ingredients i ON i.name  = t.ingredient_name")
    w("ON CONFLICT (recipe_id, ingredient_id) DO NOTHING;")
    w("")
    w("-- 4b. Bread was listed in slices ('each') but is priced per 100 g: one slice is about 35 g")
    w("UPDATE recipe_ingredients ri SET quantity = ri.quantity * 35, unit = 'g'")
    w("  FROM ingredients i WHERE i.id = ri.ingredient_id AND i.name = 'bread' AND i.unit = 'g' AND ri.unit = 'each';")
    w("")
    w("-- 5. DAT-3: cost per serving for every team recipe, from its ingredients")
    w("UPDATE recipes r")
    w("   SET cost_per_serving = c.per_serving")
    w("  FROM (")
    w("    SELECT ri.recipe_id,")
    w("           ROUND(SUM(CASE WHEN i.unit = 'each' THEN ri.quantity * i.price_per_unit")
    w("                          ELSE ri.quantity / 100.0 * i.price_per_unit END)")
    w("                 / NULLIF(MAX(rec.servings), 0)) AS per_serving")
    w("      FROM recipe_ingredients ri")
    w("      JOIN ingredients i ON i.id = ri.ingredient_id")
    w("      JOIN recipes rec   ON rec.id = ri.recipe_id")
    w("     WHERE rec.created_by IS NULL")
    w("     GROUP BY ri.recipe_id")
    w("  ) c")
    w(" WHERE r.id = c.recipe_id AND c.per_serving IS NOT NULL;")
    w("")
    open(path, "w").write("\n".join(out))
    print(f"{len(NEW_INGREDIENTS)} new ingredients, {len(REPRICE)} re-priced, {len(R)} recipes -> {path}")


if __name__ == "__main__":
    main(sys.argv[1])
