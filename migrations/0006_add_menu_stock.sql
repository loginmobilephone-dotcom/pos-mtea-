-- Stock per menu item. NULL means stock is not tracked (always available).
ALTER TABLE menu_items ADD COLUMN stock INTEGER;

-- Warn when stock is at or below this number.
ALTER TABLE menu_items ADD COLUMN low_stock_threshold INTEGER DEFAULT 5;
