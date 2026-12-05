import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { fail, readJson, str } from "@/lib/api-helpers";
import { getSessionUser } from "@/lib/auth";
import { ensureChatForJoin } from "@/lib/chats";
import { ACTIVITY_SELECT, db, mapActivity, type Row } from "@/lib/db";
import type { SeenSwipe } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);

  const rows = db
    .prepare(
      `SELECT s.activity_id, s.direction, s.created_at, r.status AS request_status
       FROM swipes s
       LEFT JOIN requests r ON r.activity_id = s.activity_id AND r.user_id = s.user_id
       WHERE s.user_id = ?
       ORDER BY s.created_at DESC
       LIMIT 30`
    )
    .all(me.id) as Row[];

  const seen: SeenSwipe[] = [];
  for (const row of rows) {
    const activity = db
      .prepare(`${ACTIVITY_SELECT} WHERE a.id = ?`)
      .get(row.activity_id) as Row | undefined;
    if (!activity) continue;
    seen.push({
      activity: mapActivity(activity),
      direction: row.direction === "right" ? "right" : "left",
      swipedAt: row.created_at,
      requestStatus: row.request_status ?? null,
    });
  }

  return NextResponse.json({ seen });
}

export async function POST(req: NextRequest) {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);

  const body = await readJson(req);
  const activityId = str(body.activityId, 60);
  const direction = body.direction === "right" ? "right" : "left";
  if (!activityId) return fail("Missing plan.", 400);

  const row = db
    .prepare(`${ACTIVITY_SELECT} WHERE a.id = ?`)
    .get(activityId) as Row | undefined;
  if (!row) return fail("This plan no longer exists.", 404);
  if (row.host_id === me.id) return fail("This is your own plan.", 400);

  const already = db
    .prepare("SELECT id FROM swipes WHERE user_id = ? AND activity_id = ?")
    .get(me.id, activityId);
  if (already) {
    return NextResponse.json({ ok: true, already: true, matched: false });
  }

  const now = Date.now();
  if (direction === "left") {
    db.prepare(
      "INSERT OR IGNORE INTO swipes (id, user_id, activity_id, direction, created_at) VALUES (?, ?, ?, 'left', ?)"
    ).run(randomUUID(), me.id, activityId, now);
    return NextResponse.json({ ok: true, matched: false });
  }

  if (row.status !== "open" || Number(row.starts_at) < now) {
    return fail("This plan just closed.", 409);
  }

  db.exec("BEGIN");
  try {
    db.prepare(
      "INSERT OR IGNORE INTO swipes (id, user_id, activity_id, direction, created_at) VALUES (?, ?, ?, 'right', ?)"
    ).run(randomUUID(), me.id, activityId, now);

    if (Number(row.accepted_count) >= Number(row.capacity)) {
      db.prepare("UPDATE activities SET status = 'full' WHERE id = ?").run(
        activityId
      );
      db.exec("COMMIT");
      return NextResponse.json({ ok: true, matched: false, full: true });
    }

    if (!row.auto_accept) {
      db.prepare(
        "INSERT OR IGNORE INTO requests (id, activity_id, user_id, status, created_at) VALUES (?, ?, ?, 'pending', ?)"
      ).run(randomUUID(), activityId, me.id, now);
      db.exec("COMMIT");
      return NextResponse.json({
        ok: true,
        matched: false,
        requested: true,
      });
    }

    db.prepare(
      "INSERT OR IGNORE INTO requests (id, activity_id, user_id, status, created_at) VALUES (?, ?, ?, 'accepted', ?)"
    ).run(randomUUID(), activityId, me.id, now);

    const chatId = ensureChatForJoin(
      db,
      activityId,
      row.host_id,
      me.id,
      Number(row.capacity),
      now
    );

    const count = db
      .prepare(
        "SELECT COUNT(*) AS n FROM requests WHERE activity_id = ? AND status = 'accepted'"
      )
      .get(activityId) as { n: number };

    if (count.n >= Number(row.capacity)) {
      db.prepare("UPDATE activities SET status = 'full' WHERE id = ?").run(
        activityId
      );
      db.prepare(
        "UPDATE requests SET status = 'declined' WHERE activity_id = ? AND status = 'pending'"
      ).run(activityId);
    }

    db.exec("COMMIT");
    return NextResponse.json({ ok: true, matched: true, chatId });
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
