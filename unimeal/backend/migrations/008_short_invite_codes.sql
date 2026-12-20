-- =====================================================
-- 008_short_invite_codes.sql
-- Group Kitchen invite codes become 6 characters that are easy to type
-- (no 0/O or 1/I/L). Groups made before this get a new short code;
-- their old invite links stop working, so members should share the new one.
-- =====================================================
DO $$
DECLARE
  g RECORD;
  candidate TEXT;
  alphabet CONSTANT TEXT := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
BEGIN
  FOR g IN SELECT id FROM groups WHERE invite_code !~ '^[A-Z2-9]{6}$' LOOP
    LOOP
      SELECT string_agg(substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1), '')
        INTO candidate FROM generate_series(1, 6);
      EXIT WHEN NOT EXISTS (SELECT 1 FROM groups WHERE invite_code = candidate);
    END LOOP;
    UPDATE groups SET invite_code = candidate WHERE id = g.id;
  END LOOP;
END $$;
