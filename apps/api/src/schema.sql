-- Tikadar.com schema (SQLite / Cloudflare D1 dialect)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS districts (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL,
  division_bn TEXT NOT NULL DEFAULT '',
  division_en TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS areas (
  id TEXT PRIMARY KEY,
  district_id TEXT NOT NULL REFERENCES districts(id),
  slug TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL,
  UNIQUE (district_id, slug)
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL,
  flow_type TEXT NOT NULL, -- service_booking | material
  icon TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  visit_charge_paisa INTEGER NOT NULL DEFAULT 0,
  guarantee_days INTEGER NOT NULL DEFAULT 0,
  is_launch INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS providers (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  whatsapp TEXT,
  about_bn TEXT NOT NULL DEFAULT '',
  about_en TEXT NOT NULL DEFAULT '',
  district_id TEXT NOT NULL REFERENCES districts(id),
  area_id TEXT REFERENCES areas(id),
  experience_years INTEGER NOT NULL DEFAULT 0,
  completed_jobs INTEGER NOT NULL DEFAULT 0,
  verified INTEGER NOT NULL DEFAULT 0,
  verification_note_bn TEXT NOT NULL DEFAULT '',
  verification_note_en TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active', -- active | suspended
  is_demo INTEGER NOT NULL DEFAULT 0,
  search_text TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS provider_categories (
  provider_id TEXT NOT NULL REFERENCES providers(id),
  category_id TEXT NOT NULL REFERENCES categories(id),
  PRIMARY KEY (provider_id, category_id)
);

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  provider_id TEXT NOT NULL REFERENCES providers(id),
  category_id TEXT NOT NULL REFERENCES categories(id),
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL,
  price_paisa INTEGER NOT NULL,
  unit_bn TEXT NOT NULL DEFAULT 'কাজ',
  unit_en TEXT NOT NULL DEFAULT 'job',
  valid_until TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS materials (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_bn TEXT NOT NULL,
  name_en TEXT NOT NULL,
  unit_bn TEXT NOT NULL,
  unit_en TEXT NOT NULL,
  category_id TEXT NOT NULL REFERENCES categories(id),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS material_prices (
  id TEXT PRIMARY KEY,
  provider_id TEXT NOT NULL REFERENCES providers(id),
  material_id TEXT NOT NULL REFERENCES materials(id),
  brand TEXT NOT NULL DEFAULT '',
  price_paisa INTEGER NOT NULL,
  min_qty INTEGER NOT NULL DEFAULT 1,
  valid_until TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_mp_material ON material_prices(material_id);
CREATE INDEX IF NOT EXISTS idx_mp_provider ON material_prices(provider_id);

-- Append-only price history.
CREATE TABLE IF NOT EXISTS price_history (
  id TEXT PRIMARY KEY,
  material_price_id TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  material_id TEXT NOT NULL,
  price_paisa INTEGER NOT NULL,
  valid_until TEXT NOT NULL,
  recorded_at TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS price_history_no_update BEFORE UPDATE ON price_history
BEGIN SELECT RAISE(ABORT, 'price_history is append-only'); END;
CREATE TRIGGER IF NOT EXISTS price_history_no_delete BEFORE DELETE ON price_history
BEGIN SELECT RAISE(ABORT, 'price_history is append-only'); END;

CREATE TABLE IF NOT EXISTS delivery_zones (
  id TEXT PRIMARY KEY,
  provider_id TEXT NOT NULL REFERENCES providers(id),
  area_id TEXT NOT NULL REFERENCES areas(id),
  charge_paisa INTEGER NOT NULL,
  UNIQUE (provider_id, area_id)
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  provider_id TEXT NOT NULL REFERENCES providers(id),
  booking_id TEXT,
  author_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body TEXT NOT NULL,
  reply_body TEXT,
  reply_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rev_provider ON reviews(provider_id);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  provider_id TEXT NOT NULL REFERENCES providers(id),
  service_id TEXT,
  category_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  district_id TEXT NOT NULL,
  area_id TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  preferred_date TEXT NOT NULL,
  description TEXT NOT NULL,
  visit_charge_paisa INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'requested',
  source TEXT NOT NULL DEFAULT 'web',
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS bookings_no_delete BEFORE DELETE ON bookings
BEGIN SELECT RAISE(ABORT, 'bookings cannot be deleted'); END;

CREATE TABLE IF NOT EXISTS booking_events (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id),
  status TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  actor TEXT NOT NULL DEFAULT 'system',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS complaints (
  id TEXT PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  provider_id TEXT,
  booking_ref TEXT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
