import { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api-helpers";
import { getSessionUser } from "@/lib/auth";
import { withdrawFromPlan } from "@/lib/chats";
import { db, type Row } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);

  const { id } = await context.params;
  const chat = db
    .prepare(
      `SELECT c.id, c.activity_id, a.host_id
       FROM chats c
       JOIN activities a ON a.id = c.activity_id
       JOIN chat_members cm ON cm.chat_id = c.id AND cm.user_id = ?
       WHERE c.id = ?`
    )
    .get(me.id, id) as Row | undefined;
  if (!chat) return fail("Chat not found.", 404);
  if (chat.host_id === me.id) {
    return fail("Hosts can't leave their own plan — cancel it instead.", 403);
  }

  db.exec("BEGIN");
  try {
    withdrawFromPlan(db, chat.activity_id, me.id);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return NextResponse.json({ ok: true });
}
