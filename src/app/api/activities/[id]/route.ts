import { NextRequest, NextResponse } from "next/server";
import { fail, readJson } from "@/lib/api-helpers";
import { getSessionUser } from "@/lib/auth";
import { chatForActivityUser } from "@/lib/chats";
import {
  ACTIVITY_SELECT,
  db,
  mapActivity,
  mapPublicUser,
  type Row,
} from "@/lib/db";

export const dynamic = "force-dynamic";

async function loadDetail(id: string, userId: string) {
  const row = db
    .prepare(`${ACTIVITY_SELECT} WHERE a.id = ?`)
    .get(id) as Row | undefined;
  if (!row) return null;
  const activity = mapActivity(row);

  const memberRows = db
    .prepare(
      `SELECT u.* FROM requests r JOIN users u ON u.id = r.user_id
       WHERE r.activity_id = ? AND r.status = 'accepted'
       ORDER BY r.created_at ASC`
    )
    .all(id) as Row[];

  const myRequest = db
    .prepare(
      "SELECT id, status FROM requests WHERE activity_id = ? AND user_id = ?"
    )
    .get(id, userId) as Row | undefined;

  let chatId: string | null = null;
  if (myRequest?.status === "accepted") {
    chatId = chatForActivityUser(db, id, userId);
  }

  const mySwipe = db
    .prepare("SELECT id FROM swipes WHERE user_id = ? AND activity_id = ?")
    .get(userId, id);

  const isHost = activity.host.id === userId;
  const isAccepted = myRequest?.status === "accepted";
  const guestsHidden = activity.hideMembers && !isHost && !isAccepted;
  const pendingCount = isHost
    ? (
        db
          .prepare(
            "SELECT COUNT(*) AS n FROM requests WHERE activity_id = ? AND status = 'pending'"
          )
          .get(id) as { n: number }
      ).n
    : 0;

  return {
    activity,
    members: guestsHidden ? [] : memberRows.map((r) => mapPublicUser(r)),
    guestsHidden,
    isHost,
    hasSwiped: !!mySwipe,
    pendingCount,
    myRequest: myRequest ? { status: myRequest.status, chatId } : null,
  };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);

  const { id } = await context.params;
  const detail = await loadDetail(id, me.id);
  if (!detail) return fail("Plan not found.", 404);
  return NextResponse.json(detail);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);

  const { id } = await context.params;
  const body = await readJson(req);

  const row = db
    .prepare("SELECT host_id, status FROM activities WHERE id = ?")
    .get(id) as Row | undefined;
  if (!row) return fail("Plan not found.", 404);
  if (row.host_id !== me.id) {
    return fail("Only the host can change this plan.", 403);
  }

  if (body.action === "hide_members") {
    db.prepare("UPDATE activities SET hide_members = ? WHERE id = ?").run(
      body.hidden === true ? 1 : 0,
      id
    );
    const detail = await loadDetail(id, me.id);
    return NextResponse.json({ ok: true, ...detail });
  }

  if (body.action !== "cancel") return fail("Unknown action.", 400);
  if (row.status === "cancelled") {
    return NextResponse.json({ ok: true });
  }

  db.exec("BEGIN");
  try {
    db.prepare("UPDATE activities SET status = 'cancelled' WHERE id = ?").run(id);
    db.prepare(
      "UPDATE requests SET status = 'declined' WHERE activity_id = ? AND status = 'pending'"
    ).run(id);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  const detail = await loadDetail(id, me.id);
  return NextResponse.json({ ok: true, ...detail });
}
