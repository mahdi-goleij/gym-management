import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess } from "@/lib/server/errors";
import { mapPayment } from "@/lib/server/mappers";
import { approvePaymentTx, cancelPaymentTx, refundPaymentTx } from "@/lib/server/finance";
import { z } from "zod";

type RouteContext = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  status: z.enum(["PAID", "REFUNDED", "CANCELLED"]).optional(),
  description: z.string().max(300).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  reason: z.string().max(300).optional(),
});

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager", "athlete"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);

    const payment = await prisma.payment.findUnique({
      where: { id: decodedId },
      include: { transactions: { orderBy: { createdAt: "asc" } } },
    });
    if (!payment) return jsonError("فاکتور یافت نشد.", 404);

    if (auth.session.role === "athlete") {
      const owns =
        (auth.session.memberId && payment.memberId === auth.session.memberId) ||
        payment.memberPhone === auth.session.phone;
      if (!owns) return jsonError("عدم دسترسی", 403);
    }

    return jsonSuccess(mapPayment(payment));
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    // Only managers may mutate payment metadata/status; athletes must use POST .../submit
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("درخواست نامعتبر است.", 400);
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.data.status === "PAID") {
        return approvePaymentTx(tx, {
          paymentId: decodedId,
          actorUserId: auth.session.userId,
          note: parsed.data.reason,
        });
      }
      if (parsed.data.status === "REFUNDED") {
        return refundPaymentTx(tx, {
          paymentId: decodedId,
          reason: parsed.data.reason || "استرداد توسط مدیر",
          actorUserId: auth.session.userId,
        });
      }
      if (parsed.data.status === "CANCELLED") {
        return cancelPaymentTx(tx, {
          paymentId: decodedId,
          reason: parsed.data.reason,
          actorUserId: auth.session.userId,
        });
      }

      const existing = await tx.payment.findUnique({ where: { id: decodedId } });
      if (!existing) return null;

      return tx.payment.update({
        where: { id: decodedId },
        data: {
          ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
          ...(parsed.data.dueDate !== undefined ? { dueDate: parsed.data.dueDate } : {}),
        },
        include: { transactions: { orderBy: { createdAt: "asc" } } },
      });
    });

    if (!updated) return jsonError("فاکتور یافت نشد.", 404);
    return jsonSuccess(mapPayment(updated), { message: "فاکتور با موفقیت به‌روزرسانی شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);

    const payment = await prisma.payment.findUnique({ where: { id: decodedId } });
    if (!payment) return jsonError("فاکتور یافت نشد.", 404);

    // Financial audit protection: never hard-delete settled or partially paid invoices
    if (payment.status !== "CANCELLED" || payment.paidAmount > 0) {
      return jsonError(
        "برای حفظ صحت حسابرسی مالی، فقط فاکتورهای لغوشده و بدون پرداخت قابل حذف هستند. از عملیات «لغو» یا «استرداد» استفاده کنید.",
        409
      );
    }

    await prisma.payment.delete({ where: { id: decodedId } });
    return jsonSuccess({ deleted: true }, { message: "فاکتور لغوشده حذف شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
