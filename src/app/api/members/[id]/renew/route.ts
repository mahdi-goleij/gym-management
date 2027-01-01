import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { createInvoiceTx } from "@/lib/server/finance";
import { mapMember, mapPayment } from "@/lib/server/mappers";
import { repository } from "@/lib/server/repository";
import { renewMemberSchema } from "@/lib/validators";
import { addDaysIso, buildPackageDisplayName, todayIso } from "@/lib/utils";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager", "athlete"]);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);
    const body = await req.json();
    const parsed = renewMemberSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات تمدید معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const idempotencyKey = req.headers.get("x-idempotency-key")?.trim() || undefined;

    const result = await prisma.$transaction(async (tx) => {
      const member = await tx.member.findUnique({ where: { id: decodedId } });
      if (!member) return { error: "ورزشکار یافت نشد.", status: 404 } as const;

      const isAthlete = auth.session.role === "athlete";
      if (isAthlete) {
        const owns =
          (auth.session.memberId && member.id === auth.session.memberId) ||
          member.phoneNumber === auth.session.phone;
        if (!owns) {
          return { error: "شما مجاز به تمدید این اشتراک نیستید.", status: 403 } as const;
        }
        // Athletes MUST pick an active server-side package; client-supplied price/days/markPaid are NEVER trusted
        if (!parsed.data.packageId) {
          return { error: "انتخاب پکیج معتبر برای تمدید الزامی است.", status: 400 } as const;
        }
      }

      const pkg = parsed.data.packageId
        ? await tx.workoutPackage.findUnique({ where: { id: parsed.data.packageId } })
        : null;

      if (parsed.data.packageId && !pkg) {
        return { error: "پکیج انتخاب‌شده یافت نشد.", status: 404 } as const;
      }
      if (isAthlete && (!pkg || !pkg.active)) {
        return { error: "این پکیج در حال حاضر غیرفعال است.", status: 400 } as const;
      }

      const addedDays = pkg ? pkg.durationDays : parsed.data.addedDays;
      const amount = pkg ? pkg.priceAmount : parsed.data.amount;
      if (!addedDays || addedDays <= 0 || amount === undefined || amount < 0) {
        return { error: "مدت زمان و مبلغ تمدید باید مشخص شود.", status: 400 } as const;
      }

      const today = todayIso();
      const packageLabel = pkg
        ? buildPackageDisplayName(pkg.sportName, pkg.packageType, pkg.duration)
        : member.packageName;

      // Athletes always create a PENDING (or AWAITING_APPROVAL if trackingCode supplied) invoice.
      // Subscription days are NOT extended until a manager approves/settles the invoice!
      const hasTracking = Boolean(parsed.data.trackingCode && parsed.data.trackingCode.trim().length >= 4);
      const invoiceStatus = isAthlete
        ? hasTracking
          ? "AWAITING_APPROVAL"
          : "PENDING"
        : parsed.data.markPaid
          ? "PAID"
          : "PENDING";

      const invoiceResult = await createInvoiceTx(tx, {
        memberId: member.id,
        memberName: member.fullName,
        memberPhone: member.phoneNumber,
        packageId: pkg?.id ?? member.packageId ?? undefined,
        packageName: packageLabel,
        renewalPackageId: pkg?.id,
        renewalDays: addedDays,
        category: "تمدید اشتراک",
        amount,
        discount: 0,
        method: isAthlete ? (parsed.data.method === "درگاه آنلاین" ? "کارت‌به‌کارت" : parsed.data.method) : parsed.data.method,
        status: invoiceStatus,
        dueDate: invoiceStatus === "PAID" ? today : addDaysIso(today, 5),
        description:
          parsed.data.description ||
          `تمدید اشتراک (${packageLabel}) به مدت ${addedDays} روز`,
        trackingCode: hasTracking ? parsed.data.trackingCode!.trim() : undefined,
        idempotencyKey,
        actorUserId: auth.session.userId,
        submittedByUserId: isAthlete && hasTracking ? auth.session.userId : undefined,
      });

      const refreshedMember = await tx.member.findUniqueOrThrow({
        where: { id: member.id },
        include: { trainer: { select: { fullName: true } } },
      });

      return {
        member: refreshedMember,
        payment: invoiceResult.payment,
        isAthlete,
        invoiceStatus,
      };
    });

    if ("error" in result && result.error) return jsonError(result.error, result.status);

    const settings = await repository.getSettings();
    const message =
      result.invoiceStatus === "PAID"
        ? "اشتراک با موفقیت تمدید و در دفتر کل مالی ثبت شد."
        : result.invoiceStatus === "AWAITING_APPROVAL"
          ? "درخواست تمدید و کد پیگیری ثبت شد؛ پس از تایید مدیر اشتراک فعال خواهد شد."
          : "فاکتور تمدید صادر شد. لطفاً پس از پرداخت، کد پیگیری را در بخش فاکتورها ثبت کنید.";

    return jsonSuccess(
      {
        member: mapMember(result.member, settings.autoReminderDays || 7),
        payment: mapPayment(result.payment),
      },
      { message }
    );
  } catch (err) {
    return handleRouteError(err);
  }
}
