ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS sender_name VARCHAR(255),
  ADD COLUMN IF NOT EXISTS sender_id VARCHAR(128),
  ADD COLUMN IF NOT EXISTS related_entity_id VARCHAR(128),
  ADD COLUMN IF NOT EXISTS related_entity_type VARCHAR(64),
  ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON notifications(user_id, read, created_at DESC);
