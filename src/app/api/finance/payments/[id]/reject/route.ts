import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { rejectPaymentRequestTx } from "@/lib/server/finance";
import { mapPayment } from "@/lib/server/mappers";
import { rejectPaymentSchema } from "@/lib/validators";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);
    const body = await req.json();
    const parsed = rejectPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("دلیل رد درخواست معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const updated = await prisma.$transaction((tx) =>
      rejectPaymentRequestTx(tx, {
        paymentId: decodedId,
        reason: parsed.data.reason,
        actorUserId: auth.session.userId,
      })
    );

    return jsonSuccess(mapPayment(updated), {
      message: "درخواست پرداخت رد شد و دلیل رد برای ورزشکار نمایش داده می‌شود.",
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
