import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { refundPaymentTx } from "@/lib/server/finance";
import { mapPayment } from "@/lib/server/mappers";
import { refundPaymentSchema } from "@/lib/validators";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);
    const body = await req.json();
    const parsed = refundPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("دلیل استرداد معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const updated = await prisma.$transaction((tx) =>
      refundPaymentTx(tx, {
        paymentId: decodedId,
        reason: parsed.data.reason,
        actorUserId: auth.session.userId,
      })
    );

    return jsonSuccess(mapPayment(updated), {
      message: "استرداد وجه در دفتر کل ثبت و تراز مالی ورزشکار به‌روزرسانی شد.",
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
