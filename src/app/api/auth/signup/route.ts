import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { fail, readJson, str } from "@/lib/api-helpers";
import {
  createSession,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/lib/auth";
import { db, mapUser } from "@/lib/db";
import { hashPassword } from "@/lib/password";

const CMU_EMAIL = /^[a-z0-9._%+-]+@(andrew\.)?cmu\.edu$/i;

export async function POST(req: NextRequest) {
  const body = await readJson(req);
  const email = str(body.email, 120).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";

  if (!CMU_EMAIL.test(email)) {
    return fail("Use your CMU email (@andrew.cmu.edu or @cmu.edu).", 400);
  }
  if (password.length < 6) {
    return fail("Password must be at least 6 characters.", 400);
  }

  const existing = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(email);
  if (existing) {
    return fail("An account with this email already exists. Try signing in.", 409);
  }

  const id = randomUUID();
  db.prepare(
    `INSERT INTO users (id, email, password_hash, name, year, major, bio, interests, onboarded, created_at)
     VALUES (?, ?, ?, '', '', '', '', '[]', 0, ?)`
  ).run(id, email, hashPassword(password), Date.now());

  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  const { token, maxAge } = createSession(id);
  const res = NextResponse.json({
    user: mapUser(row as Record<string, any>),
  });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(maxAge));
  return res;
}
