import { NextResponse } from "next/server";
import { fail } from "@/lib/api-helpers";
import { getSessionUser } from "@/lib/auth";
import { db, mapPublicUser, type Row } from "@/lib/db";
import type { IncomingRequest } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);

  const rows = db
    .prepare(
      `SELECT r.id, r.status, r.created_at,
              u.id AS user_id, u.name AS user_name, u.year AS user_year, u.major AS user_major,
              u.photos AS user_photos, u.age AS user_age, u.gender AS user_gender,
              u.relationship_status AS user_relationship_status,
              u.show_relationship AS user_show_relationship,
              u.open_to_dating AS user_open_to_dating,
              a.id AS activity_id, a.title AS activity_title, a.category, a.starts_at,
              (SELECT c.id FROM chats c
                JOIN chat_members cm ON cm.chat_id = c.id
                WHERE c.activity_id = a.id AND cm.user_id = u.id LIMIT 1) AS chat_id
       FROM requests r
       JOIN activities a ON a.id = r.activity_id
       JOIN users u ON u.id = r.user_id
       WHERE a.host_id = ? AND r.status = 'pending'
       ORDER BY r.created_at DESC`
    )
    .all(me.id) as Row[];

  const requests: IncomingRequest[] = rows.map((row) => ({
    id: row.id,
    status: row.status,
    createdAt: row.created_at,
    user: mapPublicUser(row, "user_"),
    activity: {
      id: row.activity_id,
      title: row.activity_title,
      category: row.category,
      startsAt: row.starts_at,
    },
    chatId: row.chat_id ?? null,
  }));

  return NextResponse.json({ requests });
}
