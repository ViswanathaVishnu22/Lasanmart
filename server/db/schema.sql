CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  uid VARCHAR(128) PRIMARY KEY,
  phone VARCHAR(32) NOT NULL DEFAULT '',
  role VARCHAR(32) NOT NULL,
  name VARCHAR(255) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS business_profiles (
  uid VARCHAR(128) PRIMARY KEY REFERENCES users(uid) ON DELETE CASCADE,
  full_name VARCHAR(255) NOT NULL DEFAULT '',
  phone VARCHAR(32) NOT NULL DEFAULT '',
  email VARCHAR(255) NOT NULL DEFAULT '',
  profile_image TEXT,
  business_name VARCHAR(255) NOT NULL DEFAULT '',
  business_category VARCHAR(255) NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  city VARCHAR(128) NOT NULL DEFAULT '',
  state VARCHAR(128) NOT NULL DEFAULT '',
  pincode VARCHAR(16) NOT NULL DEFAULT '',
  gst_number VARCHAR(64),
  website TEXT,
  instagram VARCHAR(128),
  facebook VARCHAR(128),
  linkedin VARCHAR(128),
  whatsapp_business VARCHAR(32),
  service_areas JSONB NOT NULL DEFAULT '[]',
  timings JSONB NOT NULL DEFAULT '{"openTime":"09:00","closeTime":"18:00","workingDays":[]}',
  preferred_location JSONB,
  rating NUMERIC(4, 2) NOT NULL DEFAULT 0,
  reviews_count INT NOT NULL DEFAULT 0,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  profile_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_profiles (
  uid VARCHAR(128) PRIMARY KEY REFERENCES users(uid) ON DELETE CASCADE,
  full_name VARCHAR(255) NOT NULL DEFAULT '',
  phone VARCHAR(32) NOT NULL DEFAULT '',
  email VARCHAR(255) NOT NULL DEFAULT '',
  profile_image TEXT,
  role VARCHAR(32) NOT NULL DEFAULT 'admin',
  department VARCHAR(128) NOT NULL DEFAULT '',
  permissions JSONB NOT NULL DEFAULT '[]',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_owner_id VARCHAR(128) NOT NULL REFERENCES users(uid),
  provider_id VARCHAR(128) NOT NULL,
  service_id VARCHAR(128) NOT NULL,
  client_name VARCHAR(255) NOT NULL,
  contact_name VARCHAR(255),
  company_name VARCHAR(255),
  service_name VARCHAR(255) NOT NULL,
  category_name VARCHAR(255),
  package_name VARCHAR(255),
  location VARCHAR(255) NOT NULL DEFAULT '',
  platform_lead BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(32) NOT NULL DEFAULT 'new',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_owner_id VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
  category_name VARCHAR(255) NOT NULL,
  package_name VARCHAR(255) NOT NULL,
  provider_name VARCHAR(255) NOT NULL,
  bundle_id INT,
  category_id INT,
  service_index INT,
  service_name VARCHAR(255),
  date_added TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
  type VARCHAR(32) NOT NULL,
  title VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  link TEXT,
  sender_name VARCHAR(255),
  sender_id VARCHAR(128),
  related_entity_id VARCHAR(128),
  related_entity_type VARCHAR(64),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_owner_id VARCHAR(128) NOT NULL REFERENCES users(uid),
  provider_id VARCHAR(128) NOT NULL,
  service_id VARCHAR(128) NOT NULL,
  service_name VARCHAR(255) NOT NULL,
  package_name VARCHAR(255) NOT NULL,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  currency VARCHAR(8) NOT NULL DEFAULT 'INR',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leads_provider ON leads(provider_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_platform ON leads(platform_lead, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_business ON leads(business_owner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cart_business ON cart_items(business_owner_id, date_added DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_business ON bookings(business_owner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_provider ON bookings(provider_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  business_owner_id VARCHAR(128) NOT NULL REFERENCES users(uid),
  provider_id VARCHAR(128) NOT NULL,
  company_name VARCHAR(255) NOT NULL DEFAULT '',
  service_name VARCHAR(255) NOT NULL,
  service_id VARCHAR(128) NOT NULL,
  package_name VARCHAR(255) NOT NULL DEFAULT '',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  description TEXT NOT NULL DEFAULT '',
  allotted_name VARCHAR(255) NOT NULL DEFAULT '',
  allotted_phone VARCHAR(32) NOT NULL DEFAULT '',
  booked_at TIMESTAMPTZ NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_provider ON projects(provider_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_projects_business ON projects(business_owner_id, started_at DESC);

CREATE TABLE IF NOT EXISTS offers (
  id SERIAL PRIMARY KEY,
  heading VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  button_text VARCHAR(128) NOT NULL,
  background_color VARCHAR(128) NOT NULL DEFAULT 'from-blue-600 to-blue-800',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_offers_active ON offers(is_active, sort_order, id);

CREATE TABLE IF NOT EXISTS ads (
  id SERIAL PRIMARY KEY,
  file_name VARCHAR(255) NOT NULL,
  image_url TEXT NOT NULL,
  redirect_url TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ads_active ON ads(is_active, sort_order, id);

CREATE TABLE IF NOT EXISTS service_categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  icon TEXT NOT NULL DEFAULT '📱',
  color VARCHAR(128) NOT NULL DEFAULT 'bg-purple-600',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS catalog_services (
  id SERIAL PRIMARY KEY,
  category_id INT NOT NULL REFERENCES service_categories(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  packages JSONB NOT NULL DEFAULT '[]',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bundle_plans (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  services JSONB NOT NULL DEFAULT '[]',
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_service_categories_active ON service_categories(is_active, sort_order, id);
CREATE INDEX IF NOT EXISTS idx_catalog_services_category ON catalog_services(category_id, is_active, sort_order, id);
CREATE INDEX IF NOT EXISTS idx_catalog_services_popular ON catalog_services(is_popular, sort_order, id) WHERE is_popular = TRUE AND is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_bundle_plans_active ON bundle_plans(is_active, sort_order, id);

CREATE TABLE IF NOT EXISTS admin_phone_credentials (
  phone VARCHAR(32) PRIMARY KEY,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(255) NOT NULL DEFAULT 'LaSan Mart Admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS admin_password_attempts (
  id BIGSERIAL PRIMARY KEY,
  phone VARCHAR(32) NOT NULL,
  ip_address VARCHAR(64) NOT NULL DEFAULT '',
  window_start TIMESTAMPTZ NOT NULL,
  attempt_count INT NOT NULL DEFAULT 0,
  UNIQUE (phone, ip_address, window_start)
);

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

CREATE TABLE IF NOT EXISTS chat_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_owner_id VARCHAR(128) NOT NULL UNIQUE REFERENCES users(uid) ON DELETE CASCADE,
  last_message_preview TEXT NOT NULL DEFAULT '',
  last_message_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  sender_uid VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS chat_read_receipts (
  conversation_id UUID NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  user_uid VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
  last_read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (conversation_id, user_uid)
);
