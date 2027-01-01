import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { createInvoiceTx, syncOverdueInvoices } from "@/lib/server/finance";
import { mapPayment } from "@/lib/server/mappers";
import { paymentFormSchema } from "@/lib/validators";

export async function GET() {
  try {
    const auth = await requireRole(["manager", "athlete"]);
    if (auth.errorResponse) return auth.errorResponse;

    await syncOverdueInvoices();

    if (auth.session.role === "athlete") {
      const payments = await prisma.payment.findMany({
        where: {
          OR: [
            ...(auth.session.memberId ? [{ memberId: auth.session.memberId }] : []),
            { memberPhone: auth.session.phone },
          ],
        },
        include: { transactions: { orderBy: { createdAt: "asc" } } },
        orderBy: [{ createdAt: "desc" }, { invoiceNumber: "desc" }],
      });
      return jsonSuccess(payments.map(mapPayment));
    }

    const payments = await prisma.payment.findMany({
      include: { transactions: { orderBy: { createdAt: "asc" } } },
      orderBy: [{ createdAt: "desc" }, { invoiceNumber: "desc" }],
    });
    return jsonSuccess(payments.map(mapPayment));
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await req.json();
    const parsed = paymentFormSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات فاکتور معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const idempotencyKey =
      parsed.data.idempotencyKey || req.headers.get("x-idempotency-key")?.trim() || undefined;

    const result = await prisma.$transaction(async (tx) => {
      const member = parsed.data.memberId
        ? await tx.member.findUnique({ where: { id: parsed.data.memberId } })
        : null;

      return createInvoiceTx(tx, {
        memberId: member?.id,
        memberName: member?.fullName || parsed.data.memberName,
        memberPhone: member?.phoneNumber || parsed.data.memberPhone,
        category: parsed.data.category,
        amount: parsed.data.amount,
        discount: parsed.data.discount,
        initialPaidAmount: parsed.data.initialPaidAmount,
        method: parsed.data.method,
        status: parsed.data.status,
        dueDate: parsed.data.dueDate,
        description: parsed.data.description,
        trackingCode: parsed.data.trackingCode || undefined,
        idempotencyKey,
        actorUserId: auth.session.userId,
      });
    });

    return jsonSuccess(mapPayment(result.payment), {
      status: result.duplicate ? 200 : 201,
      message: result.duplicate
        ? "این فاکتور قبلاً با همین شناسه ثبت شده بود."
        : "فاکتور جدید با موفقیت ثبت شد.",
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
