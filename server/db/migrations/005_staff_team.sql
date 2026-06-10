-- Staff / team admin logins created by main admins
CREATE TABLE IF NOT EXISTS staff_team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone VARCHAR(32) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL DEFAULT '',
  role_title VARCHAR(128) NOT NULL DEFAULT '',
  permissions JSONB NOT NULL DEFAULT '{}',
  firebase_uid VARCHAR(128) UNIQUE REFERENCES users(uid) ON DELETE SET NULL,
  created_by_uid VARCHAR(128) NOT NULL REFERENCES users(uid),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_staff_team_members_phone
  ON staff_team_members (phone);

CREATE INDEX IF NOT EXISTS idx_staff_team_members_active
  ON staff_team_members (is_active);
