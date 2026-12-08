-- Auto-remove generations after a role-based retention window.
-- retention_minutes = 0 means keep forever. Admins have no role_limits row (always forever).
ALTER TABLE role_limits
    ADD COLUMN retention_minutes INTEGER NOT NULL DEFAULT 0
        CHECK (retention_minutes >= 0);

UPDATE role_limits SET retention_minutes = 10, updated_at = NOW() WHERE role = 'guest';
UPDATE role_limits SET retention_minutes = 60, updated_at = NOW() WHERE role = 'user';

ALTER TABLE generations
    ADD COLUMN expires_at TIMESTAMPTZ;

CREATE INDEX generations_expires_at_idx
    ON generations (expires_at)
    WHERE expires_at IS NOT NULL;

-- Stamp existing guest/user generations so the sweeper can reclaim them too.
UPDATE generations g
SET expires_at = g.created_at + (rl.retention_minutes * INTERVAL '1 minute')
FROM users u
JOIN role_limits rl ON rl.role = u.role
WHERE g.user_id = u.id
  AND u.role IN ('guest', 'user')
  AND rl.retention_minutes > 0
  AND g.expires_at IS NULL;
