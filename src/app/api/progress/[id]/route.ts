import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess } from "@/lib/server/errors";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["athlete", "manager", "trainer"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;

    const removed = await mutateDb((db) => {
      const idx = db.progress.findIndex((r) => r.id === decodeURIComponent(id));
      if (idx === -1) return false;
      if (auth.session.role === "athlete") {
        const user = db.users.find((u) => u.id === auth.session.userId);
        if (db.progress[idx].memberId !== user?.memberId) return "FORBIDDEN" as const;
      }
      db.progress.splice(idx, 1);
      return true;
    });

    if (removed === "FORBIDDEN") return jsonError("عدم دسترسی", 403);
    if (!removed) return jsonError("رکورد یافت نشد.", 404);
    return jsonSuccess({ deleted: true }, { message: "رکورد حذف شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
