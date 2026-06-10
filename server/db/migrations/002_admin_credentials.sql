CREATE TABLE IF NOT EXISTS admin_phone_credentials (
  phone VARCHAR(32) PRIMARY KEY,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(255) NOT NULL DEFAULT 'LaSan Mart Admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
