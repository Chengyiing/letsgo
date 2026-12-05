import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { seedIfEmpty } from "./seed";
import type { Activity, PublicUser, User } from "./types";

const globalForDb = globalThis as unknown as { __letsgoDb?: DatabaseSync };

function createDb(): DatabaseSync {
  const dir =
    process.env.LETSGO_DATA_DIR || path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, "letsgo.db"));
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '',
      year TEXT NOT NULL DEFAULT '',
      major TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      interests TEXT NOT NULL DEFAULT '[]',
      photos TEXT NOT NULL DEFAULT '[]',
      age INTEGER,
      gender TEXT,
      relationship_status TEXT,
      show_relationship INTEGER NOT NULL DEFAULT 0,
      open_to_dating INTEGER NOT NULL DEFAULT 0,
      onboarded INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activities (
      id TEXT PRIMARY KEY,
      host_id TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL,
      starts_at INTEGER NOT NULL,
      ends_at INTEGER,
      time_mode TEXT NOT NULL DEFAULT 'exact',
      flex_minutes INTEGER NOT NULL DEFAULT 0,
      audience TEXT NOT NULL DEFAULT 'everyone',
      photos TEXT NOT NULL DEFAULT '[]',
      capacity INTEGER NOT NULL,
      auto_accept INTEGER NOT NULL DEFAULT 1,
      hide_members INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'open',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS swipes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      activity_id TEXT NOT NULL,
      direction TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      UNIQUE (user_id, activity_id)
    );

    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY,
      activity_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at INTEGER NOT NULL,
      UNIQUE (activity_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS chats (
      id TEXT PRIMARY KEY,
      activity_id TEXT NOT NULL UNIQUE,
      kind TEXT NOT NULL DEFAULT 'direct',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_members (
      chat_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (chat_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      chat_id TEXT NOT NULL,
      sender_id TEXT NOT NULL,
      text TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_activities_start ON activities (starts_at);
    CREATE INDEX IF NOT EXISTS idx_requests_activity ON requests (activity_id);
    CREATE INDEX IF NOT EXISTS idx_messages_chat ON messages (chat_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);
    CREATE INDEX IF NOT EXISTS idx_chat_members_user ON chat_members (user_id);
  `);

  const columns = db
    .prepare("PRAGMA table_info(activities)")
    .all() as Array<{ name: string }>;
  if (!columns.some((c) => c.name === "hide_members")) {
    db.exec(
      "ALTER TABLE activities ADD COLUMN hide_members INTEGER NOT NULL DEFAULT 0"
    );
  }

  seedIfEmpty(db);
  return db;
}

function getDb(): DatabaseSync {
  if (!globalForDb.__letsgoDb) {
    globalForDb.__letsgoDb = createDb();
  }
  return globalForDb.__letsgoDb;
}

export const db = new Proxy({} as DatabaseSync, {
  get(_target, prop) {
    const instance = getDb();
    const value = Reflect.get(instance as object, prop);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export type Row = Record<string, any>;

export function jsonArray(value: unknown, max = 8): string[] {
  if (typeof value !== "string") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string").slice(0, max)
      : [];
  } catch {
    return [];
  }
}

export function mapUser(row: Row): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    year: row.year,
    major: row.major,
    bio: row.bio,
    interests: jsonArray(row.interests, 12),
    photos: jsonArray(row.photos, 4),
    age: row.age ?? null,
    gender: row.gender ?? null,
    relationshipStatus: row.relationship_status ?? null,
    showRelationship: !!row.show_relationship,
    openToDating: !!row.open_to_dating,
    onboarded: !!row.onboarded,
    createdAt: row.created_at,
  };
}

export function mapPublicUser(row: Row, prefix = ""): PublicUser {
  const get = (key: string) => row[`${prefix}${key}`];
  return {
    id: get("id"),
    name: get("name") ?? "",
    year: get("year") ?? "",
    major: get("major") ?? "",
    bio: get("bio") ?? "",
    interests: jsonArray(get("interests")),
    photos: jsonArray(get("photos"), 4),
    age: get("age") ?? null,
    gender: get("gender") ?? null,
    relationshipStatus: get("show_relationship")
      ? get("relationship_status") ?? null
      : null,
    openToDating: !!get("open_to_dating"),
  };
}

export function mapActivity(row: Row): Activity {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    description: row.description,
    location: row.location,
    startsAt: row.starts_at,
    endsAt: row.ends_at ?? null,
    timeMode: row.time_mode ?? "exact",
    flexMinutes: Number(row.flex_minutes ?? 0),
    audience: row.audience ?? "everyone",
    photos: jsonArray(row.photos, 3),
    capacity: row.capacity,
    autoAccept: !!row.auto_accept,
    hideMembers: !!row.hide_members,
    status: row.status,
    acceptedCount: Number(row.accepted_count ?? 0),
    host: mapPublicUser(row, "host_"),
    createdAt: row.created_at,
  };
}

export const ACTIVITY_SELECT = `
  SELECT a.*,
    u.name AS host_name,
    u.year AS host_year,
    u.major AS host_major,
    u.bio AS host_bio,
    u.interests AS host_interests,
    u.photos AS host_photos,
    u.age AS host_age,
    u.gender AS host_gender,
    u.relationship_status AS host_relationship_status,
    u.show_relationship AS host_show_relationship,
    u.open_to_dating AS host_open_to_dating,
    (SELECT COUNT(*) FROM requests r WHERE r.activity_id = a.id AND r.status = 'accepted') AS accepted_count
  FROM activities a
  JOIN users u ON u.id = a.host_id
`;
