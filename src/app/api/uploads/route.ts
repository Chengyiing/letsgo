import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api-helpers";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const MAX_BYTES = 6 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(req: NextRequest) {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("Send the image as multipart/form-data.", 400);
  }

  const file = form.get("file");
  if (!(file instanceof File)) return fail("Missing image file.", 400);
  const ext = TYPES[file.type];
  if (!ext) return fail("Use a JPG, PNG, or WebP image.", 400);
  if (file.size > MAX_BYTES) return fail("Image must be under 6 MB.", 400);

  const buffer = Buffer.from(await file.arrayBuffer());
  const name = `${randomUUID()}.${ext}`;
  const dir = path.join(process.cwd(), "data", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), buffer);

  return NextResponse.json({ url: `/api/uploads/${name}` }, { status: 201 });
}
