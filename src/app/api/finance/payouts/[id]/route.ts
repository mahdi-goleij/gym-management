import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess } from "@/lib/server/errors";
import { todayIso } from "@/lib/utils";
import type { PayoutStatus } from "@/types";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const body = (await req.json()) as { status?: PayoutStatus };
    if (body.status !== "PAID" && body.status !== "PENDING") {
      return jsonError("وضعیت تسویه نامعتبر است.", 400);
    }

    const updated = await mutateDb((db) => {
      const payout = db.payouts.find((po) => po.id === decodeURIComponent(id));
      if (!payout) return null;
      payout.status = body.status!;
      payout.paidAt = body.status === "PAID" ? todayIso() : undefined;
      return payout;
    });

    if (!updated) return jsonError("رکورد تسویه یافت نشد.", 404);
    return jsonSuccess(updated, { message: "وضعیت تسویه مربی به‌روزرسانی شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
