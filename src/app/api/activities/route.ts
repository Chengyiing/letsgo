import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { fail, oneOf, photoUrls, readJson, str } from "@/lib/api-helpers";
import { getSessionUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/categories";
import { ensureGroupChat } from "@/lib/chats";
import { ACTIVITY_SELECT, db, mapActivity, type Row } from "@/lib/db";

export const dynamic = "force-dynamic";

const TIME_MODES = ["exact", "flexible", "range", "tbd"] as const;
const AUDIENCES = ["everyone", "undergrad", "grad"] as const;
const FLEX_VALUES = [0, 30, 60, 1440];

export async function POST(req: NextRequest) {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);
  if (!me.onboarded) return fail("Finish your profile first.", 403);

  const body = await readJson(req);
  const title = str(body.title, 80);
  const category = str(body.category, 20);
  const description = str(body.description, 300);
  const location = str(body.location, 80);
  const startsAt = Number(body.startsAt);
  const endsAtRaw = Number(body.endsAt);
  const timeMode = oneOf(body.timeMode, TIME_MODES, "exact");
  const audience = oneOf(body.audience, AUDIENCES, "everyone");
  const photos = photoUrls(body.photos, 3);
  const flexRaw = Math.round(Number(body.flexMinutes));
  const flexMinutes = FLEX_VALUES.includes(flexRaw) ? flexRaw : 0;
  const capacity = Math.round(Number(body.capacity));
  const autoAccept = body.autoAccept !== false;
  const hideMembers = body.hideMembers === true;

  if (!title) return fail("Give your plan a title.", 400);
  if (!CATEGORIES.some((c) => c.id === category)) {
    return fail("Pick a category.", 400);
  }
  if (!location) return fail("Add a meeting spot.", 400);
  if (!Number.isFinite(startsAt) || startsAt < Date.now() - 60_000) {
    return fail("Pick a time in the future.", 400);
  }
  if (!Number.isFinite(capacity) || capacity < 1 || capacity > 6) {
    return fail("Pick between 1 and 6 spots.", 400);
  }

  let endsAt: number | null = null;
  if (timeMode === "range") {
    if (!Number.isFinite(endsAtRaw) || endsAtRaw <= startsAt) {
      return fail("Pick an end date after the start.", 400);
    }
    endsAt = endsAtRaw;
  }

  const id = randomUUID();
  const now = Date.now();

  db.exec("BEGIN");
  try {
    db.prepare(
      `INSERT INTO activities (id, host_id, title, category, description, location, starts_at,
        ends_at, time_mode, flex_minutes, audience, photos, capacity, auto_accept, hide_members, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)`
    ).run(
      id,
      me.id,
      title,
      category,
      description,
      location,
      startsAt,
      endsAt,
      timeMode,
      timeMode === "flexible" ? flexMinutes : 0,
      audience,
      JSON.stringify(photos),
      capacity,
      autoAccept ? 1 : 0,
      hideMembers ? 1 : 0,
      now
    );

    // Multi-person plans get their group chat the moment they're posted.
    if (capacity > 1) {
      ensureGroupChat(db, id, me.id, now);
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  const row = db
    .prepare(`${ACTIVITY_SELECT} WHERE a.id = ?`)
    .get(id) as Row;
  return NextResponse.json({ activity: mapActivity(row) }, { status: 201 });
}
