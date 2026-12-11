import type { D1Database, D1PreparedStatement, D1Result } from "@cloudflare/workers-types";

export interface D1Db {
  prepare: (sql: string) => D1PreparedStatementWrapper;
  exec: (sql: string) => void;
  close: () => void;
  open: boolean;
  pragma: (mode: string) => void;
}

export interface D1PreparedStatementWrapper {
  bind: (...args: unknown[]) => D1PreparedStatementWrapper;
  run: (...args: unknown[]) => Promise<D1ResultWrapper>;
  get: (...args: unknown[]) => Promise<Record<string, unknown> | null>;
  all: (...args: unknown[]) => Promise<Record<string, unknown>[]>;
}

export interface D1ResultWrapper {
  success: boolean;
  meta: {
    duration: number;
    rows_read: number;
    rows_written: number;
    last_row_id?: number | string;
  };
  results: Record<string, unknown>[];
}

let d1Instance: D1Database | null = null;
let dbInstance: D1Db | null = null;

export function setD1Database(db: D1Database) {
  d1Instance = db;
  dbInstance = null;
}

function wrapStatement(stmt: D1PreparedStatement): D1PreparedStatementWrapper {
  return {
    bind: (...args: unknown[]) => {
      stmt.bind(...args);
      return wrapStatement(stmt);
    },
    run: async (...args: unknown[]) => {
      const result = await stmt.bind(...args).run();
      return {
        success: result.success,
        meta: {
          duration: 0,
          rows_read: result.meta?.rows_read || 0,
          rows_written: result.meta?.rows_written || 0,
          last_row_id: result.meta?.last_row_id,
        },
        results: result.results || [],
      };
    },
    get: async (...args: unknown[]) => {
      const result = await stmt.bind(...args).first();
      return result || null;
    },
    all: async (...args: unknown[]) => {
      const result = await stmt.bind(...args).all();
      return result.results || [];
    },
  };
}

export function getD1Db(): D1Db {
  if (!d1Instance) {
    throw new Error("D1 Database not initialized. Call setD1Database() first.");
  }

  if (dbInstance) {
    return dbInstance;
  }

  dbInstance = {
    open: true,
    pragma: (_mode: string) => {
      // D1 handles pragmas automatically, no-op
    },
    prepare: (sql: string) => {
      const stmt = d1Instance!.prepare(sql);
      return wrapStatement(stmt);
    },
    exec: (sql: string) => {
      d1Instance!.exec(sql);
    },
    close: () => {
      if (dbInstance) {
        dbInstance.open = false;
      }
    },
  };

  return dbInstance;
}

export async function runMigrations(d1: D1Database): Promise<void> {
  await d1.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      applied_at TEXT DEFAULT (datetime('now'))
    );
  `);

  const applied = await d1
    .prepare("SELECT name FROM _migrations")
    .all()
    .then((r: { results: Array<Record<string, unknown>> }) => r.results.map((row) => row.name as string));

  const migrations = [
    { name: "0001_initial_schema", sql: await fetchMigration("0001_initial_schema.sql") },
    { name: "0002_seed_data", sql: await fetchMigration("0002_seed_data.sql") },
  ];

  for (const migration of migrations) {
    if (!applied.includes(migration.name)) {
      await d1.exec(migration.sql);
      await d1.prepare("INSERT INTO _migrations (name) VALUES (?)").bind(migration.name).run();
    }
  }
}

async function fetchMigration(name: string): Promise<string> {
  try {
    const response = await fetch(`/migrations/${name}`);
    if (response.ok) {
      return await response.text();
    }
  } catch {
    // Migration file not accessible via fetch, will be applied via wrangler
  }
  return "";
}