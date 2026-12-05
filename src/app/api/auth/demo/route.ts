import { NextResponse } from "next/server";
import { fail } from "@/lib/api-helpers";
import {
  createSession,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/lib/auth";
import { db, mapUser } from "@/lib/db";

export async function POST() {
  const row = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get("demo@andrew.cmu.edu");
  if (!row) return fail("Demo account is not available.", 404);

  const user = mapUser(row as Record<string, any>);
  const { token, maxAge } = createSession(user.id);
  const res = NextResponse.json({ user });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(maxAge));
  return res;
}
