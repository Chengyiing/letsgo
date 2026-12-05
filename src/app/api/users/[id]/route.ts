import { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api-helpers";
import { getSessionUser } from "@/lib/auth";
import {
  ACTIVITY_SELECT,
  db,
  mapActivity,
  mapPublicUser,
  type Row,
} from "@/lib/db";
import type { PublicProfile } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);

  const { id } = await context.params;
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id) as
    | Row
    | undefined;
  if (!row) return fail("Profile not found.", 404);

  const plans = db
    .prepare(
      `${ACTIVITY_SELECT}
       WHERE a.host_id = ? AND a.status != 'cancelled' AND a.starts_at >= ?
       ORDER BY a.starts_at ASC LIMIT 6`
    )
    .all(id, Date.now()) as Row[];

  const profile: PublicProfile = {
    user: mapPublicUser(row),
    plans: plans.map((p) => mapActivity(p)),
  };
  return NextResponse.json(profile);
}
