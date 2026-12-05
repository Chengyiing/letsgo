import { NextRequest, NextResponse } from "next/server";
import {
  fail,
  optionalInt,
  photoUrls,
  readJson,
  str,
  strArray,
} from "@/lib/api-helpers";
import { getSessionUser } from "@/lib/auth";
import { db, mapUser } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);

  const pending = db
    .prepare(
      `SELECT COUNT(*) AS n FROM requests r
       JOIN activities a ON a.id = r.activity_id
       WHERE a.host_id = ? AND r.status = 'pending' AND a.status != 'cancelled'`
    )
    .get(me.id) as { n: number };

  return NextResponse.json({ user: me, pendingRequests: pending.n });
}

export async function PATCH(req: NextRequest) {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);

  const body = await readJson(req);
  const name = str(body.name, 40);
  const year = str(body.year, 30);
  const major = str(body.major, 60);
  const bio = str(body.bio, 200);
  const interests = strArray(body.interests, 10);
  const photos = photoUrls(body.photos, 4);
  const age = optionalInt(body.age, 16, 99);
  const gender =
    typeof body.gender === "string" &&
    ["woman", "man", "nonbinary"].includes(body.gender)
      ? (body.gender as string)
      : null;
  const relationshipStatus =
    typeof body.relationshipStatus === "string" &&
    ["single", "taken", "complicated"].includes(body.relationshipStatus)
      ? (body.relationshipStatus as string)
      : null;
  const showRelationship = body.showRelationship === true;
  const openToDating = body.openToDating === true;
  const onboard = body.onboarded === true;

  if (onboard && (!name || !year)) {
    return fail("Add your name and year to finish your profile.", 400);
  }

  db.prepare(
    `UPDATE users SET name = ?, year = ?, major = ?, bio = ?, interests = ?, photos = ?,
       age = ?, gender = ?, relationship_status = ?, show_relationship = ?, open_to_dating = ?,
       onboarded = ?
     WHERE id = ?`
  ).run(
    name,
    year,
    major,
    bio,
    JSON.stringify(interests),
    JSON.stringify(photos),
    age,
    gender,
    relationshipStatus,
    showRelationship ? 1 : 0,
    openToDating ? 1 : 0,
    onboard || me.onboarded ? 1 : 0,
    me.id
  );

  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(me.id);
  return NextResponse.json({ user: mapUser(row as Record<string, any>) });
}
