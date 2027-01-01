import crypto from "crypto";
import type { Prisma } from "@prisma/client";
import { addDaysIso, buildPackageDisplayName, todayIso } from "@/lib/utils";
import type { PaymentCategory, PaymentMethod, PaymentStatus } from "@/types";
import { AppError } from "./errors";

export function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(6).toString("hex")}`;
}

export function assertSafeToman(value: number, label = "مبلغ"): number {
  if (!Number.isFinite(value) || !Number.isInteger(value) || !Number.isSafeInteger(value) || value < 0) {
    throw new AppError(`${label} باید عدد صحیح و غیرامنفی (تومان) باشد.`, 400);
  }
  return value;
}

function getCurrentJalaliYear(): string {
  try {
    const formatted = new Intl.DateTimeFormat("en-US-u-ca-persian", { year: "numeric" }).format(new Date());
    const digits = formatted.replace(/\D/g, "");
    return digits.length === 4 ? digits : "1405";
  } catch {
    return "1405";
  }
}

/**
 * تولید اتمیک و بدون تکرار شماره فاکتور از جدول Counter در داخل تراکنش دیتابیس
 */
export async function nextInvoiceNumberTx(tx: Prisma.TransactionClient): Promise<string> {
  const year = getCurrentJalaliYear();
  const key = `invoice:${year}`;
  const counter = await tx.counter.upsert({
    where: { key },
    create: { key, value: 1001 },
    update: { value: { increment: 1 } },
  });
  return `INV-${year}-${counter.value}`;
}

/**
 * محاسبه دقیق و قطعی تراز مالی عضو (paidAmount و debtAmount) از روی فاکتورهای واقعی داخل تراکنش
 */
export async function recalculateMemberBalancesTx(
  tx: Prisma.TransactionClient,
  memberId: string | null | undefined
): Promise<void> {
  if (!memberId) return;

  const payments = await tx.payment.findMany({
    where: { memberId },
    select: { status: true, finalAmount: true, paidAmount: true },
  });

  let totalPaid = 0;
  let totalDebt = 0;

  for (const p of payments) {
    if (p.status !== "REFUNDED" && p.status !== "CANCELLED") {
      totalPaid += Math.max(0, p.paidAmount);
    }
    if (p.status === "PENDING" || p.status === "OVERDUE" || p.status === "AWAITING_APPROVAL") {
      totalDebt += Math.max(0, p.finalAmount - p.paidAmount);
    }
  }

  await tx.member.update({
    where: { id: memberId },
    data: {
      paidAmount: totalPaid,
      debtAmount: totalDebt,
    },
  });
}

/**
 * اعمال دقیقاً یک‌باره تمدید اشتراک پس از رسیدن وضعیت فاکتور به PAID
 * (فیلد renewalAppliedAt مانع از تمدید دوگانه در درخواست‌های هم‌زمان یا تکراری می‌شود)
 */
export async function applyRenewalIfNeededTx(
  tx: Prisma.TransactionClient,
  paymentId: string
): Promise<boolean> {
  const payment = await tx.payment.findUnique({
    where: { id: paymentId },
  });

  if (
    !payment ||
    payment.status !== "PAID" ||
    !payment.memberId ||
    !payment.renewalDays ||
    payment.renewalDays <= 0 ||
    payment.renewalAppliedAt !== null
  ) {
    return false;
  }

  // قفل شرطی اتمیک: فقط اگر renewalAppliedAt هنوز null است علامت‌گذاری شود
  const claim = await tx.payment.updateMany({
    where: {
      id: paymentId,
      status: "PAID",
      renewalAppliedAt: null,
    },
    data: {
      renewalAppliedAt: new Date(),
    },
  });
  if (claim.count !== 1) return false;

  const member = await tx.member.findUnique({ where: { id: payment.memberId } });
  if (!member) return false;

  const pkg = payment.renewalPackageId
    ? await tx.workoutPackage.findUnique({ where: { id: payment.renewalPackageId } })
    : null;

  const today = todayIso();
  const baseDate = member.endDate > today ? member.endDate : today;
  const newEndDate = addDaysIso(baseDate, payment.renewalDays);

  await tx.member.update({
    where: { id: member.id },
    data: {
      endDate: newEndDate,
      totalDays: Math.max(member.totalDays, payment.renewalDays),
      ...(pkg
        ? {
            packageId: pkg.id,
            packageType: pkg.packageType,
            sportName: pkg.sportName,
            packageName: buildPackageDisplayName(pkg.sportName, pkg.packageType, pkg.duration),
          }
        : {}),
    },
  });

  return true;
}

export interface CreateInvoiceInput {
  memberId?: string;
  memberName: string;
  memberPhone?: string;
  packageId?: string;
  packageName?: string;
  renewalPackageId?: string;
  renewalDays?: number;
  category: PaymentCategory;
  amount: number;
  discount?: number;
  initialPaidAmount?: number;
  method: PaymentMethod;
  status: "PAID" | "PENDING" | "OVERDUE" | "AWAITING_APPROVAL";
  dueDate: string;
  description?: string;
  trackingCode?: string;
  idempotencyKey?: string;
  actorUserId?: string;
  submittedByUserId?: string;
  submittedNote?: string;
}

/**
 * صدور اتمیک فاکتور + ثبت بدهی/پرداخت اولیه در دفتر کل (PaymentTransaction) + همگام‌سازی تراز عضو
 */
export async function createInvoiceTx(tx: Prisma.TransactionClient, input: CreateInvoiceInput) {
  // پشتیبانی از Idempotency: اگر کلید تکراری است همان فاکتور قبلی برگردد
  if (input.idempotencyKey) {
    const existing = await tx.payment.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: { transactions: { orderBy: { createdAt: "asc" } } },
    });
    if (existing) {
      return { payment: existing, duplicate: true };
    }
  }

  const amount = assertSafeToman(input.amount, "مبلغ فاکتور");
  const discount = assertSafeToman(input.discount ?? 0, "تخفیف");
  if (discount > amount) {
    throw new AppError("تخفیف نمی‌تواند بیشتر از مبلغ اصلی باشد.", 400, {
      discount: "تخفیف بیش از مبلغ اصلی است.",
    });
  }

  const finalAmount = amount - discount;
  let paidAmount = input.initialPaidAmount !== undefined ? assertSafeToman(input.initialPaidAmount, "مبلغ پرداخت‌شده") : 0;

  if (input.status === "PAID" && input.initialPaidAmount === undefined) {
    paidAmount = finalAmount;
  }
  if (paidAmount > finalAmount) {
    throw new AppError("مبلغ پرداخت‌شده نمی‌تواند بیشتر از مبلغ نهایی فاکتور باشد.", 400, {
      initialPaidAmount: "مبلغ پرداخت‌شده بیشتر از مبلغ نهایی است.",
    });
  }

  const today = todayIso();
  const effectiveStatus: PaymentStatus =
    paidAmount >= finalAmount && finalAmount > 0
      ? "PAID"
      : input.status === "PAID" && paidAmount < finalAmount
        ? "PENDING"
        : input.status === "PAID" && finalAmount === 0
          ? "PAID"
          : input.status;

  if (input.trackingCode) {
    const codeExists = await tx.payment.findFirst({
      where: { submittedTrackingCode: input.trackingCode },
      select: { id: true },
    });
    if (codeExists) {
      throw new AppError("این کد پیگیری قبلاً برای فاکتور دیگری ثبت شده است.", 409, {
        trackingCode: "کد پیگیری تکراری است.",
      });
    }
  }

  const invoiceNumber = await nextInvoiceNumberTx(tx);
  const paymentId = makeId("pay");

  const created = await tx.payment.create({
    data: {
      id: paymentId,
      invoiceNumber,
      idempotencyKey: input.idempotencyKey || null,
      memberId: input.memberId || null,
      memberName: input.memberName,
      memberPhone: input.memberPhone || null,
      packageId: input.packageId || null,
      packageName: input.packageName || null,
      renewalPackageId: input.renewalPackageId || null,
      renewalDays: input.renewalDays ?? null,
      category: input.category,
      amount,
      discount,
      finalAmount,
      paidAmount,
      method: input.method,
      status: effectiveStatus,
      paidAt: effectiveStatus === "PAID" ? today : null,
      approvedAt: effectiveStatus === "PAID" ? new Date() : null,
      approvedByUserId: effectiveStatus === "PAID" ? (input.actorUserId ?? null) : null,
      dueDate: effectiveStatus === "PAID" ? today : input.dueDate,
      description: input.description || null,
      submittedTrackingCode: input.trackingCode || null,
      submittedMethod: input.status === "AWAITING_APPROVAL" ? input.method : null,
      submittedPaidAt: input.status === "AWAITING_APPROVAL" ? today : null,
      submittedNote: input.submittedNote || null,
      submittedAt: input.status === "AWAITING_APPROVAL" ? new Date() : null,
      submittedByUserId: input.submittedByUserId || null,
      createdAt: today,
    },
  });

  // ثبت صدور بدهی در دفتر کل
  await tx.paymentTransaction.create({
    data: {
      id: makeId("tx"),
      paymentId: created.id,
      type: "CHARGE",
      amount: finalAmount,
      method: input.method,
      note: input.description || `صدور فاکتور ${invoiceNumber}`,
      actorUserId: input.actorUserId || null,
    },
  });

  // ثبت پرداخت اولیه (کامل یا جزئی) در دفتر کل
  if (paidAmount > 0) {
    await tx.paymentTransaction.create({
      data: {
        id: makeId("tx"),
        paymentId: created.id,
        type: "PAYMENT",
        amount: paidAmount,
        method: input.method,
        trackingCode: input.trackingCode || null,
        note: paidAmount >= finalAmount ? "تسویه کامل هم‌زمان با صدور فاکتور" : "پرداخت جزئی هم‌زمان با صدور فاکتور",
        actorUserId: input.actorUserId || null,
      },
    });
  }

  await recalculateMemberBalancesTx(tx, created.memberId);
  if (effectiveStatus === "PAID") {
    await applyRenewalIfNeededTx(tx, created.id);
  }

  const full = await tx.payment.findUniqueOrThrow({
    where: { id: created.id },
    include: { transactions: { orderBy: { createdAt: "asc" } } },
  });

  return { payment: full, duplicate: false };
}

/**
 * ثبت درخواست پرداخت دستی توسط ورزشکار (PENDING | OVERDUE -> AWAITING_APPROVAL)
 */
export async function submitPaymentRequestTx(
  tx: Prisma.TransactionClient,
  params: {
    paymentId: string;
    actorUserId: string;
    trackingCode: string;
    method: PaymentMethod;
    paidDate: string;
    note?: string;
  }
) {
  const existingCode = await tx.payment.findFirst({
    where: {
      submittedTrackingCode: params.trackingCode,
      NOT: { id: params.paymentId },
    },
    select: { id: true },
  });
  if (existingCode) {
    throw new AppError("این کد پیگیری قبلاً برای فاکتور دیگری ثبت شده است.", 409, {
      trackingCode: "کد پیگیری تکراری است.",
    });
  }

  const updated = await tx.payment.updateMany({
    where: {
      id: params.paymentId,
      status: { in: ["PENDING", "OVERDUE"] },
    },
    data: {
      status: "AWAITING_APPROVAL",
      submittedTrackingCode: params.trackingCode,
      submittedMethod: params.method,
      submittedPaidAt: params.paidDate,
      submittedNote: params.note || null,
      submittedAt: new Date(),
      submittedByUserId: params.actorUserId,
      rejectionReason: null,
    },
  });

  if (updated.count !== 1) {
    throw new AppError("این فاکتور در وضعیت قابل ثبت درخواست پرداخت نیست.", 409);
  }

  return tx.payment.findUniqueOrThrow({
    where: { id: params.paymentId },
    include: { transactions: { orderBy: { createdAt: "asc" } } },
  });
}

/**
 * ثبت پرداخت جزئی یا کامل توسط مدیر (اتمیک و بدون امکان پرداخت بیش از مانده)
 */
export async function recordManualPaymentTx(
  tx: Prisma.TransactionClient,
  params: {
    paymentId: string;
    amount: number;
    method: PaymentMethod;
    trackingCode?: string;
    note?: string;
    actorUserId: string;
  }
) {
  const payment = await tx.payment.findUnique({ where: { id: params.paymentId } });
  if (!payment) throw new AppError("فاکتور یافت نشد.", 404);

  if (!["PENDING", "OVERDUE", "AWAITING_APPROVAL"].includes(payment.status)) {
    throw new AppError("امکان ثبت پرداخت روی این فاکتور وجود ندارد.", 409);
  }

  const payAmount = assertSafeToman(params.amount, "مبلغ دریافتی");
  if (payAmount <= 0) {
    throw new AppError("مبلغ دریافتی باید بزرگ‌تر از صفر باشد.", 400);
  }

  const remaining = Math.max(0, payment.finalAmount - payment.paidAmount);
  if (payAmount > remaining) {
    throw new AppError(`مبلغ دریافتی نمی‌تواند بیشتر از مانده فاکتور (${remaining.toLocaleString("fa-IR")} تومان) باشد.`, 400, {
      amount: "مبلغ بیش از مانده فاکتور است.",
    });
  }

  const nextPaid = payment.paidAmount + payAmount;
  const isNowPaid = nextPaid >= payment.finalAmount;
  const today = todayIso();

  // قفل خوش‌بینانه با بررسی paidAmount و status قبلی (جلوگیری از Race Condition)
  const claim = await tx.payment.updateMany({
    where: {
      id: payment.id,
      status: payment.status,
      paidAmount: payment.paidAmount,
    },
    data: {
      paidAmount: nextPaid,
      method: params.method,
      status: isNowPaid ? "PAID" : payment.status,
      ...(isNowPaid
        ? {
            paidAt: today,
            approvedAt: new Date(),
            approvedByUserId: params.actorUserId,
            rejectionReason: null,
          }
        : {}),
    },
  });

  if (claim.count !== 1) {
    throw new AppError("این فاکتور هم‌زمان تغییر کرده است. لطفاً صفحه را تازه‌سازی کنید.", 409);
  }

  await tx.paymentTransaction.create({
    data: {
      id: makeId("tx"),
      paymentId: payment.id,
      type: "PAYMENT",
      amount: payAmount,
      method: params.method,
      trackingCode: params.trackingCode || payment.submittedTrackingCode || null,
      note: params.note || (isNowPaid ? "تسویه کامل فاکتور" : "ثبت پرداخت جزئی"),
      actorUserId: params.actorUserId,
    },
  });

  await recalculateMemberBalancesTx(tx, payment.memberId);
  if (isNowPaid) {
    await applyRenewalIfNeededTx(tx, payment.id);
  }

  return tx.payment.findUniqueOrThrow({
    where: { id: payment.id },
    include: { transactions: { orderBy: { createdAt: "asc" } } },
  });
}

/**
 * تایید نهایی و اتمیک فاکتور توسط مدیر (تسویه کامل مانده + اعمال یک‌باره تمدید)
 */
export async function approvePaymentTx(
  tx: Prisma.TransactionClient,
  params: {
    paymentId: string;
    actorUserId: string;
    method?: PaymentMethod;
    trackingCode?: string;
    note?: string;
  }
) {
  const payment = await tx.payment.findUnique({ where: { id: params.paymentId } });
  if (!payment) throw new AppError("فاکتور یافت نشد.", 404);

  if (!["PENDING", "OVERDUE", "AWAITING_APPROVAL"].includes(payment.status)) {
    throw new AppError("این فاکتور قبلاً تایید، لغو یا استرداد شده است.", 409);
  }

  const remaining = Math.max(0, payment.finalAmount - payment.paidAmount);
  const effectiveMethod = (params.method || payment.submittedMethod || payment.method) as PaymentMethod;
  const effectiveTracking = params.trackingCode || payment.submittedTrackingCode || undefined;

  if (remaining > 0) {
    return recordManualPaymentTx(tx, {
      paymentId: payment.id,
      amount: remaining,
      method: effectiveMethod,
      trackingCode: effectiveTracking,
      note: params.note || "تایید پرداخت و تسویه نهایی توسط مدیر",
      actorUserId: params.actorUserId,
    });
  }

  // فاکتور صفر تومانی یا قبلاً کاملاً پرداخت‌شده
  const today = todayIso();
  const claim = await tx.payment.updateMany({
    where: {
      id: payment.id,
      status: { in: ["PENDING", "OVERDUE", "AWAITING_APPROVAL"] },
    },
    data: {
      status: "PAID",
      paidAt: today,
      approvedAt: new Date(),
      approvedByUserId: params.actorUserId,
      rejectionReason: null,
    },
  });
  if (claim.count !== 1) {
    throw new AppError("این فاکتور هم‌زمان توسط کاربر دیگری تغییر داده شده است.", 409);
  }

  await recalculateMemberBalancesTx(tx, payment.memberId);
  await applyRenewalIfNeededTx(tx, payment.id);

  return tx.payment.findUniqueOrThrow({
    where: { id: payment.id },
    include: { transactions: { orderBy: { createdAt: "asc" } } },
  });
}

/**
 * رد درخواست پرداخت دستی توسط مدیر (AWAITING_APPROVAL -> PENDING یا OVERDUE)
 */
export async function rejectPaymentRequestTx(
  tx: Prisma.TransactionClient,
  params: { paymentId: string; reason: string; actorUserId: string }
) {
  const payment = await tx.payment.findUnique({ where: { id: params.paymentId } });
  if (!payment) throw new AppError("فاکتور یافت نشد.", 404);
  if (payment.status !== "AWAITING_APPROVAL") {
    throw new AppError("فقط فاکتورهای در انتظار تایید قابل رد هستند.", 409);
  }

  const today = todayIso();
  const nextStatus = payment.dueDate < today ? "OVERDUE" : "PENDING";

  const claim = await tx.payment.updateMany({
    where: { id: payment.id, status: "AWAITING_APPROVAL" },
    data: {
      status: nextStatus,
      rejectionReason: params.reason,
      // آزاد کردن کد پیگیری ردشده تا ورزشکار بتواند کد صحیح را دوباره ثبت کند
      submittedTrackingCode: null,
    },
  });
  if (claim.count !== 1) {
    throw new AppError("این فاکتور هم‌زمان تغییر کرده است.", 409);
  }

  await tx.paymentTransaction.create({
    data: {
      id: makeId("tx"),
      paymentId: payment.id,
      type: "ADJUSTMENT",
      amount: 0,
      method: payment.submittedMethod || payment.method,
      trackingCode: payment.submittedTrackingCode || null,
      note: `رد درخواست پرداخت: ${params.reason}`,
      actorUserId: params.actorUserId,
    },
  });

  await recalculateMemberBalancesTx(tx, payment.memberId);

  return tx.payment.findUniqueOrThrow({
    where: { id: payment.id },
    include: { transactions: { orderBy: { createdAt: "asc" } } },
  });
}

/**
 * استرداد وجه (فقط از وضعیت PAID -> REFUNDED)
 */
export async function refundPaymentTx(
  tx: Prisma.TransactionClient,
  params: { paymentId: string; reason: string; actorUserId: string }
) {
  const payment = await tx.payment.findUnique({ where: { id: params.paymentId } });
  if (!payment) throw new AppError("فاکتور یافت نشد.", 404);
  if (payment.status !== "PAID") {
    throw new AppError("فقط فاکتورهای پرداخت‌شده قابل استرداد هستند.", 409);
  }

  const claim = await tx.payment.updateMany({
    where: { id: payment.id, status: "PAID" },
    data: {
      status: "REFUNDED",
      rejectionReason: params.reason,
    },
  });
  if (claim.count !== 1) {
    throw new AppError("این فاکتور هم‌زمان تغییر کرده است.", 409);
  }

  if (payment.paidAmount > 0) {
    await tx.paymentTransaction.create({
      data: {
        id: makeId("tx"),
        paymentId: payment.id,
        type: "REFUND",
        amount: payment.paidAmount,
        method: payment.method,
        trackingCode: payment.submittedTrackingCode || null,
        note: `استرداد وجه: ${params.reason}`,
        actorUserId: params.actorUserId,
      },
    });
  }

  await recalculateMemberBalancesTx(tx, payment.memberId);

  return tx.payment.findUniqueOrThrow({
    where: { id: payment.id },
    include: { transactions: { orderBy: { createdAt: "asc" } } },
  });
}

/**
 * لغو فاکتور باز بدون پرداخت (PENDING | OVERDUE | AWAITING_APPROVAL -> CANCELLED)
 */
export async function cancelPaymentTx(
  tx: Prisma.TransactionClient,
  params: { paymentId: string; reason?: string; actorUserId: string }
) {
  const payment = await tx.payment.findUnique({ where: { id: params.paymentId } });
  if (!payment) throw new AppError("فاکتور یافت نشد.", 404);
  if (!["PENDING", "OVERDUE", "AWAITING_APPROVAL"].includes(payment.status)) {
    throw new AppError("فقط فاکتورهای باز قابل لغو هستند.", 409);
  }
  if (payment.paidAmount > 0) {
    throw new AppError("این فاکتور دارای پرداخت جزئی است. ابتدا نسبت به استرداد یا تسویه آن اقدام کنید.", 409);
  }

  const claim = await tx.payment.updateMany({
    where: {
      id: payment.id,
      status: { in: ["PENDING", "OVERDUE", "AWAITING_APPROVAL"] },
      paidAmount: 0,
    },
    data: {
      status: "CANCELLED",
      rejectionReason: params.reason || "لغو توسط مدیر",
      submittedTrackingCode: null,
    },
  });
  if (claim.count !== 1) {
    throw new AppError("این فاکتور هم‌زمان تغییر کرده است.", 409);
  }

  await tx.paymentTransaction.create({
    data: {
      id: makeId("tx"),
      paymentId: payment.id,
      type: "REVERSAL",
      amount: payment.finalAmount,
      method: payment.method,
      note: params.reason ? `لغو فاکتور: ${params.reason}` : "لغو فاکتور باز توسط مدیر",
      actorUserId: params.actorUserId,
    },
  });

  await recalculateMemberBalancesTx(tx, payment.memberId);

  return tx.payment.findUniqueOrThrow({
    where: { id: payment.id },
    include: { transactions: { orderBy: { createdAt: "asc" } } },
  });
}

/**
 * به‌روزرسانی خودکار فاکتورهای معوق بر اساس تاریخ سررسید
 */
export async function syncOverdueInvoices(): Promise<void> {
  const { prisma } = await import("./prisma");
  const today = todayIso();
  await prisma.payment.updateMany({
    where: {
      status: "PENDING",
      dueDate: { lt: today },
    },
    data: {
      status: "OVERDUE",
    },
  });
}
