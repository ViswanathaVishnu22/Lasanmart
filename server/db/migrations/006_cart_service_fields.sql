-- Store service identity on cart rows so bulk enquire works for catalog services.
ALTER TABLE cart_items
  ADD COLUMN IF NOT EXISTS category_id INT,
  ADD COLUMN IF NOT EXISTS service_index INT,
  ADD COLUMN IF NOT EXISTS service_name VARCHAR(255);
