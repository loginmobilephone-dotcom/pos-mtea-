ALTER TABLE transaction_items ADD COLUMN is_voided INTEGER DEFAULT 0;
ALTER TABLE transaction_items ADD COLUMN void_reason TEXT;
ALTER TABLE transaction_items ADD COLUMN voided_at TEXT;
ALTER TABLE transaction_items ADD COLUMN promo_type TEXT DEFAULT 'none';

CREATE TABLE IF NOT EXISTS transaction_voids (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  transaction_id TEXT NOT NULL,
  transaction_item_id TEXT,
  user_id TEXT NOT NULL,
  item_name TEXT,
  quantity INTEGER DEFAULT 0,
  item_amount INTEGER DEFAULT 0,
  reason TEXT,
  replacement_item_id TEXT,
  replacement_name TEXT,
  replacement_amount INTEGER DEFAULT 0,
  difference_amount INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
