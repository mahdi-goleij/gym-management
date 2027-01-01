import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { recordManualPaymentTx } from "@/lib/server/finance";
import { mapPayment } from "@/lib/server/mappers";
import { recordPaymentSchema } from "@/lib/validators";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);
    const body = await req.json();
    const parsed = recordPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات پرداخت جزئی معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const updated = await prisma.$transaction((tx) =>
      recordManualPaymentTx(tx, {
        paymentId: decodedId,
        amount: parsed.data.amount,
        method: parsed.data.method,
        trackingCode: parsed.data.trackingCode || undefined,
        note: parsed.data.note,
        actorUserId: auth.session.userId,
      })
    );

    return jsonSuccess(mapPayment(updated), {
      message:
        updated.status === "PAID"
          ? "پرداخت ثبت و فاکتور به‌طور کامل تسویه شد."
          : "پرداخت جزئی با موفقیت در دفتر کل ثبت شد.",
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
