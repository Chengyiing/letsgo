import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { fail, readJson, str } from "@/lib/api-helpers";
import { getSessionUser } from "@/lib/auth";
import { db, mapPublicUser, type Row } from "@/lib/db";
import type { ChatMessage, PublicUser } from "@/lib/types";

export const dynamic = "force-dynamic";

function loadChat(chatId: string, userId: string) {
  const chat = db
    .prepare(
      `SELECT c.*, a.title AS activity_title, a.category, a.starts_at, a.host_id
       FROM chats c
       JOIN activities a ON a.id = c.activity_id
       JOIN chat_members cm ON cm.chat_id = c.id AND cm.user_id = ?
       WHERE c.id = ?`
    )
    .get(userId, chatId) as Row | undefined;
  if (!chat) return null;

  const memberRows = db
    .prepare(
      `SELECT u.* FROM chat_members cm JOIN users u ON u.id = cm.user_id
       WHERE cm.chat_id = ? AND cm.user_id != ?
       ORDER BY cm.created_at ASC`
    )
    .all(chatId, userId) as Row[];
  const members = memberRows.map((r) => mapPublicUser(r)) as PublicUser[];
  const memberCount = Number(
    (
      db
        .prepare("SELECT COUNT(*) AS n FROM chat_members WHERE chat_id = ?")
        .get(chatId) as Row
    ).n
  );

  return {
    id: chat.id as string,
    kind: (chat.kind as string) ?? "direct",
    activityId: chat.activity_id as string,
    activityTitle: chat.activity_title as string,
    category: chat.category as string,
    startsAt: chat.starts_at as number,
    isHost: chat.host_id === userId,
    members,
    memberCount,
  };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);

  const { id } = await context.params;
  const info = loadChat(id, me.id);
  if (!info) return fail("Chat not found.", 404);

  const rows = db
    .prepare(
      `SELECT m.id, m.sender_id, m.text, m.created_at, u.name AS sender_name,
              u.photos AS sender_photos
       FROM messages m JOIN users u ON u.id = m.sender_id
       WHERE m.chat_id = ? ORDER BY m.created_at ASC`
    )
    .all(id) as Row[];

  const messages: ChatMessage[] = rows.map((row) => ({
    id: row.id,
    senderId: row.sender_id,
    senderName: row.sender_name ?? "",
    senderPhoto:
      (JSON.parse(row.sender_photos || "[]") as string[])[0] ?? null,
    text: row.text,
    createdAt: row.created_at,
  }));

  return NextResponse.json({ chat: info, messages });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);

  const { id } = await context.params;
  const info = loadChat(id, me.id);
  if (!info) return fail("Chat not found.", 404);

  const body = await readJson(req);
  const text = str(body.text, 2000);
  if (!text) return fail("Message is empty.", 400);

  const message: ChatMessage = {
    id: randomUUID(),
    senderId: me.id,
    senderName: me.name,
    senderPhoto: me.photos[0] ?? null,
    text,
    createdAt: Date.now(),
  };
  db.prepare(
    "INSERT INTO messages (id, chat_id, sender_id, text, created_at) VALUES (?, ?, ?, ?, ?)"
  ).run(message.id, id, me.id, text, message.createdAt);

  return NextResponse.json({ message });
}
