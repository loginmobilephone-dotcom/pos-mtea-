import { NextResponse } from "next/server";
import { ensureInit, getDb, getInitError, isUsingD1 } from "@/lib/init-db";

export const dynamic = "force-dynamic";

export async function GET() {
  const info: {
    d1: boolean;
    stores: number | null;
    initError: string | null;
    queryError: string | null;
  } = { d1: false, stores: null, initError: null, queryError: null };

  let db: ReturnType<typeof getDb> | null = null;
  try {
    await ensureInit();
    info.d1 = isUsingD1();
    info.initError = getInitError();
    db = getDb();
  } catch (error) {
    info.initError = error instanceof Error ? error.message : String(error);
  }

  if (db) {
    try {
      const row = await (db as unknown as {
        prepare: (sql: string) => { get: () => Promise<{ c?: number } | null> };
      })
        .prepare("SELECT COUNT(*) as c FROM stores")
        .get();
      info.stores = row?.c ?? null;
    } catch (error) {
      info.queryError = error instanceof Error ? error.message : String(error);
    }
  }

  return NextResponse.json(info);
}
