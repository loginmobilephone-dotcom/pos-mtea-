import { getDb, isUsingD1 } from "@/lib/init-db";
import type { UnifiedDb } from "@/lib/init-db";

export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
  rowCount: number;
  lastInsertRowid?: string | number;
}

export interface RunResult {
  changes: number;
  lastInsertRowid?: string | number;
}

export async function dbGet<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T | null> {
  const db = getDb();
  if (isUsingD1()) {
    const d1Db = db as import("@/lib/db-d1").D1Db;
    const result = await d1Db.prepare(sql).get(...params);
    return result as T | null;
  } else {
    const sqliteDb = db as import("@/lib/init-db").SqliteDb;
    return sqliteDb.prepare(sql).get(...params) as T | null;
  }
}

export async function dbAll<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  const db = getDb();
  if (isUsingD1()) {
    const d1Db = db as import("@/lib/db-d1").D1Db;
    const result = await d1Db.prepare(sql).all(...params);
    return result as T[];
  } else {
    const sqliteDb = db as import("@/lib/init-db").SqliteDb;
    return sqliteDb.prepare(sql).all(...params) as T[];
  }
}

export async function dbRun(
  sql: string,
  params: unknown[] = []
): Promise<RunResult> {
  const db = getDb();
  if (isUsingD1()) {
    const d1Db = db as import("@/lib/db-d1").D1Db;
    const result = await d1Db.prepare(sql).run(...params);
    return {
      changes: result.meta.rows_written,
      lastInsertRowid: result.meta.last_row_id,
    };
  } else {
    const sqliteDb = db as import("@/lib/init-db").SqliteDb;
    const result = sqliteDb.prepare(sql).run(...params) as { changes: number; lastInsertRowid?: string | number };
    return {
      changes: result.changes,
      lastInsertRowid: result.lastInsertRowid,
    };
  }
}

export async function dbExec(sql: string): Promise<void> {
  const db = getDb();
  if (isUsingD1()) {
    const d1Db = db as import("@/lib/db-d1").D1Db;
    await d1Db.exec(sql);
  } else {
    const sqliteDb = db as import("@/lib/init-db").SqliteDb;
    sqliteDb.exec(sql);
  }
}

export async function dbTransaction<T>(
  callback: (tx: {
    get: typeof dbGet;
    all: typeof dbAll;
    run: typeof dbRun;
    exec: typeof dbExec;
  }) => Promise<T>
): Promise<T> {
  if (isUsingD1()) {
    // D1 doesn't support explicit transactions in the same way
    // We'll just run sequentially
    return callback({
      get: dbGet,
      all: dbAll,
      run: dbRun,
      exec: dbExec,
    });
  } else {
    const db = getDb() as import("@/lib/init-db").SqliteDb;
    db.exec("BEGIN TRANSACTION");
    try {
      const result = await callback({
        get: dbGet,
        all: dbAll,
        run: dbRun,
        exec: dbExec,
      });
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
}