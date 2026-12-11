-- Migration 0002: Seed data for POS application
-- Run with: wrangler d1 execute pos-db --file=./migrations/0002_seed_data.sql

-- Insert default store
INSERT OR IGNORE INTO stores (id, name, address, phone, tagline, logo_url, ppn_rate, is_active)
VALUES ('store_default', 'M - Tea For Every Mood', '', '+62 0123 4567 890', 'TEA FOR EVERY MOOD', '', 0.11, 1);

-- Insert default users (password hashes need to be generated with bcrypt)
-- admin123 -> $2a$10$... (will be set via app on first run)
-- kasir123 -> $2a$10$... (will be set via app on first run)
-- For now inserting placeholder hashes, the app will handle proper hashing
INSERT OR IGNORE INTO users (id, store_id, username, password_hash, role, is_active)
VALUES ('user_admin', 'store_default', 'admin', '$2a$10$placeholder_hash_admin', 'admin', 1);

INSERT OR IGNORE INTO users (id, store_id, username, password_hash, role, is_active)
VALUES ('user_kasir', 'store_default', 'kasir', '$2a$10$placeholder_hash_kasir', 'kasir', 1);

-- Insert categories
INSERT OR IGNORE INTO categories (id, store_id, name) VALUES
  ('cat_0', 'store_default', 'Original Tea'),
  ('cat_1', 'store_default', 'Latte'),
  ('cat_2', 'store_default', 'High Fruit Tea'),
  ('cat_3', 'store_default', 'Fruit Tea'),
  ('cat_4', 'store_default', 'Yogurt Tea'),
  ('cat_5', 'store_default', 'Milk Tea');

-- Insert toppings
INSERT OR IGNORE INTO toppings (id, store_id, name, price, is_active) VALUES
  ('top_0', 'store_default', 'Original Bubble', 5000, 1),
  ('top_1', 'store_default', 'Egg Pudding', 5000, 1),
  ('top_2', 'store_default', 'Grass Jelly', 5000, 1),
  ('top_3', 'store_default', 'Rainbow Jelly', 5000, 1),
  ('top_4', 'store_default', 'Popping Pearls', 5000, 1),
  ('top_5', 'store_default', 'Redbean', 5000, 1);

-- Insert menu items
INSERT OR IGNORE INTO menu_items (id, store_id, category_id, name, price_r, price_l, image_url, is_active) VALUES
  ('item_0', 'store_default', 'cat_0', 'Black Ice Tea', 12000, 15000, '', 1),
  ('item_1', 'store_default', 'cat_0', 'Jasmine Ice Tea', 15000, 18000, '', 1),
  ('item_2', 'store_default', 'cat_0', 'Oolong Ice Tea', 15000, 18000, '', 1),
  ('item_3', 'store_default', 'cat_1', 'Milk Latte Bubble', 25000, 28000, '', 1),
  ('item_4', 'store_default', 'cat_1', 'Matcha Latte Red Bean', 28000, 31000, '', 1),
  ('item_5', 'store_default', 'cat_2', 'Sweet Summer Tea', 22000, 25000, '', 1),
  ('item_6', 'store_default', 'cat_3', 'Passion Fruit Ice Tea', 18000, 21000, '', 1),
  ('item_7', 'store_default', 'cat_3', 'Strawberry Ice Tea', 21000, 24000, '', 1),
  ('item_8', 'store_default', 'cat_3', 'Mango Ice Tea', 21000, 24000, '', 1),
  ('item_9', 'store_default', 'cat_4', 'Yogurt Black Tea', 18000, 21000, '', 1),
  ('item_10', 'store_default', 'cat_4', 'Yogurt Green Tea', 18000, 21000, '', 1),
  ('item_11', 'store_default', 'cat_4', 'Yogurt Oolong Tea', 18000, 21000, '', 1),
  ('item_12', 'store_default', 'cat_5', 'Original Milk Tea', 15000, 18000, '', 1),
  ('item_13', 'store_default', 'cat_5', 'Jasmine Milk Tea', 18000, 21000, '', 1),
  ('item_14', 'store_default', 'cat_5', 'Oolong Milk Tea', 18000, 21000, '', 1),
  ('item_15', 'store_default', 'cat_5', 'Taro Milk Tea', 21000, 24000, '', 1),
  ('item_16', 'store_default', 'cat_5', 'Honeydew Milk Tea', 21000, 24000, '', 1),
  ('item_17', 'store_default', 'cat_5', 'Chocolate Milk Tea', 21000, 24000, '', 1);