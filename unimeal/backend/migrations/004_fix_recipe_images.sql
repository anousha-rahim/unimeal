-- Fix recipe photos that did not match the dish.
-- Seed data gave recipe N the file images/N.jpg, but the files were in a
-- different order. Each photo below was checked against its recipe.
-- Only rows still using the original seed image (or none) are changed,
-- so a photo the team has picked since is never overwritten.

UPDATE recipes r
   SET image_url = v.url
  FROM (VALUES
    -- right photo already in frontend/public/images, under another number
    ('Quick Tomato Pasta',                  '/images/1.jpg'),
    ('Egg Fried Rice',                      '/images/4.jpg'),
    ('Carrot and Lentil Soup',              '/images/5.jpg'),
    ('Cheesy Pasta Bake',                   '/images/8.jpg'),
    ('Jacket Potato with Beans and Cheese', '/images/9.jpg'),
    ('Tomato Soup',                         '/images/11.jpg'),
    ('Veggie Wrap',                         '/images/12.jpg'),
    ('Veggie Pasta Primavera',              '/images/16.jpg'),
    ('Simple Omelette',                     '/images/20.jpg'),
    ('Chicken and Rice One-Pot',            '/images/21.jpg'),
    ('Chilli Bean Wrap',                    '/images/22.jpg'),
    ('Spicy Bean Rice Bowl',                '/images/3.jpg'),
    -- no matching local photo: free Unsplash photos (Unsplash License)
    ('Beans on Toast',          'https://images.unsplash.com/photo-1669655139624-7557832859db?w=800&q=80&auto=format&fit=crop'),
    ('Chicken Stir Fry',        'https://images.unsplash.com/photo-1621515554656-3da68ba128b1?w=800&q=80&auto=format&fit=crop'),
    ('Garlic Butter Pasta',     'https://images.unsplash.com/photo-1693820206774-d4a769355142?w=800&q=80&auto=format&fit=crop'),
    ('Scrambled Eggs on Toast', 'https://images.unsplash.com/photo-1733105666420-729679827ba1?w=800&q=80&auto=format&fit=crop'),
    ('Chicken Fajita Wrap',     'https://images.unsplash.com/photo-1666819615040-eff5e52c778a?w=800&q=80&auto=format&fit=crop'),
    ('Cheesy Scrambled Eggs',   'https://images.unsplash.com/photo-1687630433865-f86f07be989a?w=800&q=80&auto=format&fit=crop'),
    ('Chicken Fried Rice',      'https://images.unsplash.com/photo-1679735386220-e8888925676e?w=800&q=80&auto=format&fit=crop'),
    ('Veggie Omelette',         'https://images.unsplash.com/photo-1668283653825-37b80f055b05?w=800&q=80&auto=format&fit=crop'),
    ('Garlic Bread',            'https://images.unsplash.com/photo-1573140401552-3fab0b24306f?w=800&q=80&auto=format&fit=crop'),
    ('Lemon Pea Rice',          'https://images.unsplash.com/photo-1627552313112-3720a0cfae25?w=800&q=80&auto=format&fit=crop'),
    ('Potato and Onion Hash',   'https://images.unsplash.com/photo-1601579112521-5d6badb0bf3c?w=800&q=80&auto=format&fit=crop'),
    ('Veggie Burrito Bowl',     'https://images.unsplash.com/photo-1543339127-b02a6d983980?w=800&q=80&auto=format&fit=crop'),
    ('Buttery Mash',            'https://images.unsplash.com/photo-1585508659081-04a1788941c1?w=800&q=80&auto=format&fit=crop')
  ) AS v(title, url)
 WHERE r.title = v.title
   AND (r.image_url IS NULL OR r.image_url = ''
        OR r.image_url LIKE 'https://unimeal-alpha.vercel.app/images/%');
