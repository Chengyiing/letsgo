import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const NAME = /^[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$/i;
const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ file: string }> }
) {
  const { file } = await context.params;
  if (!NAME.test(file)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const ext = file.split(".").pop()!.toLowerCase();
  try {
    const data = await readFile(
      path.join(process.cwd(), "data", "uploads", file)
    );
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": MIME[ext],
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
}
