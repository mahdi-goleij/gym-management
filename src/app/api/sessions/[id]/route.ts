import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess } from "@/lib/server/errors";
import { mapSession } from "@/lib/server/mappers";
import type { SessionStatus } from "@/types";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager", "trainer"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);

    const body = (await req.json()) as { status?: SessionStatus };
    const allowed: SessionStatus[] = ["SCHEDULED", "COMPLETED", "CANCELLED"];
    if (!body.status || !allowed.includes(body.status)) {
      return jsonError("وضعیت جلسه نامعتبر است.", 400);
    }

    const existing = await prisma.trainingSession.findUnique({ where: { id: decodedId } });
    if (!existing) return jsonError("جلسه یافت نشد.", 404);

    if (auth.session.role === "trainer") {
      if (!auth.session.trainerId || existing.trainerId !== auth.session.trainerId) {
        return jsonError("شما مجاز به تغییر وضعیت جلسه مربی دیگر نیستید.", 403);
      }
    }

    const updated = await prisma.trainingSession.update({
      where: { id: decodedId },
      data: { status: body.status },
    });

    return jsonSuccess(mapSession(updated), { message: "وضعیت جلسه تغییر یافت." });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager", "trainer"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);

    const existing = await prisma.trainingSession.findUnique({ where: { id: decodedId } });
    if (!existing) return jsonError("جلسه یافت نشد.", 404);

    if (auth.session.role === "trainer") {
      if (!auth.session.trainerId || existing.trainerId !== auth.session.trainerId) {
        return jsonError("شما مجاز به حذف جلسه مربی دیگر نیستید.", 403);
      }
    }

    await prisma.trainingSession.delete({ where: { id: decodedId } });
    return jsonSuccess({ deleted: true }, { message: "جلسه حذف شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
