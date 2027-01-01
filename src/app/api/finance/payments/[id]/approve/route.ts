import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { approvePaymentTx } from "@/lib/server/finance";
import { mapPayment } from "@/lib/server/mappers";
import { approvePaymentSchema } from "@/lib/validators";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);
    const body = await req.json().catch(() => ({}));
    const parsed = approvePaymentSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات تایید معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const updated = await prisma.$transaction((tx) =>
      approvePaymentTx(tx, {
        paymentId: decodedId,
        actorUserId: auth.session.userId,
        method: parsed.data.method,
        trackingCode: parsed.data.trackingCode || undefined,
        note: parsed.data.note,
      })
    );

    return jsonSuccess(mapPayment(updated), {
      message: "پرداخت با موفقیت تایید و در دفتر کل مالی ثبت شد.",
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
