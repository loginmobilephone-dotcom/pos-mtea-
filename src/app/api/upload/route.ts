import { NextResponse } from "next/server";
import { getDb, ensureInit } from "@/lib/init-db";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { PosSession } from "@/lib/session";
import { dbGet, dbRun } from "@/lib/db";

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get("pos_session")?.value;
  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const payload = await verifyToken(token);
  if (!payload) {
    return NextResponse.json({ error: "Session expired" }, { status: 401 });
  }

  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "No file" }, { status: 400 });

  // Limit file size to 1MB for D1 storage
  if (file.size > 1024 * 1024) {
    return NextResponse.json({ error: "File too large (max 1MB)" }, { status: 400 });
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const base64 = buffer.toString("base64");
  const dataUrl = `data:${file.type || "image/jpeg"};base64,${base64}`;

  try {
    await ensureInit();
    const id = "img_" + Date.now() + "_" + Math.random().toString(36).slice(2);
    await dbRun(
      "INSERT INTO images (id, filename, content_type, data_base64, created_at) VALUES (?, ?, ?, ?, datetime('now'))",
      [id, file.name, file.type || "image/jpeg", dataUrl]
    );
    return NextResponse.json({ url: `/api/images/${id}` });
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }
}