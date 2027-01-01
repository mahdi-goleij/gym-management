import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { generateInvoiceNumber, makeId } from "@/lib/server/repository";
import { paymentFormSchema } from "@/lib/validators";
import { todayIso } from "@/lib/utils";
import type { Payment } from "@/types";

export async function GET() {
  try {
    const auth = await requireRole(["manager", "athlete"]);
    if (auth.errorResponse) return auth.errorResponse;

    const db = await readDb();
    const payments = [...db.payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (auth.session.role === "athlete") {
      const user = db.users.find((u) => u.id === auth.session.userId);
      return jsonSuccess(
        payments.filter((p) => p.memberId === user?.memberId || p.memberPhone === auth.session.phone)
      );
    }

    return jsonSuccess(payments);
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

    const payment = await mutateDb((db) => {
      const today = todayIso();
      const member = parsed.data.memberId
        ? db.members.find((m) => m.id === parsed.data.memberId)
        : undefined;
      const finalAmount = Math.max(0, parsed.data.amount - (parsed.data.discount || 0));

      const newPayment: Payment = {
        id: makeId("pay"),
        invoiceNumber: generateInvoiceNumber(db),
        memberId: member?.id,
        memberName: member?.fullName || parsed.data.memberName,
        memberPhone: member?.phoneNumber || parsed.data.memberPhone,
        category: parsed.data.category,
        amount: parsed.data.amount,
        discount: parsed.data.discount || 0,
        finalAmount,
        method: parsed.data.method,
        status: parsed.data.status,
        paidAt: parsed.data.status === "PAID" ? today : undefined,
        dueDate: parsed.data.dueDate,
        description: parsed.data.description,
        createdAt: today,
      };
      db.payments.unshift(newPayment);

      if (member) {
        if (newPayment.status === "PAID") {
          member.paidAmount += finalAmount;
        } else if (newPayment.status === "PENDING" || newPayment.status === "OVERDUE") {
          member.debtAmount += finalAmount;
        }
      }

      return newPayment;
    });

    return jsonSuccess(payment, { status: 201, message: "فاکتور جدید با موفقیت ثبت شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
