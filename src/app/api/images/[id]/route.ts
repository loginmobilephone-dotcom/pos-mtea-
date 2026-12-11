import { NextResponse } from "next/server";
import { getDb, ensureInit } from "@/lib/init-db";
import { dbGet } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureInit();
    const { id } = await params;
    const image = await dbGet(
      "SELECT content_type, data_base64 FROM images WHERE id = ?",
      [id]
    ) as { content_type: string; data_base64: string } | undefined;

    if (!image) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    // Extract base64 data from data URL
    const base64 = image.data_base64.split(",")[1] || image.data_base64;
    const buffer = Buffer.from(base64, "base64");

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": image.content_type,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }
}