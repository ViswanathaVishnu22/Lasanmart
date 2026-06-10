-- Admin password brute-force protection
CREATE TABLE IF NOT EXISTS admin_password_attempts (
  id BIGSERIAL PRIMARY KEY,
  phone VARCHAR(32) NOT NULL,
  ip_address VARCHAR(64) NOT NULL DEFAULT '',
  window_start TIMESTAMPTZ NOT NULL,
  attempt_count INT NOT NULL DEFAULT 0,
  UNIQUE (phone, ip_address, window_start)
);

CREATE INDEX IF NOT EXISTS idx_admin_password_attempts_phone
  ON admin_password_attempts (phone, window_start);

CREATE INDEX IF NOT EXISTS idx_admin_password_attempts_ip
  ON admin_password_attempts (ip_address, window_start);

-- Security / admin audit trail
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id BIGSERIAL PRIMARY KEY,
  action VARCHAR(64) NOT NULL,
  success BOOLEAN NOT NULL,
  phone VARCHAR(32),
  user_uid VARCHAR(128),
  ip_address VARCHAR(64),
  user_agent TEXT,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created
  ON admin_audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_action
  ON admin_audit_logs (action);
