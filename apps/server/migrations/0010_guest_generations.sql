-- Guests get three free generations by default.
UPDATE role_limits SET max_generations = 3, updated_at = NOW() WHERE role = 'guest';
