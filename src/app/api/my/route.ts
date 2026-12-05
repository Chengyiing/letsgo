import { NextResponse } from "next/server";
import { fail } from "@/lib/api-helpers";
import { getSessionUser } from "@/lib/auth";
import { ACTIVITY_SELECT, db, mapActivity, type Row } from "@/lib/db";
import type { MyData } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);

  const postedRows = db
    .prepare(
      `${ACTIVITY_SELECT} WHERE a.host_id = ? ORDER BY a.starts_at ASC`
    )
    .all(me.id) as Row[];

  const posted = postedRows.map((row) => {
    const pending = db
      .prepare(
        "SELECT COUNT(*) AS n FROM requests WHERE activity_id = ? AND status = 'pending'"
      )
      .get(row.id) as { n: number };
    return { activity: mapActivity(row), pendingCount: pending.n };
  });

  const joinedSelect = ACTIVITY_SELECT.replace(
    "SELECT a.*,",
    "SELECT a.*, r.status AS request_status,"
  );
  const joinedRows = db
    .prepare(
      `${joinedSelect}
       JOIN requests r ON r.activity_id = a.id AND r.user_id = ?
       WHERE r.status IN ('accepted', 'pending')
       ORDER BY a.starts_at ASC`
    )
    .all(me.id) as Row[];

  const chatStmt = db.prepare(
    `SELECT c.id FROM chats c
     JOIN chat_members cm ON cm.chat_id = c.id AND cm.user_id = ?
     WHERE c.activity_id = ?`
  );

  const data: MyData = {
    posted,
    joined: joinedRows.map((row) => {
      const status = row.request_status as "accepted" | "pending";
      const chat =
        status === "accepted"
          ? (chatStmt.get(me.id, row.id) as { id: string } | undefined)
          : undefined;
      return {
        activity: mapActivity(row),
        chatId: chat?.id ?? null,
        status,
      };
    }),
  };

  return NextResponse.json(data);
}
