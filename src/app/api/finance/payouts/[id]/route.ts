import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess } from "@/lib/server/errors";
import { mapPayout } from "@/lib/server/mappers";
import { todayIso } from "@/lib/utils";
import type { PayoutStatus } from "@/types";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);
    const body = (await req.json()) as { status?: PayoutStatus };
    if (body.status !== "PAID" && body.status !== "PENDING") {
      return jsonError("وضعیت تسویه نامعتبر است.", 400);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.trainerPayout.findUnique({ where: { id: decodedId } });
      if (!existing) return null;

      if (existing.status === body.status) {
        return existing;
      }

      // Atomic conditional update to prevent double-payout races
      const claim = await tx.trainerPayout.updateMany({
        where: { id: decodedId, status: existing.status },
        data: {
          status: body.status!,
          paidAt: body.status === "PAID" ? todayIso() : null,
          approvedByUserId: body.status === "PAID" ? auth.session.userId : null,
          approvedAt: body.status === "PAID" ? new Date() : null,
        },
      });
      if (claim.count !== 1) return "CONFLICT" as const;

      return tx.trainerPayout.findUniqueOrThrow({ where: { id: decodedId } });
    });

    if (!updated) return jsonError("رکورد تسویه یافت نشد.", 404);
    if (updated === "CONFLICT") {
      return jsonError("وضعیت این تسویه هم‌زمان تغییر کرده است.", 409);
    }

    return jsonSuccess(mapPayout(updated), { message: "وضعیت تسویه مربی به‌روزرسانی شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
