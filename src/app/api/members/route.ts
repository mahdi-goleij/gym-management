import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { generateInvoiceNumber, makeId, refreshMemberStatus } from "@/lib/server/repository";
import { memberFormSchema } from "@/lib/validators";
import { addDaysIso, buildPackageDisplayName, todayIso } from "@/lib/utils";
import type { Member, Payment } from "@/types";

export async function GET() {
  try {
    const auth = await requireRole(["manager", "trainer", "athlete"]);
    if (auth.errorResponse) return auth.errorResponse;

    const db = await readDb();
    const warningDays = db.settings.autoReminderDays || 7;
    const allMembers = db.members.map((m) => refreshMemberStatus(m, warningDays));
    const user = db.users.find((u) => u.id === auth.session.userId);

    if (auth.session.role === "manager") {
      return jsonSuccess(allMembers);
    }
    if (auth.session.role === "trainer") {
      const trainer = db.trainers.find((t) => t.id === user?.trainerId || t.mobile === auth.session.phone);
      return jsonSuccess(allMembers.filter((m) => m.trainerId === trainer?.id));
    }
    const self = allMembers.filter((m) => m.id === user?.memberId || m.phoneNumber === auth.session.phone);
    return jsonSuccess(self);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await req.json();
    const parsed = memberFormSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات ورزشکار معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const created = await mutateDb((db) => {
      const pkg = db.packages.find((p) => p.id === parsed.data.packageId);
      if (!pkg) return { error: "پکیج انتخاب‌شده یافت نشد." as const };

      const trainer = parsed.data.trainerId
        ? db.trainers.find((t) => t.id === parsed.data.trainerId)
        : undefined;

      const today = todayIso();
      const totalDays = pkg.durationDays;
      const endDate = addDaysIso(today, totalDays);
      const paidAmount = Math.min(parsed.data.paidAmount || 0, pkg.priceAmount);
      const debtAmount = Math.max(0, pkg.priceAmount - paidAmount);
      const packageName = buildPackageDisplayName(pkg.sportName, pkg.packageType, pkg.duration);

      const newMember: Member = {
        id: makeId("mem"),
        fullName: parsed.data.fullName,
        phoneNumber: parsed.data.phoneNumber,
        nationalId: parsed.data.nationalId || undefined,
        sportName: parsed.data.sportName,
        packageId: pkg.id,
        packageType: pkg.packageType,
        packageName,
        startDate: today,
        endDate,
        daysRemaining: totalDays,
        totalDays,
        status: "ACTIVE",
        paidAmount,
        debtAmount,
        trainerId: trainer?.id,
        trainerName: trainer?.fullName,
        notes: parsed.data.notes,
        createdAt: today,
      };
      db.members.unshift(newMember);

      // ثبت خودکار فاکتور مالی هنگام ایجاد عضو
      const payment: Payment = {
        id: makeId("pay"),
        invoiceNumber: generateInvoiceNumber(db),
        memberId: newMember.id,
        memberName: newMember.fullName,
        memberPhone: newMember.phoneNumber,
        packageId: pkg.id,
        packageName,
        category: "شهریه اشتراک",
        amount: pkg.priceAmount,
        discount: 0,
        finalAmount: pkg.priceAmount,
        method: parsed.data.paymentMethod,
        status: debtAmount === 0 ? "PAID" : "PENDING",
        paidAt: debtAmount === 0 ? today : undefined,
        dueDate: debtAmount === 0 ? today : addDaysIso(today, 7),
        description: `ثبت‌نام اولیه — ${packageName}`,
        createdAt: today,
      };
      db.payments.unshift(payment);

      return { member: newMember };
    });

    if ("error" in created && created.error) return jsonError(created.error, 400);
    return jsonSuccess(created.member, { status: 201, message: "ورزشکار جدید و فاکتور شهریه ثبت شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
