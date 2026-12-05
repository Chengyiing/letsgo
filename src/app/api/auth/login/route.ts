import { NextRequest, NextResponse } from "next/server";
import { fail, readJson, str } from "@/lib/api-helpers";
import {
  createSession,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/lib/auth";
import { db, mapUser } from "@/lib/db";
import { verifyPassword } from "@/lib/password";

export async function POST(req: NextRequest) {
  const body = await readJson(req);
  const email = str(body.email, 120).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";

  const row = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(email);
  if (
    !row ||
    !verifyPassword(password, String((row as any).password_hash ?? ""))
  ) {
    return fail("Email or password is incorrect.", 401);
  }

  const user = mapUser(row as Record<string, any>);
  const { token, maxAge } = createSession(user.id);
  const res = NextResponse.json({ user });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(maxAge));
  return res;
}
