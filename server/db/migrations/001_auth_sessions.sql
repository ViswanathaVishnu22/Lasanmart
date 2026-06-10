-- Safe additive migration for existing databases
ALTER TABLE business_profiles
  ADD COLUMN IF NOT EXISTS profile_completed BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_uid VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
  refresh_token_hash VARCHAR(128) NOT NULL UNIQUE,
  device_id VARCHAR(128) NOT NULL,
  device_label VARCHAR(255) NOT NULL DEFAULT '',
  user_agent TEXT,
  ip_address VARCHAR(64),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  rotated_from UUID REFERENCES user_sessions(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_uid ON user_sessions(user_uid, expires_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_sessions_device ON user_sessions(device_id);

CREATE TABLE IF NOT EXISTS otp_rate_limits (
  phone VARCHAR(32) NOT NULL,
  action VARCHAR(32) NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  attempt_count INT NOT NULL DEFAULT 1,
  PRIMARY KEY (phone, action, window_start)
);
