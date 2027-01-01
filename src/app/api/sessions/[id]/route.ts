import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess } from "@/lib/server/errors";
import type { SessionStatus } from "@/types";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager", "trainer"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const body = (await req.json()) as { status?: SessionStatus };
    const allowed: SessionStatus[] = ["SCHEDULED", "COMPLETED", "CANCELLED"];
    if (!body.status || !allowed.includes(body.status)) {
      return jsonError("وضعیت جلسه نامعتبر است.", 400);
    }

    const updated = await mutateDb((db) => {
      const ses = db.sessions.find((s) => s.id === decodeURIComponent(id));
      if (!ses) return null;
      ses.status = body.status!;
      return ses;
    });

    if (!updated) return jsonError("جلسه یافت نشد.", 404);
    return jsonSuccess(updated, { message: "وضعیت جلسه تغییر یافت." });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager", "trainer"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const removed = await mutateDb((db) => {
      const idx = db.sessions.findIndex((s) => s.id === decodeURIComponent(id));
      if (idx === -1) return false;
      db.sessions.splice(idx, 1);
      return true;
    });
    if (!removed) return jsonError("جلسه یافت نشد.", 404);
    return jsonSuccess({ deleted: true }, { message: "جلسه حذف شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
