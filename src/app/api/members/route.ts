import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { createInvoiceTx, makeId } from "@/lib/server/finance";
import { mapMember } from "@/lib/server/mappers";
import { repository } from "@/lib/server/repository";
import { memberFormSchema } from "@/lib/validators";
import { addDaysIso, buildPackageDisplayName, todayIso } from "@/lib/utils";

export async function GET() {
  try {
    const auth = await requireRole(["manager", "trainer", "athlete"]);
    if (auth.errorResponse) return auth.errorResponse;

    const settings = await repository.getSettings();
    const warningDays = settings.autoReminderDays || 7;

    if (auth.session.role === "manager") {
      const members = await prisma.member.findMany({
        include: { trainer: { select: { fullName: true } } },
        orderBy: { createdAt: "desc" },
      });
      return jsonSuccess(members.map((m) => mapMember(m, warningDays)));
    }

    if (auth.session.role === "trainer") {
      const trainer = auth.session.trainerId
        ? { id: auth.session.trainerId }
        : await prisma.trainer.findFirst({ where: { mobile: auth.session.phone }, select: { id: true } });

      if (!trainer) return jsonSuccess([]);

      const members = await prisma.member.findMany({
        where: { trainerId: trainer.id },
        include: { trainer: { select: { fullName: true } } },
        orderBy: { createdAt: "desc" },
      });
      return jsonSuccess(members.map((m) => mapMember(m, warningDays)));
    }

    const members = await prisma.member.findMany({
      where: {
        OR: [
          ...(auth.session.memberId ? [{ id: auth.session.memberId }] : []),
          { phoneNumber: auth.session.phone },
        ],
      },
      include: { trainer: { select: { fullName: true } } },
    });
    return jsonSuccess(members.map((m) => mapMember(m, warningDays)));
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

    const result = await prisma.$transaction(async (tx) => {
      const duplicatePhone = await tx.member.findUnique({
        where: { phoneNumber: parsed.data.phoneNumber },
        select: { id: true },
      });
      if (duplicatePhone) {
        return { error: "ورزشکاری با این شماره همراه قبلاً ثبت شده است.", status: 409 } as const;
      }

      const pkg = await tx.workoutPackage.findUnique({ where: { id: parsed.data.packageId } });
      if (!pkg) return { error: "پکیج انتخاب‌شده یافت نشد.", status: 404 } as const;

      const trainer = parsed.data.trainerId
        ? await tx.trainer.findUnique({ where: { id: parsed.data.trainerId } })
        : null;

      const today = todayIso();
      const totalDays = pkg.durationDays;
      const endDate = addDaysIso(today, totalDays);
      const initialPaid = Math.min(Math.max(0, parsed.data.paidAmount ?? 0), pkg.priceAmount);
      const packageName = buildPackageDisplayName(pkg.sportName, pkg.packageType, pkg.duration);

      const newMember = await tx.member.create({
        data: {
          id: makeId("mem"),
          fullName: parsed.data.fullName,
          phoneNumber: parsed.data.phoneNumber,
          nationalId: parsed.data.nationalId || null,
          sportName: parsed.data.sportName,
          packageId: pkg.id,
          packageType: pkg.packageType,
          packageName,
          startDate: today,
          endDate,
          totalDays,
          paidAmount: 0,
          debtAmount: 0,
          trainerId: trainer?.id || null,
          notes: parsed.data.notes || null,
          createdAt: today,
        },
        include: { trainer: { select: { fullName: true } } },
      });

      // صدور اتمیک فاکتور با پشتیبانی کامل از پرداخت جزئی یا کامل
      await createInvoiceTx(tx, {
        memberId: newMember.id,
        memberName: newMember.fullName,
        memberPhone: newMember.phoneNumber,
        packageId: pkg.id,
        packageName,
        category: "شهریه اشتراک",
        amount: pkg.priceAmount,
        discount: 0,
        initialPaidAmount: initialPaid,
        method: parsed.data.paymentMethod,
        status: initialPaid >= pkg.priceAmount ? "PAID" : "PENDING",
        dueDate: initialPaid >= pkg.priceAmount ? today : addDaysIso(today, 7),
        description: `ثبت‌نام اولیه — ${packageName}`,
        actorUserId: auth.session.userId,
      });

      const refreshed = await tx.member.findUniqueOrThrow({
        where: { id: newMember.id },
        include: { trainer: { select: { fullName: true } } },
      });
      return { member: refreshed };
    });

    if ("error" in result && result.error) {
      return jsonError(result.error, result.status);
    }

    const settings = await repository.getSettings();
    return jsonSuccess(mapMember(result.member, settings.autoReminderDays || 7), {
      status: 201,
      message: "ورزشکار جدید و فاکتور شهریه ثبت شد.",
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
