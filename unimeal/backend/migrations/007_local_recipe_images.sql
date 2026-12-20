-- =====================================================
-- 007_local_recipe_images.sql
-- Photos for the 59 Pakistani recipes added in 006 (free Unsplash licence).
-- Each was checked by eye against the dish and is used by only one recipe.
-- Only fills recipes that still have no image, so pictures added later are kept.
-- =====================================================
UPDATE recipes r
   SET image_url = 'https://images.unsplash.com/photo-' || v.photo || '?w=800&q=80&auto=format&fit=crop'
  FROM (VALUES
    ('Aloo Baingan', '1626508035297-0cd27c397d67'),
    ('Aloo Chicken Shorba', '1652545296893-ff9227b3512e'),
    ('Aloo Gobi', '1627906296851-6d9c5e4db592'),
    ('Aloo Gosht', '1708782344137-21c48d98dfcc'),
    ('Aloo Matar', '1708782343809-0050c38b3a1a'),
    ('Aloo Methi', '1633959639799-6d3f66e05710'),
    ('Aloo Pakoras', '1765360024331-25b63e85272e'),
    ('Aloo Paratha', '1708783741187-ff1d081d87da'),
    ('Baingan Bharta', '1777613112774-1a64a2c2d337'),
    ('Besan Chilla', '1630409351241-e90e7f5e434d'),
    ('Bhindi Masala', '1788621138183-dda1ef14b032'),
    ('Bhuna Gosht', '1545247181-516773cae754'),
    ('Chana Chaat', '1789990664839-8dbbb04521fc'),
    ('Chana Daal', '1626500154744-e4b394ffea16'),
    ('Chapli Kabab', '1707592357743-5e25b277ca36'),
    ('Chicken Biryani', '1589302168068-964664d93dc0'),
    ('Chicken Handi', '1708782344490-9026aaa5eec7'),
    ('Chicken Jalfrezi', '1604382354123-0d6e1e3a290c'),
    ('Chicken Matar Pulao', '1641893728260-19493532d6b9'),
    ('Chicken Qorma', '1764304733301-3a9f335f0c67'),
    ('Daal Chawal', '1788603092417-a01e665e0ab2'),
    ('Daal Gosht', '1755090154817-58d9d36ec988'),
    ('Daal Mash', '1789991894901-440c1f00edb3'),
    ('Dahi Baray', '1680764955303-81618ecb67b5'),
    ('Desi Masala Omelette', '1494597706938-de2cd7341979'),
    ('Fruit Chaat', '1774041877283-a3aaad1f2ad2'),
    ('Gajar ka Halwa', '1517244683847-7456b63c5969'),
    ('Gobi Paratha', '1708782340564-22b250dfe4dc'),
    ('Halwa Puri', '1605719161691-5d9771fc144f'),
    ('Kabuli Pulao', '1596560520688-e1ecc9da2099'),
    ('Kachumber Salad', '1724847884865-71e95438bdf0'),
    ('Kaddu ki Sabzi', '1518710339019-eee82fe8d97f'),
    ('Kala Chana', '1591940597372-bd266c6eb29e'),
    ('Kaleji Masala', '1740993382497-65dba6c7a689'),
    ('Keema Matar', '1609183556292-f208be1a9644'),
    ('Kheera Raita', '1679735107918-15112296e28d'),
    ('Khichri', '1589899476489-2b5e3e2b323f'),
    ('Lahori Fish Fry', '1786997089873-e4c02377bd3d'),
    ('Lauki ki Sabzi', '1662114761069-e680b2180065'),
    ('Lobia Masala', '1602873520153-ec56ca3c205b'),
    ('Masala Macaroni', '1707528904014-658b4c068ec5'),
    ('Masala Noodles', '1612927601601-6638404737ce'),
    ('Matar Paneer', '1585937421612-70a008356fbe'),
    ('Matar Pulao', '1789992252165-28c05878c442'),
    ('Meethi Sevaiyan', '1708782343229-b58f8e0b7020'),
    ('Mix Sabzi', '1559561723-c3f4195835db'),
    ('Mooli Paratha', '1708782343717-be4ea260249a'),
    ('Moong Daal', '1630409349416-24884761a307'),
    ('Nihari', '1708782344071-c5382e27ef3e'),
    ('Palak Paneer', '1589647363585-f4a7d3877b10'),
    ('Rajma Chawal', '1680359873815-f5300586dd8d'),
    ('Rice Kheer', '1777613112969-d7511ddfbe15'),
    ('Sarson ka Saag with Makki Roti', '1767114915936-745dd372f1d8'),
    ('Shami Kebab', '1697155836215-425794e792cb'),
    ('Suji Kheer', '1638024014766-28fc1dd75e69'),
    ('Suji ka Halwa', '1794125342522-c49409ed54c9'),
    ('Tamatar Anda', '1582492710145-d723e0a219f8'),
    ('Tawa Chicken Tikka', '1727280376746-b89107a5b0df'),
    ('Yakhni Pulao', '1579112965143-9139ed2a522a')
  ) AS v(title, photo)
 WHERE r.title = v.title
 AND r.created_by IS NULL
 AND COALESCE(r.image_url, '') = '';
