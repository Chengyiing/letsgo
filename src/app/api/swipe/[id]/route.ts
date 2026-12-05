import { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api-helpers";
import { getSessionUser } from "@/lib/auth";
import { withdrawFromPlan } from "@/lib/chats";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const me = await getSessionUser();
  if (!me) return fail("Not signed in.", 401);

  const { id } = await context.params;
  const swipe = db
    .prepare("SELECT id FROM swipes WHERE user_id = ? AND activity_id = ?")
    .get(me.id, id);
  if (!swipe) {
    return NextResponse.json({ ok: true, already: true, leftPlan: false });
  }

  db.exec("BEGIN");
  try {
    const { leftPlan } = withdrawFromPlan(db, id, me.id);
    db.prepare("DELETE FROM swipes WHERE user_id = ? AND activity_id = ?").run(
      me.id,
      id
    );
    db.exec("COMMIT");
    return NextResponse.json({ ok: true, leftPlan });
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
