import { NextResponse } from "next/server";
import { fail } from "@/lib/api-helpers";
import { getSessionUser } from "@/lib/auth";
import { db, mapPublicUser, type Row } from "@/lib/db";
import type { ChatSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);

  const rows = db
    .prepare(
      `SELECT c.id, c.kind, c.activity_id, c.created_at,
              a.title AS activity_title, a.category, a.starts_at,
              (SELECT m.text FROM messages m WHERE m.chat_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_text,
              (SELECT m.created_at FROM messages m WHERE m.chat_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_at,
              (SELECT u.name FROM messages m JOIN users u ON u.id = m.sender_id
                WHERE m.chat_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_sender_name,
              (SELECT COUNT(*) FROM chat_members x WHERE x.chat_id = c.id) AS member_count
       FROM chats c
       JOIN activities a ON a.id = c.activity_id
       JOIN chat_members cm ON cm.chat_id = c.id AND cm.user_id = ?
       ORDER BY COALESCE(
         (SELECT MAX(m.created_at) FROM messages m WHERE m.chat_id = c.id),
         c.created_at
       ) DESC`
    )
    .all(me.id) as Row[];

  const memberStmt = db.prepare(
    `SELECT u.* FROM chat_members cm JOIN users u ON u.id = cm.user_id
     WHERE cm.chat_id = ? AND cm.user_id != ?
     ORDER BY cm.created_at ASC`
  );

  const chats: ChatSummary[] = rows.map((row) => {
    const members = (memberStmt.all(row.id, me.id) as Row[]).map((r) =>
      mapPublicUser(r)
    );
    return {
      id: row.id,
      kind: row.kind,
      activityId: row.activity_id,
      activityTitle: row.activity_title,
      category: row.category,
      startsAt: row.starts_at,
      members,
      memberCount: Number(row.member_count ?? 0),
      lastText: row.last_text ?? null,
      lastAt: row.last_at ?? null,
      lastSenderName: row.last_sender_name ?? null,
    };
  });

  return NextResponse.json({ chats });
}
