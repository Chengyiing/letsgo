import { NextRequest, NextResponse } from "next/server";
import { fail, readJson } from "@/lib/api-helpers";
import { getSessionUser } from "@/lib/auth";
import { ensureChatForJoin } from "@/lib/chats";
import { db, type Row } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);

  const { id } = await context.params;
  const body = await readJson(req);
  const action = body.action === "accept" ? "accept" : "decline";

  const request = db
    .prepare(
      `SELECT r.*, a.host_id, a.capacity, a.status AS activity_status
       FROM requests r JOIN activities a ON a.id = r.activity_id
       WHERE r.id = ?`
    )
    .get(id) as Row | undefined;

  if (!request) return fail("Request not found.", 404);
  if (request.host_id !== me.id) {
    return fail("Only the host can respond to this request.", 403);
  }
  if (request.status !== "pending") {
    return fail("This request was already handled.", 409);
  }

  if (action === "decline") {
    db.prepare("UPDATE requests SET status = 'declined' WHERE id = ?").run(id);
    return NextResponse.json({ ok: true });
  }

  if (request.activity_status !== "open") {
    return fail("This plan is already full.", 409);
  }

  const count = db
    .prepare(
      "SELECT COUNT(*) AS n FROM requests WHERE activity_id = ? AND status = 'accepted'"
    )
    .get(request.activity_id) as { n: number };
  if (count.n >= Number(request.capacity)) {
    return fail("This plan is already full.", 409);
  }

  db.exec("BEGIN");
  try {
    db.prepare("UPDATE requests SET status = 'accepted' WHERE id = ?").run(id);

    const chatId = ensureChatForJoin(
      db,
      request.activity_id,
      me.id,
      request.user_id,
      Number(request.capacity)
    );

    const after = db
      .prepare(
        "SELECT COUNT(*) AS n FROM requests WHERE activity_id = ? AND status = 'accepted'"
      )
      .get(request.activity_id) as { n: number };

    if (after.n >= Number(request.capacity)) {
      db.prepare("UPDATE activities SET status = 'full' WHERE id = ?").run(
        request.activity_id
      );
      db.prepare(
        "UPDATE requests SET status = 'declined' WHERE activity_id = ? AND status = 'pending'"
      ).run(request.activity_id);
    }

    db.exec("COMMIT");
    return NextResponse.json({ ok: true, chatId });
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
