import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { cancelPaymentTx } from "@/lib/server/finance";
import { mapPayment } from "@/lib/server/mappers";
import { cancelPaymentSchema } from "@/lib/validators";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);
    const body = await req.json().catch(() => ({}));
    const parsed = cancelPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات لغو نامعتبر است.", 400, zodFieldErrors(parsed.error));
    }

    const updated = await prisma.$transaction((tx) =>
      cancelPaymentTx(tx, {
        paymentId: decodedId,
        reason: parsed.data.reason,
        actorUserId: auth.session.userId,
      })
    );

    return jsonSuccess(mapPayment(updated), {
      message: "فاکتور لغو و تراز مالی ورزشکار اصلاح شد.",
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
