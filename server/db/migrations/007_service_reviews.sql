CREATE TABLE IF NOT EXISTS service_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_owner_id VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  service_id VARCHAR(128) NOT NULL,
  service_name VARCHAR(255) NOT NULL,
  category_name VARCHAR(255),
  package_name VARCHAR(255),
  bundle_id INT,
  reviewer_name VARCHAR(255) NOT NULL,
  reviewer_image TEXT,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_service ON service_reviews(service_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_bundle ON service_reviews(bundle_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_reviews_project_unique ON service_reviews(project_id) WHERE project_id IS NOT NULL;
