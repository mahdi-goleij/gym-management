import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { mapMember } from "@/lib/server/mappers";
import { repository } from "@/lib/server/repository";
import { memberFormSchema } from "@/lib/validators";
import { buildPackageDisplayName } from "@/lib/utils";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager", "trainer", "athlete"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);

    const member = await prisma.member.findUnique({
      where: { id: decodedId },
      include: { trainer: { select: { fullName: true } } },
    });
    if (!member) return jsonError("ورزشکار یافت نشد.", 404);

    if (auth.session.role === "athlete") {
      const owns =
        (auth.session.memberId && member.id === auth.session.memberId) ||
        member.phoneNumber === auth.session.phone;
      if (!owns) return jsonError("عدم دسترسی", 403);
    }

    if (auth.session.role === "trainer") {
      const trainer = auth.session.trainerId
        ? { id: auth.session.trainerId }
        : await prisma.trainer.findFirst({ where: { mobile: auth.session.phone }, select: { id: true } });
      if (!trainer || member.trainerId !== trainer.id) {
        return jsonError("شما فقط به اطلاعات شاگردان خودتان دسترسی دارید.", 403);
      }
    }

    const settings = await repository.getSettings();
    return jsonSuccess(mapMember(member, settings.autoReminderDays || 7));
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);

    const body = await req.json();
    const parsed = memberFormSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات ورزشکار معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.member.findUnique({ where: { id: decodedId } });
      if (!existing) return null;

      const phoneConflict = await tx.member.findFirst({
        where: { phoneNumber: parsed.data.phoneNumber, NOT: { id: existing.id } },
        select: { id: true },
      });
      if (phoneConflict) return "PHONE_CONFLICT" as const;

      const pkg = await tx.workoutPackage.findUnique({ where: { id: parsed.data.packageId } });
      const trainer = parsed.data.trainerId
        ? await tx.trainer.findUnique({ where: { id: parsed.data.trainerId } })
        : null;

      const packageName = pkg
        ? buildPackageDisplayName(pkg.sportName, pkg.packageType, pkg.duration)
        : existing.packageName;

      // IMPORTANT: Do NOT overwrite paidAmount/debtAmount from member edit form;
      // balances are strictly derived from the Payment Ledger.
      return tx.member.update({
        where: { id: existing.id },
        data: {
          fullName: parsed.data.fullName,
          phoneNumber: parsed.data.phoneNumber,
          nationalId: parsed.data.nationalId || null,
          sportName: parsed.data.sportName,
          packageId: pkg?.id ?? existing.packageId,
          packageType: pkg?.packageType ?? existing.packageType,
          packageName,
          trainerId: trainer?.id ?? null,
          notes: parsed.data.notes || null,
        },
        include: { trainer: { select: { fullName: true } } },
      });
    });

    if (!updated) return jsonError("ورزشکار یافت نشد.", 404);
    if (updated === "PHONE_CONFLICT") {
      return jsonError("شماره همراه واردشده قبلاً برای ورزشکار دیگری ثبت شده است.", 409, {
        phoneNumber: "شماره تکراری است.",
      });
    }

    const settings = await repository.getSettings();
    return jsonSuccess(mapMember(updated, settings.autoReminderDays || 7), {
      message: "اطلاعات ورزشکار به‌روزرسانی شد.",
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);

    const existing = await prisma.member.findUnique({ where: { id: decodedId } });
    if (!existing) return jsonError("ورزشکار یافت نشد.", 404);

    // Payments have onDelete: SetNull so financial audit history is preserved
    await prisma.member.delete({ where: { id: decodedId } });
    return jsonSuccess({ deleted: true }, { message: "ورزشکار با موفقیت حذف شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
