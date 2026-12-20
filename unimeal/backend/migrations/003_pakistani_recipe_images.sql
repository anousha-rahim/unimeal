-- Photos for the Pakistani recipes added in 002.
-- Free photos from Unsplash (Unsplash License: free to use, no permission needed).
-- Photo pages: https://unsplash.com/photos/<id> with the ids below.
-- Only fills recipes that have no image yet, so a team-chosen photo is never overwritten.

UPDATE recipes r
   SET image_url = 'https://images.unsplash.com/' || v.photo || '?w=800&q=80&auto=format&fit=crop'
  FROM (VALUES
    ('Aloo Anday',     'photo-1647061027528-c866521ab883'),  -- 27bEqcF6fWI
    ('Chana Masala',   'photo-1736680056470-948527554276'),  -- XCL-jHI4BTU
    ('Masoor Daal',    'photo-1736680056444-02b10f16a245'),  -- bSnw2hGdmHo
    ('Anda Paratha',   'photo-1731329576085-2d06d78d0c36'),  -- jDr90kKiYds
    ('Chicken Karahi', 'photo-1708782340793-ec5f2159a689'),  -- HRamW92xlCI
    ('Aloo Keema',     'photo-1673960616288-0cb46f318a68'),  -- I5RmU0wtvpw
    ('Palak Aloo',     'photo-1708782345711-2e807a6927f2'),  -- 8SljiMArU4c
    ('Anda Bhurji',    'photo-1748286993010-73db79cf6fbb')   -- Dlvlmzdgyks
  ) AS v(title, photo)
 WHERE r.title = v.title
   AND r.cuisine = 'Pakistani'
   AND (r.image_url IS NULL OR r.image_url = '');
