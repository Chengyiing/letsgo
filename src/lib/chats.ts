import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

export function addChatMember(
  db: DatabaseSync,
  chatId: string,
  userId: string,
  now = Date.now()
) {
  db.prepare(
    "INSERT OR IGNORE INTO chat_members (chat_id, user_id, created_at) VALUES (?, ?, ?)"
  ).run(chatId, userId, now);
}

export function ensureGroupChat(
  db: DatabaseSync,
  activityId: string,
  hostId: string,
  now = Date.now()
): string {
  const existing = db
    .prepare("SELECT id FROM chats WHERE activity_id = ?")
    .get(activityId) as { id: string } | undefined;
  if (existing) {
    addChatMember(db, existing.id, hostId, now);
    return existing.id;
  }
  const id = randomUUID();
  db.prepare(
    "INSERT INTO chats (id, activity_id, kind, created_at) VALUES (?, ?, 'group', ?)"
  ).run(id, activityId, now);
  addChatMember(db, id, hostId, now);
  return id;
}

export function ensureDirectChat(
  db: DatabaseSync,
  activityId: string,
  hostId: string,
  guestId: string,
  now = Date.now()
): string {
  const existing = db
    .prepare("SELECT id FROM chats WHERE activity_id = ?")
    .get(activityId) as { id: string } | undefined;
  if (existing) {
    addChatMember(db, existing.id, hostId, now);
    addChatMember(db, existing.id, guestId, now);
    return existing.id;
  }
  const id = randomUUID();
  db.prepare(
    "INSERT INTO chats (id, activity_id, kind, created_at) VALUES (?, ?, 'direct', ?)"
  ).run(id, activityId, now);
  addChatMember(db, id, hostId, now);
  addChatMember(db, id, guestId, now);
  return id;
}

export function ensureChatForJoin(
  db: DatabaseSync,
  activityId: string,
  hostId: string,
  guestId: string,
  capacity: number,
  now = Date.now()
): string {
  if (Number(capacity) > 1) {
    const chatId = ensureGroupChat(db, activityId, hostId, now);
    addChatMember(db, chatId, guestId, now);
    return chatId;
  }
  return ensureDirectChat(db, activityId, hostId, guestId, now);
}

export function withdrawFromPlan(
  db: DatabaseSync,
  activityId: string,
  userId: string
): { leftPlan: boolean } {
  const activity = db
    .prepare("SELECT capacity, status FROM activities WHERE id = ?")
    .get(activityId) as { capacity: number; status: string } | undefined;
  const request = db
    .prepare(
      "SELECT status FROM requests WHERE activity_id = ? AND user_id = ?"
    )
    .get(activityId, userId) as { status: string } | undefined;
  const chat = db
    .prepare("SELECT id FROM chats WHERE activity_id = ?")
    .get(activityId) as { id: string } | undefined;

  if (chat) {
    db.prepare(
      "DELETE FROM chat_members WHERE chat_id = ? AND user_id = ?"
    ).run(chat.id, userId);
  }
  if (!request) return { leftPlan: false };

  db.prepare(
    "DELETE FROM requests WHERE activity_id = ? AND user_id = ?"
  ).run(activityId, userId);

  if (request.status === "accepted" && activity) {
    const count = (
      db
        .prepare(
          "SELECT COUNT(*) AS n FROM requests WHERE activity_id = ? AND status = 'accepted'"
        )
        .get(activityId) as { n: number }
    ).n;
    if (activity.status === "full" && Number(count) < Number(activity.capacity)) {
      db.prepare("UPDATE activities SET status = 'open' WHERE id = ?").run(
        activityId
      );
    }
  }

  return { leftPlan: request.status === "accepted" };
}

export function chatForActivityUser(
  db: DatabaseSync,
  activityId: string,
  userId: string
): string | null {
  const row = db
    .prepare(
      `SELECT c.id FROM chats c
       JOIN chat_members m ON m.chat_id = c.id
       WHERE c.activity_id = ? AND m.user_id = ? LIMIT 1`
    )
    .get(activityId, userId) as { id: string } | undefined;
  return row?.id ?? null;
}
