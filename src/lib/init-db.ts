import path from "path";
import fs from "fs";
import { hashPassword } from "@/lib/password";
import { getD1Db, setD1Database, type D1Db } from "@/lib/db-d1";

let Database: SqliteDb | null = null;

export type SqliteDb = {
  pragma: (mode: string) => void;
  prepare: (sql: string) => {
    run: (...args: unknown[]) => unknown;
    get: (...args: unknown[]) => unknown;
    all: (...args: unknown[]) => any;
  };
  exec: (sql: string) => void;
  close: () => void;
  open?: boolean;
};

export type UnifiedDb = SqliteDb | D1Db;

let dbInstance: UnifiedDb | null = null;
let useD1 = false;

const DATA_DIR = path.join(process.cwd(), "data");
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch {
  // read-only filesystem, ignore
}

const DB_PATH = path.join(DATA_DIR, "pos.db");

export function setD1Binding(db: unknown) {
  if (db && typeof db === "object" && "prepare" in db) {
    setD1Database(db as import("@cloudflare/workers-types").D1Database);
    useD1 = true;
    dbInstance = null;
  }
}

function getLocalDb(): SqliteDb {
  if (dbInstance && !useD1 && dbInstance.open === false) {
    dbInstance = null;
  }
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
  return dbInstance as SqliteDb;
}

export function getDb(): UnifiedDb {
  bindWorkerDatabase();
  if (useD1) {
    return getD1Db();
  }
  return getLocalDb();
}

export let initialized = false;
let initError: string | null = null;

export function getInitError() {
  return initError;
}

async function runSchema(db: UnifiedDb) {
  const schema = `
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
      promo_type TEXT DEFAULT 'none',
      stock INTEGER,
      low_stock_threshold INTEGER DEFAULT 5,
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
      discount_amount INTEGER DEFAULT 0,
      ppn_amount INTEGER NOT NULL,
      net_amount INTEGER NOT NULL,
      grand_total INTEGER NOT NULL,
      cash_amount INTEGER DEFAULT 0,
      change_amount INTEGER DEFAULT 0,
      customer_name TEXT,
      customer_phone TEXT,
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
      is_voided INTEGER DEFAULT 0,
      void_reason TEXT,
      voided_at TEXT,
      promo_type TEXT DEFAULT 'none',
      linked_item_id TEXT,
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

    CREATE TABLE IF NOT EXISTS images (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      content_type TEXT NOT NULL,
      data_base64 TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_menu_items_store_id ON menu_items(store_id);
    CREATE INDEX IF NOT EXISTS idx_menu_items_category_id ON menu_items(category_id);
    CREATE INDEX IF NOT EXISTS idx_menu_items_is_active ON menu_items(is_active);
    CREATE INDEX IF NOT EXISTS idx_transactions_store_id ON transactions(store_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at);
    CREATE INDEX IF NOT EXISTS idx_transaction_items_transaction_id ON transaction_items(transaction_id);
    CREATE INDEX IF NOT EXISTS idx_transaction_toppings_transaction_item_id ON transaction_toppings(transaction_item_id);
    CREATE INDEX IF NOT EXISTS idx_categories_store_id ON categories(store_id);
    CREATE INDEX IF NOT EXISTS idx_toppings_store_id ON toppings(store_id);
    CREATE INDEX IF NOT EXISTS idx_users_store_id ON users(store_id);
    CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
  `;

  if (useD1) {
    const d1Db = db as D1Db;
    const statements = schema.split(";").filter((s) => s.trim());
    for (const stmt of statements) {
      if (stmt.trim()) {
        // D1 splits exec() input on newlines, so keep each statement on one line.
        await d1Db.exec(stmt.replace(/\s+/g, " ").trim());
      }
    }
  } else {
    const sqliteDb = db as SqliteDb;
    sqliteDb.exec(schema);
  }
}

async function runMigrations(db: UnifiedDb) {
  if (useD1) {
    const d1Db = db as D1Db;
    // Check and add is_voided column
    try {
      const txColumns = await d1Db
        .prepare("PRAGMA table_info(transactions)")
        .all() as { name: string }[];
      const hasVoided = txColumns.some((c) => c.name === "is_voided");
      if (!hasVoided) {
        await d1Db.prepare("ALTER TABLE transactions ADD COLUMN is_voided INTEGER DEFAULT 0").run();
      }
      const hasCustomerName = txColumns.some((c) => c.name === "customer_name");
      if (!hasCustomerName) {
        await d1Db.prepare("ALTER TABLE transactions ADD COLUMN customer_name TEXT").run();
      }
      const hasCustomerPhone = txColumns.some((c) => c.name === "customer_phone");
      if (!hasCustomerPhone) {
        await d1Db.prepare("ALTER TABLE transactions ADD COLUMN customer_phone TEXT").run();
      }
      const hasDiscount = txColumns.some((c) => c.name === "discount_amount");
      if (!hasDiscount) {
        await d1Db.prepare("ALTER TABLE transactions ADD COLUMN discount_amount INTEGER DEFAULT 0").run();
      }
    } catch {
      // Ignore migration errors
    }

    // Check and add image_url column
    try {
      const miColumns = await d1Db
        .prepare("PRAGMA table_info(menu_items)")
        .all() as { name: string }[];
      const hasImage = miColumns.some((c) => c.name === "image_url");
      if (!hasImage) {
        await d1Db.prepare("ALTER TABLE menu_items ADD COLUMN image_url TEXT").run();
      }
      const hasPromo = miColumns.some((c) => c.name === "promo_type");
      if (!hasPromo) {
        await d1Db.prepare("ALTER TABLE menu_items ADD COLUMN promo_type TEXT DEFAULT 'none'").run();
      }
      if (!miColumns.some((c) => c.name === "stock")) {
        await d1Db.prepare("ALTER TABLE menu_items ADD COLUMN stock INTEGER").run();
      }
      if (!miColumns.some((c) => c.name === "low_stock_threshold")) {
        await d1Db.prepare("ALTER TABLE menu_items ADD COLUMN low_stock_threshold INTEGER DEFAULT 5").run();
      }
    } catch {
      // Ignore migration errors
    }

    // Check and add void columns to transaction_items
    try {
      const tiColumns = await d1Db
        .prepare("PRAGMA table_info(transaction_items)")
        .all() as { name: string }[];
      if (!tiColumns.some((c) => c.name === "is_voided")) {
        await d1Db.prepare("ALTER TABLE transaction_items ADD COLUMN is_voided INTEGER DEFAULT 0").run();
      }
      if (!tiColumns.some((c) => c.name === "void_reason")) {
        await d1Db.prepare("ALTER TABLE transaction_items ADD COLUMN void_reason TEXT").run();
      }
      if (!tiColumns.some((c) => c.name === "voided_at")) {
        await d1Db.prepare("ALTER TABLE transaction_items ADD COLUMN voided_at TEXT").run();
      }
      if (!tiColumns.some((c) => c.name === "promo_type")) {
        await d1Db.prepare("ALTER TABLE transaction_items ADD COLUMN promo_type TEXT DEFAULT 'none'").run();
      }
      if (!tiColumns.some((c) => c.name === "linked_item_id")) {
        await d1Db.prepare("ALTER TABLE transaction_items ADD COLUMN linked_item_id TEXT").run();
      }
    } catch {
      // Ignore migration errors
    }
  } else {
    const sqliteDb = db as SqliteDb;
    // Migration: add is_voided column to existing transactions table
    const txColumns = sqliteDb
      .prepare("PRAGMA table_info(transactions)")
      .all() as { name: string }[];
    const hasVoided = txColumns.some((c) => c.name === "is_voided");
    if (!hasVoided) {
      sqliteDb.prepare("ALTER TABLE transactions ADD COLUMN is_voided INTEGER DEFAULT 0").run();
    }

    // Migration: add customer columns to existing transactions table
    const hasCustomerName = txColumns.some((c) => c.name === "customer_name");
    if (!hasCustomerName) {
      sqliteDb.prepare("ALTER TABLE transactions ADD COLUMN customer_name TEXT").run();
    }
    const hasCustomerPhone = txColumns.some((c) => c.name === "customer_phone");
    if (!hasCustomerPhone) {
      sqliteDb.prepare("ALTER TABLE transactions ADD COLUMN customer_phone TEXT").run();
    }

    const hasDiscount = txColumns.some((c) => c.name === "discount_amount");
    if (!hasDiscount) {
      sqliteDb.prepare("ALTER TABLE transactions ADD COLUMN discount_amount INTEGER DEFAULT 0").run();
    }

    // Migration: add image_url column to existing menu_items table
    const miColumns = sqliteDb
      .prepare("PRAGMA table_info(menu_items)")
      .all() as { name: string }[];
    const hasImage = miColumns.some((c) => c.name === "image_url");
    if (!hasImage) {
      sqliteDb.prepare("ALTER TABLE menu_items ADD COLUMN image_url TEXT").run();
    }

    const hasPromo = miColumns.some((c) => c.name === "promo_type");
    if (!hasPromo) {
      sqliteDb.prepare("ALTER TABLE menu_items ADD COLUMN promo_type TEXT DEFAULT 'none'").run();
    }

    if (!miColumns.some((c) => c.name === "stock")) {
      sqliteDb.prepare("ALTER TABLE menu_items ADD COLUMN stock INTEGER").run();
    }
    if (!miColumns.some((c) => c.name === "low_stock_threshold")) {
      sqliteDb.prepare("ALTER TABLE menu_items ADD COLUMN low_stock_threshold INTEGER DEFAULT 5").run();
    }

    // Migration: add void columns to existing transaction_items table
    const tiColumns = sqliteDb
      .prepare("PRAGMA table_info(transaction_items)")
      .all() as { name: string }[];
    if (!tiColumns.some((c) => c.name === "is_voided")) {
      sqliteDb.prepare("ALTER TABLE transaction_items ADD COLUMN is_voided INTEGER DEFAULT 0").run();
    }
    if (!tiColumns.some((c) => c.name === "void_reason")) {
      sqliteDb.prepare("ALTER TABLE transaction_items ADD COLUMN void_reason TEXT").run();
    }
    if (!tiColumns.some((c) => c.name === "voided_at")) {
      sqliteDb.prepare("ALTER TABLE transaction_items ADD COLUMN voided_at TEXT").run();
    }
    if (!tiColumns.some((c) => c.name === "promo_type")) {
      sqliteDb.prepare("ALTER TABLE transaction_items ADD COLUMN promo_type TEXT DEFAULT 'none'").run();
    }
    if (!tiColumns.some((c) => c.name === "linked_item_id")) {
      sqliteDb.prepare("ALTER TABLE transaction_items ADD COLUMN linked_item_id TEXT").run();
    }
  }
}

async function seedData(db: UnifiedDb) {
  const storeId = "store_default";

  const run = async (sql: string, params: unknown[]) => {
    if (useD1) {
      await (db as D1Db).prepare(sql).run(...params);
    } else {
      (db as SqliteDb).prepare(sql).run(...params);
    }
  };

  const get = async (sql: string, params: unknown[]) => {
    if (useD1) {
      return await (db as D1Db).prepare(sql).get(...params);
    } else {
      return (db as SqliteDb).prepare(sql).get(...params);
    }
  };

  const count = async (table: string) =>
    ((await get(`SELECT COUNT(*) as cnt FROM ${table}`, [])) as { cnt: number }).cnt;

  if ((await count("stores")) === 0) {
    await run(
      "INSERT INTO stores (id, name, address, phone, tagline, logo_url, ppn_rate) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [storeId, "M - Tea For Every Mood", "", "+62 0123 4567 890", "TEA FOR EVERY MOOD", "", 0.11]
    );
  }

  if ((await count("users")) === 0) {
    await run(
      "INSERT INTO users (id, store_id, username, password_hash, role) VALUES (?, ?, ?, ?, ?)",
      ["user_admin", storeId, "admin", await hashPassword("admin123"), "admin"]
    );

    await run(
      "INSERT INTO users (id, store_id, username, password_hash, role) VALUES (?, ?, ?, ?, ?)",
      ["user_kasir", storeId, "kasir", await hashPassword("kasir123"), "kasir"]
    );
  }

  const categories = [
    "Original Tea", "Latte", "High Fruit Tea", "Fruit Tea",
    "Yogurt Tea", "Milk Tea",
  ];
  const catIds: Record<string, string> = {};
  for (const catName of categories) {
    catIds[catName] = "cat_" + catName.toLowerCase().replace(/\s+/g, "_");
  }

  if ((await count("categories")) === 0) {
    for (const catName of categories) {
      await run(
        "INSERT INTO categories (id, store_id, name) VALUES (?, ?, ?)",
        [catIds[catName], storeId, catName]
      );
    }
  }

  const toppingNames = [
    "Original Bubble", "Egg Pudding", "Grass Jelly", "Rainbow Jelly",
    "Popping Pearls", "Redbean",
  ];

  if ((await count("toppings")) === 0) {
    for (const toppingName of toppingNames) {
      const topId = "top_" + toppingName.toLowerCase().replace(/\s+/g, "_");
      await run(
        "INSERT INTO toppings (id, store_id, name, price) VALUES (?, ?, ?, ?)",
        [topId, storeId, toppingName, 5000]
      );
    }
  }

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

  if ((await count("menu_items")) === 0) {
    for (const item of menuItems) {
      const itemId = "item_" + item.name.toLowerCase().replace(/\s+/g, "_");
      await run(
        "INSERT INTO menu_items (id, store_id, category_id, name, price_r, price_l) VALUES (?, ?, ?, ?, ?, ?)",
        [itemId, storeId, catIds[item.category], item.name, item.priceR, item.priceL]
      );
    }
  }
}

function bindWorkerDatabase() {
  if (useD1) return;
  // OpenNext stores the Cloudflare context on a global symbol, so we can
  // read the D1 binding without importing the adapter into every route.
  const context = (globalThis as Record<symbol, { env?: { DB?: unknown } } | undefined>)[
    Symbol.for("__cloudflare-context__")
  ];
  const binding = context?.env?.DB;
  if (binding) setD1Binding(binding);
}

export async function ensureInit() {
  bindWorkerDatabase();
  if (initialized) return;

  if (!useD1 && !Database) {
    try {
      // @ts-expect-error - better-sqlite3 is optional, only used for local dev
      const mod = await import("better-sqlite3");
      Database = (mod.default || mod) as SqliteDb;
    } catch {
      Database = null;
    }
  }

  if (!useD1 && !Database) {
    initialized = true;
    return;
  }

  try {
    const db = getDb();
    if (!db) {
      initialized = true;
      return;
    }

    await runSchema(db);
    await runMigrations(db);
    await seedData(db);
  } catch (error) {
    initError = error instanceof Error ? error.message : String(error);
  }
  initialized = true;
}

export function isUsingD1(): boolean {
  return useD1;
}