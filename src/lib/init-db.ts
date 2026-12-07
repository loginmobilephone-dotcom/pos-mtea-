import path from "path";
import fs from "fs";

let Database: typeof import("better-sqlite3") | null = null;
type SqliteDb = {
  pragma: (mode: string) => void;
  prepare: (sql: string) => {
    run: (...args: unknown[]) => unknown;
    get: (...args: unknown[]) => unknown;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  all: (...args: unknown[]) => any;
  };
  exec: (sql: string) => void;
  close: () => void;
};

let dbInstance: SqliteDb | null = null;

const DATA_DIR = path.join(process.cwd(), "data");
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch {
  // read-only filesystem, ignore
}

const DB_PATH = path.join(DATA_DIR, "pos.db");

export function getDb(): SqliteDb {
  if (!dbInstance && Database) {
    try {
      dbInstance = new (Database as unknown as new (path: string) => SqliteDb)(DB_PATH);
      dbInstance.pragma("journal_mode = WAL");
      dbInstance.pragma("foreign_keys = ON");
    } catch {
      dbInstance = null;
    }
  }
  if (!dbInstance) throw new Error("Database not available");
  return dbInstance;
}

export let initialized = false;

export async function ensureInit() {
  if (initialized) return;

  if (!Database) {
    try {
      const mod = await import("better-sqlite3");
      Database = (mod.default || mod) as typeof import("better-sqlite3");
    } catch {
      Database = null;
    }
  }

  if (!Database) {
    initialized = true;
    return;
  }

  try {
    const db = getDb();
    if (!db) {
      initialized = true;
      return;
    }

    db.exec(`
      CREATE TABLE IF NOT EXISTS stores (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        address TEXT,
        phone TEXT,
        tagline TEXT,
        logo_url TEXT,
        ppn_rate REAL DEFAULT 0.11,
        is_active INTEGER DEFAULT 1,
        created_at TEXT DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        username TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT DEFAULT 'kasir',
        is_active INTEGER DEFAULT 1,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (store_id) REFERENCES stores(id)
      );

      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        name TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (store_id) REFERENCES stores(id)
      );

      CREATE TABLE IF NOT EXISTS menu_items (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        category_id TEXT NOT NULL,
        name TEXT NOT NULL,
        price_r INTEGER NOT NULL,
        price_l INTEGER NOT NULL,
        image_url TEXT,
        is_active INTEGER DEFAULT 1,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (store_id) REFERENCES stores(id),
        FOREIGN KEY (category_id) REFERENCES categories(id)
      );

      CREATE TABLE IF NOT EXISTS toppings (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        name TEXT NOT NULL,
        price INTEGER NOT NULL DEFAULT 5000,
        is_active INTEGER DEFAULT 1,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (store_id) REFERENCES stores(id)
      );

      CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        order_mode TEXT NOT NULL,
        payment_method TEXT NOT NULL,
        subtotal INTEGER NOT NULL,
        ppn_amount INTEGER NOT NULL,
        net_amount INTEGER NOT NULL,
        grand_total INTEGER NOT NULL,
        cash_amount INTEGER DEFAULT 0,
        change_amount INTEGER DEFAULT 0,
        is_voided INTEGER DEFAULT 0,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (store_id) REFERENCES stores(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS transaction_items (
        id TEXT PRIMARY KEY,
        transaction_id TEXT NOT NULL,
        menu_item_id TEXT NOT NULL,
        menu_item_name TEXT NOT NULL,
        size TEXT NOT NULL,
        base_price INTEGER NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        topping_price INTEGER NOT NULL DEFAULT 0,
        total INTEGER NOT NULL,
        sugar TEXT,
        ice TEXT,
        notes TEXT,
        FOREIGN KEY (transaction_id) REFERENCES transactions(id),
        FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
      );

      CREATE TABLE IF NOT EXISTS transaction_toppings (
        id TEXT PRIMARY KEY,
        transaction_item_id TEXT NOT NULL,
        topping_id TEXT NOT NULL,
        topping_name TEXT NOT NULL,
        price INTEGER NOT NULL,
        FOREIGN KEY (transaction_item_id) REFERENCES transaction_items(id),
        FOREIGN KEY (topping_id) REFERENCES toppings(id)
      );
    `      );

    // Migration: add is_voided column to existing transactions table
    const txColumns = db
      .prepare("PRAGMA table_info(transactions)")
      .all() as { name: string }[];
    const hasVoided = txColumns.some((c) => c.name === "is_voided");
    if (!hasVoided) {
      db.prepare("ALTER TABLE transactions ADD COLUMN is_voided INTEGER DEFAULT 0").run();
    }

    // Migration: add image_url column to existing menu_items table
    const miColumns = db
      .prepare("PRAGMA table_info(menu_items)")
      .all() as { name: string }[];
    const hasImage = miColumns.some((c) => c.name === "image_url");
    if (!hasImage) {
      db.prepare("ALTER TABLE menu_items ADD COLUMN image_url TEXT").run();
    }

    const storeCount = db
      .prepare("SELECT COUNT(*) as cnt FROM stores")
      .get() as { cnt: number };

    if (storeCount.cnt === 0) {
      const storeId = "store_default";
      db.prepare(
        "INSERT INTO stores (id, name, address, phone, tagline, logo_url, ppn_rate) VALUES (?, ?, ?, ?, ?, ?, ?)"
      ).run(
        storeId,
        "M - Tea For Every Mood",
        "",
        "+62 0123 4567 890",
        "TEA FOR EVERY MOOD",
        "",
        0.11
      );

      db.prepare(
        "INSERT INTO users (id, store_id, username, password_hash, role) VALUES (?, ?, ?, ?, ?)"
      ).run("user_admin", storeId, "admin", "admin123", "admin");

      db.prepare(
        "INSERT INTO users (id, store_id, username, password_hash, role) VALUES (?, ?, ?, ?, ?)"
      ).run("user_kasir", storeId, "kasir", "kasir123", "kasir");

      const categories = [
        "Original Tea", "Latte", "High Fruit Tea", "Fruit Tea",
        "Yogurt Tea", "Milk Tea",
      ];
      const catIds: Record<string, string> = {};
      categories.forEach((catName) => {
        const catId = "cat_" + catName.toLowerCase().replace(/\s+/g, "_");
        catIds[catName] = catId;
        db.prepare(
          "INSERT INTO categories (id, store_id, name) VALUES (?, ?, ?)"
        ).run(catId, storeId, catName);
      });

      const toppingNames = [
        "Original Bubble", "Egg Pudding", "Grass Jelly", "Rainbow Jelly",
        "Popping Pearls", "Redbean",
      ];
      toppingNames.forEach((toppingName) => {
        const topId = "top_" + toppingName.toLowerCase().replace(/\s+/g, "_");
        db.prepare(
          "INSERT INTO toppings (id, store_id, name, price) VALUES (?, ?, ?, ?)"
        ).run(topId, storeId, toppingName, 5000);
      });

      const menuItems: Array<{
        name: string;
        category: string;
        priceR: number;
        priceL: number;
      }> = [
        { name: "Black Ice Tea", category: "Original Tea", priceR: 12000, priceL: 15000 },
        { name: "Jasmine Ice Tea", category: "Original Tea", priceR: 15000, priceL: 18000 },
        { name: "Oolong Ice Tea", category: "Original Tea", priceR: 15000, priceL: 18000 },
        { name: "Milk Latte Bubble", category: "Latte", priceR: 25000, priceL: 28000 },
        { name: "Matcha Latte Red Bean", category: "Latte", priceR: 28000, priceL: 31000 },
        { name: "Sweet Summer Tea", category: "High Fruit Tea", priceR: 22000, priceL: 25000 },
        { name: "Passion Fruit Ice Tea", category: "Fruit Tea", priceR: 18000, priceL: 21000 },
        { name: "Strawberry Ice Tea", category: "Fruit Tea", priceR: 21000, priceL: 24000 },
        { name: "Mango Ice Tea", category: "Fruit Tea", priceR: 21000, priceL: 24000 },
        { name: "Yogurt Black Tea", category: "Yogurt Tea", priceR: 18000, priceL: 21000 },
        { name: "Yogurt Green Tea", category: "Yogurt Tea", priceR: 18000, priceL: 21000 },
        { name: "Yogurt Oolong Tea", category: "Yogurt Tea", priceR: 18000, priceL: 21000 },
        { name: "Original Milk Tea", category: "Milk Tea", priceR: 15000, priceL: 18000 },
        { name: "Jasmine Milk Tea", category: "Milk Tea", priceR: 18000, priceL: 21000 },
        { name: "Oolong Milk Tea", category: "Milk Tea", priceR: 18000, priceL: 21000 },
        { name: "Taro Milk Tea", category: "Milk Tea", priceR: 21000, priceL: 24000 },
        { name: "Honeydew Milk Tea", category: "Milk Tea", priceR: 21000, priceL: 24000 },
        { name: "Chocolate Milk Tea", category: "Milk Tea", priceR: 21000, priceL: 24000 },
      ];

      menuItems.forEach((item) => {
        const itemId = "item_" + item.name.toLowerCase().replace(/\s+/g, "_");
        db.prepare(
          "INSERT INTO menu_items (id, store_id, category_id, name, price_r, price_l) VALUES (?, ?, ?, ?, ?, ?)"
        ).run(
          itemId,
          storeId,
          catIds[item.category],
          item.name,
          item.priceR,
          item.priceL
        );
      });
    }
  } catch {
    // DB init failed, seed data will be used as fallback
  }
  initialized = true;
}
