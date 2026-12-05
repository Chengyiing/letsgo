import { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api-helpers";
import { getSessionUser } from "@/lib/auth";
import { ACTIVITY_SELECT, db, mapActivity, type Row } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);

  const category = req.nextUrl.searchParams.get("category") ?? "";
  const allowed = [
    "study",
    "food",
    "gym",
    "events",
    "sports",
    "fun",
    "travel",
    "other",
  ];

  let sql = `${ACTIVITY_SELECT}
    WHERE a.host_id != ?
      AND a.status = 'open'
      AND a.starts_at > ?
      AND a.id NOT IN (SELECT activity_id FROM swipes WHERE user_id = ?)
      AND (SELECT COUNT(*) FROM requests r WHERE r.activity_id = a.id AND r.status = 'accepted') < a.capacity`;
  const params: (string | number)[] = [me.id, Date.now(), me.id];

  if (allowed.includes(category)) {
    sql += " AND a.category = ?";
    params.push(category);
  }

  sql += " ORDER BY a.starts_at ASC LIMIT 30";

  const rows = db.prepare(sql).all(...params) as Row[];
  return NextResponse.json({ activities: rows.map(mapActivity) });
}
