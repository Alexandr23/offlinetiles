-- Raise default area caps: guests 100 000 km², signed-in users 1 000 000 km².
UPDATE role_limits SET max_area_km2 = 100000, updated_at = NOW() WHERE role = 'guest';
UPDATE role_limits SET max_area_km2 = 1000000, updated_at = NOW() WHERE role = 'user';
