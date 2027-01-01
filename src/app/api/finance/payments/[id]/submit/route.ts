import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { submitPaymentRequestTx } from "@/lib/server/finance";
import { mapPayment } from "@/lib/server/mappers";
import { submitPaymentRequestSchema } from "@/lib/validators";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["athlete"]);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);
    const body = await req.json();
    const parsed = submitPaymentRequestSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات پرداخت ارسالی معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const updated = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({ where: { id: decodedId } });
      if (!payment) return null;

      const owns =
        (auth.session.memberId && payment.memberId === auth.session.memberId) ||
        payment.memberPhone === auth.session.phone;
      if (!owns) return "FORBIDDEN" as const;

      return submitPaymentRequestTx(tx, {
        paymentId: payment.id,
        actorUserId: auth.session.userId,
        trackingCode: parsed.data.trackingCode,
        method: parsed.data.method,
        paidDate: parsed.data.paidDate,
        note: parsed.data.note,
      });
    });

    if (!updated) return jsonError("فاکتور یافت نشد.", 404);
    if (updated === "FORBIDDEN") return jsonError("شما مجاز به ثبت پرداخت برای این فاکتور نیستید.", 403);

    return jsonSuccess(mapPayment(updated), {
      message: "اطلاعات پرداخت شما ثبت شد و پس از تایید مدیر باشگاه تسویه خواهد شد.",
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
