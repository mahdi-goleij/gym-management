import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess } from "@/lib/server/errors";
import { todayIso } from "@/lib/utils";
import type { PaymentStatus } from "@/types";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager", "athlete"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const body = (await req.json()) as { status?: PaymentStatus };
    const allowedStatuses: PaymentStatus[] = ["PAID", "PENDING", "OVERDUE", "REFUNDED"];
    if (!body.status || !allowedStatuses.includes(body.status)) {
      return jsonError("وضعیت پرداخت نامعتبر است.", 400);
    }

    const updated = await mutateDb((db) => {
      const payment = db.payments.find((p) => p.id === decodeURIComponent(id));
      if (!payment) return null;

      if (auth.session.role === "athlete") {
        const user = db.users.find((u) => u.id === auth.session.userId);
        if (
          (payment.memberId !== user?.memberId && payment.memberPhone !== auth.session.phone) ||
          body.status !== "PAID"
        ) {
          return "FORBIDDEN" as const;
        }
      }

      const prevStatus = payment.status;
      payment.status = body.status!;
      if (body.status === "PAID" && prevStatus !== "PAID") {
        payment.paidAt = todayIso();
        const member = db.members.find((m) => m.id === payment.memberId);
        if (member) {
          member.paidAmount += payment.finalAmount;
          member.debtAmount = Math.max(0, member.debtAmount - payment.finalAmount);
        }
      }
      return payment;
    });

    if (!updated) return jsonError("فاکتور یافت نشد.", 404);
    if (updated === "FORBIDDEN") return jsonError("عدم دسترسی", 403);
    return jsonSuccess(updated, { message: "وضعیت فاکتور به‌روزرسانی شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;

    const removed = await mutateDb((db) => {
      const idx = db.payments.findIndex((p) => p.id === decodeURIComponent(id));
      if (idx === -1) return false;
      db.payments.splice(idx, 1);
      return true;
    });

    if (!removed) return jsonError("فاکتور یافت نشد.", 404);
    return jsonSuccess({ deleted: true }, { message: "فاکتور حذف شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
