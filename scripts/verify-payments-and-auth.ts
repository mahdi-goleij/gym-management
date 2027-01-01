import assert from "assert";
import crypto from "crypto";
import { PrismaClient } from "@prisma/client";
import {
  approvePaymentTx,
  cancelPaymentTx,
  createInvoiceTx,
  makeId,
  recordManualPaymentTx,
  refundPaymentTx,
  rejectPaymentRequestTx,
  submitPaymentRequestTx,
} from "../src/lib/server/finance";
import { hashPassword, verifyPassword } from "../src/lib/server/password";
import { generateOtpCode, hashOtpCode } from "../src/lib/server/session-token";
import { sanitizeCsvCell } from "../src/lib/utils/csv";
import { addDaysIso, todayIso } from "../src/lib/utils/date";

const prisma = new PrismaClient();

async function run() {
  console.log("Running payment ledger, security, and auth verification...");

  const tag = crypto.randomBytes(4).toString("hex");
  const today = todayIso();

  // Create isolated test member & package
  const pkg = await prisma.workoutPackage.create({
    data: {
      id: `test-pkg-${tag}`,
      title: "تست پکیج",
      sportName: "بدنسازی",
      packageType: "VIP",
      durationValue: 1,
      durationUnit: "ماه",
      duration: "۱ ماهه",
      durationDays: 30,
      priceAmount: 2_000_000,
      featuresJson: "[]",
      active: true,
      createdAt: today,
    },
  });

  const member = await prisma.member.create({
    data: {
      id: `test-mem-${tag}`,
      fullName: "ورزشکار تست مالی",
      phoneNumber: `0999${String(crypto.randomInt(1000000, 9999999))}`,
      sportName: "بدنسازی",
      packageId: pkg.id,
      packageType: "VIP",
      packageName: "بدنسازی (VIP) — ۱ ماهه",
      startDate: today,
      endDate: today,
      totalDays: 30,
      paidAmount: 0,
      debtAmount: 0,
      createdAt: today,
    },
  });

  try {
    // 1. Test atomic invoice numbering & idempotency
    const inv1 = await prisma.$transaction((tx) =>
      createInvoiceTx(tx, {
        memberId: member.id,
        memberName: member.fullName,
        memberPhone: member.phoneNumber,
        packageId: pkg.id,
        renewalPackageId: pkg.id,
        renewalDays: 30,
        category: "تمدید اشتراک",
        amount: 2_000_000,
        discount: 200_000,
        method: "کارت‌به‌کارت",
        status: "PENDING",
        dueDate: addDaysIso(today, 5),
        idempotencyKey: `idem-${tag}`,
        description: "تست تمدید",
      })
    );
    assert.strictEqual(inv1.duplicate, false);
    assert.strictEqual(inv1.payment.finalAmount, 1_800_000);
    assert.strictEqual(inv1.payment.paidAmount, 0);

    const inv1Dup = await prisma.$transaction((tx) =>
      createInvoiceTx(tx, {
        memberId: member.id,
        memberName: member.fullName,
        category: "تمدید اشتراک",
        amount: 2_000_000,
        method: "کارت‌به‌کارت",
        status: "PENDING",
        dueDate: addDaysIso(today, 5),
        idempotencyKey: `idem-${tag}`,
      })
    );
    assert.strictEqual(inv1Dup.duplicate, true);
    assert.strictEqual(inv1Dup.payment.id, inv1.payment.id);

    // Check member debt reflects pending invoice
    let mState = await prisma.member.findUniqueOrThrow({ where: { id: member.id } });
    assert.strictEqual(mState.debtAmount, 1_800_000);
    assert.strictEqual(mState.paidAmount, 0);
    assert.strictEqual(mState.endDate, today, "Subscription must NOT extend before approval!");

    // 2. Test submit -> reject -> resubmit -> approve + double-approve guard
    const tracking1 = `TRK-${tag}-1`;
    const submitted = await prisma.$transaction((tx) =>
      submitPaymentRequestTx(tx, {
        paymentId: inv1.payment.id,
        actorUserId: "test-athlete",
        trackingCode: tracking1,
        method: "کارت‌به‌کارت",
        paidDate: today,
      })
    );
    assert.strictEqual(submitted.status, "AWAITING_APPROVAL");

    const rejected = await prisma.$transaction((tx) =>
      rejectPaymentRequestTx(tx, {
        paymentId: inv1.payment.id,
        reason: "کد پیگیری نامعتبر بود",
        actorUserId: "test-manager",
      })
    );
    assert.strictEqual(rejected.status, "PENDING");
    assert.strictEqual(rejected.submittedTrackingCode, null, "Tracking code should be freed on reject");

    await prisma.$transaction((tx) =>
      submitPaymentRequestTx(tx, {
        paymentId: inv1.payment.id,
        actorUserId: "test-athlete",
        trackingCode: `TRK-${tag}-2`,
        method: "کارت‌به‌کارت",
        paidDate: today,
      })
    );

    const approved = await prisma.$transaction((tx) =>
      approvePaymentTx(tx, {
        paymentId: inv1.payment.id,
        actorUserId: "test-manager",
      })
    );
    assert.strictEqual(approved.status, "PAID");
    assert.strictEqual(approved.paidAmount, 1_800_000);
    assert.ok(approved.renewalAppliedAt, "Renewal must be marked applied");

    mState = await prisma.member.findUniqueOrThrow({ where: { id: member.id } });
    assert.strictEqual(mState.paidAmount, 1_800_000);
    assert.strictEqual(mState.debtAmount, 0);
    assert.strictEqual(mState.endDate, addDaysIso(today, 30), "Subscription must extend exactly once");

    // Double-approval must fail
    await assert.rejects(
      () =>
        prisma.$transaction((tx) =>
          approvePaymentTx(tx, {
            paymentId: inv1.payment.id,
            actorUserId: "test-manager",
          })
        ),
      /قبلاً تایید/
    );

    // 3. Test partial payments + auto-transition to PAID
    const inv2 = await prisma.$transaction((tx) =>
      createInvoiceTx(tx, {
        memberId: member.id,
        memberName: member.fullName,
        category: "شهریه اشتراک",
        amount: 1_000_000,
        discount: 0,
        initialPaidAmount: 400_000,
        method: "نقدی",
        status: "PENDING",
        dueDate: addDaysIso(today, 10),
      })
    );
    assert.strictEqual(inv2.payment.status, "PENDING");
    assert.strictEqual(inv2.payment.paidAmount, 400_000);
    assert.notStrictEqual(inv2.payment.invoiceNumber, inv1.payment.invoiceNumber);

    // Overpayment must fail
    await assert.rejects(
      () =>
        prisma.$transaction((tx) =>
          recordManualPaymentTx(tx, {
            paymentId: inv2.payment.id,
            amount: 700_000,
            method: "کارت‌خوان",
            actorUserId: "test-manager",
          })
        ),
      /بیشتر از مانده/
    );

    const settledInv2 = await prisma.$transaction((tx) =>
      recordManualPaymentTx(tx, {
        paymentId: inv2.payment.id,
        amount: 600_000,
        method: "کارت‌خوان",
        actorUserId: "test-manager",
      })
    );
    assert.strictEqual(settledInv2.status, "PAID");
    assert.strictEqual(settledInv2.paidAmount, 1_000_000);

    // 4. Test refund reconciles balances
    const refunded = await prisma.$transaction((tx) =>
      refundPaymentTx(tx, {
        paymentId: inv2.payment.id,
        reason: "درخواست انصراف",
        actorUserId: "test-manager",
      })
    );
    assert.strictEqual(refunded.status, "REFUNDED");

    mState = await prisma.member.findUniqueOrThrow({ where: { id: member.id } });
    assert.strictEqual(mState.paidAmount, 1_800_000);
    assert.strictEqual(mState.debtAmount, 0);

    // 5. Test cancel removes open debt and keeps audit entry
    const inv3 = await prisma.$transaction((tx) =>
      createInvoiceTx(tx, {
        memberId: member.id,
        memberName: member.fullName,
        category: "بوفه و فروشگاه",
        amount: 250_000,
        method: "نقدی",
        status: "PENDING",
        dueDate: addDaysIso(today, 3),
      })
    );
    const cancelled = await prisma.$transaction((tx) =>
      cancelPaymentTx(tx, { paymentId: inv3.payment.id, reason: "ثبت اشتباه", actorUserId: "test-manager" })
    );
    assert.strictEqual(cancelled.status, "CANCELLED");

    mState = await prisma.member.findUniqueOrThrow({ where: { id: member.id } });
    assert.strictEqual(mState.debtAmount, 0);

    // 6. Test password hashing & OTP HMAC verification
    const pwHash = await hashPassword("StrongPass!23");
    assert.strictEqual(await verifyPassword("StrongPass!23", pwHash), true);
    assert.strictEqual(await verifyPassword("WrongPass", pwHash), false);

    const otp = generateOtpCode();
    assert.match(otp, /^\d{5}$/);
    const otpHash1 = hashOtpCode("09120000001", "login", otp);
    const otpHash2 = hashOtpCode("09120000001", "login", otp);
    const otpHashOther = hashOtpCode("09120000002", "login", otp);
    assert.strictEqual(otpHash1, otpHash2);
    assert.notStrictEqual(otpHash1, otpHashOther);

    // 7. Test CSV formula injection sanitizer
    assert.strictEqual(sanitizeCsvCell("=cmd|' /C calc'!A0"), "'=cmd|' /C calc'!A0");
    assert.strictEqual(sanitizeCsvCell("+1234"), "'+1234");
    assert.strictEqual(sanitizeCsvCell("سلام"), "سلام");

    // Verify all test invoice numbers are distinct
    const invNumbers = [inv1.payment.invoiceNumber, inv2.payment.invoiceNumber, inv3.payment.invoiceNumber];
    assert.strictEqual(new Set(invNumbers).size, 3);

    // Keep makeId referenced
    assert.ok(makeId("chk").startsWith("chk-"));

    console.log("ALL VERIFICATION ASSERTIONS PASSED!");
  } finally {
    // Cleanup test records
    await prisma.payment.deleteMany({ where: { memberId: member.id } });
    await prisma.member.delete({ where: { id: member.id } }).catch(() => undefined);
    await prisma.workoutPackage.delete({ where: { id: pkg.id } }).catch(() => undefined);
    await prisma.$disconnect();
  }
}

run().catch((err) => {
  console.error("VERIFICATION FAILED:", err);
  process.exit(1);
});
