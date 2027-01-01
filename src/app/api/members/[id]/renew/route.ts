import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { generateInvoiceNumber, makeId, refreshMemberStatus } from "@/lib/server/repository";
import { renewMemberSchema } from "@/lib/validators";
import { addDaysIso, buildPackageDisplayName, todayIso } from "@/lib/utils";
import type { Payment } from "@/types";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager", "athlete"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const body = await req.json();
    const parsed = renewMemberSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات تمدید معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const result = await mutateDb((db) => {
      const member = db.members.find((m) => m.id === decodeURIComponent(id));
      if (!member) return { error: "ورزشکار یافت نشد." as const, status: 404 };

      // ورزشکار فقط اشتراک خودش را می‌تواند تمدید کند
      if (auth.session.role === "athlete") {
        const user = db.users.find((u) => u.id === auth.session.userId);
        if (member.id !== user?.memberId && member.phoneNumber !== auth.session.phone) {
          return { error: "شما مجاز به تمدید این اشتراک نیستید." as const, status: 403 };
        }
      }

      const today = todayIso();
      const pkg = parsed.data.packageId
        ? db.packages.find((p) => p.id === parsed.data.packageId)
        : undefined;
      const addedDays = pkg ? pkg.durationDays : parsed.data.addedDays;
      const amount = pkg ? pkg.priceAmount : parsed.data.amount;
      const baseDate = member.endDate > today ? member.endDate : today;

      member.endDate = addDaysIso(baseDate, addedDays);
      member.totalDays = Math.max(member.totalDays, addedDays);
      if (pkg) {
        member.packageId = pkg.id;
        member.packageType = pkg.packageType;
        member.sportName = pkg.sportName;
        member.packageName = buildPackageDisplayName(pkg.sportName, pkg.packageType, pkg.duration);
      }

      if (parsed.data.markPaid) {
        member.paidAmount += amount;
        member.debtAmount = Math.max(0, member.debtAmount);
      } else {
        member.debtAmount += amount;
      }

      const payment: Payment = {
        id: makeId("pay"),
        invoiceNumber: generateInvoiceNumber(db),
        memberId: member.id,
        memberName: member.fullName,
        memberPhone: member.phoneNumber,
        packageId: member.packageId,
        packageName: member.packageName,
        category: "تمدید اشتراک",
        amount,
        discount: 0,
        finalAmount: amount,
        method: parsed.data.method,
        status: parsed.data.markPaid ? "PAID" : "PENDING",
        paidAt: parsed.data.markPaid ? today : undefined,
        dueDate: parsed.data.markPaid ? today : addDaysIso(today, 5),
        description: parsed.data.description || `تمدید اشتراک به مدت ${addedDays} روز`,
        createdAt: today,
      };
      db.payments.unshift(payment);

      return {
        member: refreshMemberStatus(member, db.settings.autoReminderDays || 7),
        payment,
      };
    });

    if ("error" in result && result.error) return jsonError(result.error, result.status);
    return jsonSuccess(result, { message: "اشتراک با موفقیت تمدید و در امور مالی ثبت شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
