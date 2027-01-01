import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";
import { createSeedDatabase, type DatabaseSchema } from "../src/lib/server/seed";

const prisma = new PrismaClient();

function loadInitialData(): { data: DatabaseSchema; source: "db.json" | "seed" } {
  const jsonPath = path.join(process.cwd(), "data", "db.json");
  if (fs.existsSync(jsonPath)) {
    const raw = fs.readFileSync(jsonPath, "utf8");
    return { data: JSON.parse(raw) as DatabaseSchema, source: "db.json" };
  }
  return { data: createSeedDatabase(), source: "seed" };
}

function extractMaxInvoiceSeq(payments: DatabaseSchema["payments"]): number {
  let max = 1000;
  for (const p of payments) {
    const match = /(\d+)$/.exec(p.invoiceNumber);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > max) max = n;
    }
  }
  return max;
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

async function main() {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log("Database already seeded (users exist). Skipping seed.");
    return;
  }

  const { data, source } = loadInitialData();
  console.log(`Seeding SQLite database from ${source}...`);

  await prisma.$transaction(async (tx) => {
    // 1. Settings
    await tx.clubSettings.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        name: data.settings.name,
        branchName: data.settings.branchName,
        phone: data.settings.phone,
        address: data.settings.address,
        instagram: data.settings.instagram || null,
        workingHours: data.settings.workingHours,
        currencyLabel: data.settings.currencyLabel,
        autoReminderDays: data.settings.autoReminderDays,
        buffet: data.settings.features.buffet,
        lockers: data.settings.features.lockers,
        smsReminders: data.settings.features.smsReminders,
        privateCoach: data.settings.features.privateCoach,
        onlinePayment: data.settings.features.onlinePayment,
        updatedAt: data.settings.updatedAt,
      },
      update: {},
    });

    // 2. Sports & Package Types
    for (let i = 0; i < data.sports.length; i++) {
      const s = data.sports[i];
      await tx.sport.create({ data: { id: s.id, name: s.name, active: s.active, sortOrder: i } });
    }
    for (let i = 0; i < data.packageTypes.length; i++) {
      const pt = data.packageTypes[i];
      await tx.packageType.create({ data: { id: pt.id, name: pt.name, active: pt.active, sortOrder: i } });
    }

    // 3. Packages
    for (const pkg of data.packages) {
      await tx.workoutPackage.create({
        data: {
          id: pkg.id,
          title: pkg.title || null,
          sportName: pkg.sportName,
          packageType: pkg.packageType,
          durationValue: pkg.durationValue,
          durationUnit: pkg.durationUnit,
          duration: pkg.duration,
          durationDays: pkg.durationDays,
          priceAmount: Math.round(pkg.priceAmount),
          featuresJson: JSON.stringify(pkg.features || []),
          active: pkg.active,
          createdAt: pkg.createdAt,
        },
      });
    }

    // 4. Users
    for (const u of data.users) {
      await tx.user.create({
        data: {
          id: u.id,
          fullName: u.fullName,
          phone: u.phone,
          role: u.role,
          passwordHash: u.passwordHash,
          avatarColor: u.avatarColor || null,
          createdAt: u.createdAt,
        },
      });
    }

    const userIdSet = new Set(data.users.map((u) => u.id));
    const trainerUserMap = new Map<string, string>();
    const memberUserMap = new Map<string, string>();
    for (const u of data.users) {
      if (u.trainerId) trainerUserMap.set(u.trainerId, u.id);
      if (u.memberId) memberUserMap.set(u.memberId, u.id);
    }

    // 5. Trainers
    const trainerIds = new Set<string>();
    for (const t of data.trainers) {
      trainerIds.add(t.id);
      const linkedUserId = trainerUserMap.get(t.id) || (t.userId && userIdSet.has(t.userId) ? t.userId : null);
      await tx.trainer.create({
        data: {
          id: t.id,
          userId: linkedUserId,
          fullName: t.fullName,
          mobile: t.mobile,
          nationalId: t.nationalId,
          specialty: t.specialty,
          contractType: t.contractType,
          commissionPercent: Math.round(t.commissionPercent),
          baseSalary: Math.round(t.baseSalary),
          bio: t.bio || null,
          experienceYears: t.experienceYears ?? null,
          status: t.status,
          joinDate: t.joinDate,
        },
      });
    }

    const packageIds = new Set(data.packages.map((p) => p.id));

    // 6. Members
    const memberIds = new Set<string>();
    for (const m of data.members) {
      memberIds.add(m.id);
      const linkedUserId = memberUserMap.get(m.id) || (m.userId && userIdSet.has(m.userId) ? m.userId : null);
      await tx.member.create({
        data: {
          id: m.id,
          userId: linkedUserId,
          fullName: m.fullName,
          phoneNumber: m.phoneNumber,
          nationalId: m.nationalId || null,
          sportName: m.sportName,
          packageId: m.packageId && packageIds.has(m.packageId) ? m.packageId : null,
          packageType: m.packageType,
          packageName: m.packageName,
          startDate: m.startDate,
          endDate: m.endDate,
          totalDays: m.totalDays,
          paidAmount: Math.round(m.paidAmount),
          debtAmount: Math.round(m.debtAmount),
          trainerId: m.trainerId && trainerIds.has(m.trainerId) ? m.trainerId : null,
          notes: m.notes || null,
          createdAt: m.createdAt,
        },
      });
    }

    // 7. Payments + Ledger Transactions
    for (const p of data.payments) {
      const finalAmount = Math.max(0, Math.round(p.finalAmount));
      const paidAmount = p.status === "PAID" || p.status === "REFUNDED" ? finalAmount : 0;

      await tx.payment.create({
        data: {
          id: p.id,
          invoiceNumber: p.invoiceNumber,
          memberId: p.memberId && memberIds.has(p.memberId) ? p.memberId : null,
          memberName: p.memberName,
          memberPhone: p.memberPhone || null,
          packageId: p.packageId && packageIds.has(p.packageId) ? p.packageId : null,
          packageName: p.packageName || null,
          category: p.category,
          amount: Math.round(p.amount),
          discount: Math.round(p.discount),
          finalAmount,
          paidAmount,
          method: p.method,
          status: p.status,
          paidAt: p.paidAt || null,
          dueDate: p.dueDate,
          description: p.description || null,
          createdAt: p.createdAt,
        },
      });

      await tx.paymentTransaction.create({
        data: {
          id: `tx-charge-${p.id}`,
          paymentId: p.id,
          type: "CHARGE",
          amount: finalAmount,
          method: p.method,
          note: p.description || `صدور فاکتور ${p.invoiceNumber}`,
        },
      });

      if (paidAmount > 0) {
        await tx.paymentTransaction.create({
          data: {
            id: `tx-pay-${p.id}`,
            paymentId: p.id,
            type: "PAYMENT",
            amount: paidAmount,
            method: p.method,
            note: "مهاجرت تراکنش پرداخت‌شده اولیه",
          },
        });
      }

      if (p.status === "REFUNDED" && paidAmount > 0) {
        await tx.paymentTransaction.create({
          data: {
            id: `tx-ref-${p.id}`,
            paymentId: p.id,
            type: "REFUND",
            amount: paidAmount,
            method: p.method,
            note: "استرداد وجه اولیه",
          },
        });
      }
    }

    // Recompute exact member balances from payments to guarantee consistency
    for (const memberId of memberIds) {
      const mPayments = await tx.payment.findMany({
        where: { memberId },
        select: { status: true, finalAmount: true, paidAmount: true },
      });
      let paid = 0;
      let debt = 0;
      for (const mp of mPayments) {
        if (mp.status !== "REFUNDED" && mp.status !== "CANCELLED") paid += mp.paidAmount;
        if (mp.status === "PENDING" || mp.status === "OVERDUE" || mp.status === "AWAITING_APPROVAL") {
          debt += Math.max(0, mp.finalAmount - mp.paidAmount);
        }
      }
      await tx.member.update({ where: { id: memberId }, data: { paidAmount: paid, debtAmount: debt } });
    }

    // 8. Invoice Counter
    const maxSeq = extractMaxInvoiceSeq(data.payments);
    const year = getCurrentJalaliYear();
    await tx.counter.upsert({
      where: { key: `invoice:${year}` },
      create: { key: `invoice:${year}`, value: maxSeq },
      update: { value: maxSeq },
    });
    if (year !== "1405") {
      await tx.counter.upsert({
        where: { key: "invoice:1405" },
        create: { key: "invoice:1405", value: maxSeq },
        update: { value: maxSeq },
      });
    }

    // 9. Payouts
    for (const po of data.payouts) {
      if (!trainerIds.has(po.trainerId)) continue;
      await tx.trainerPayout.create({
        data: {
          id: po.id,
          trainerId: po.trainerId,
          trainerName: po.trainerName,
          periodLabel: po.periodLabel,
          sessionsCount: po.sessionsCount,
          baseAmount: Math.round(po.baseAmount),
          commissionAmount: Math.round(po.commissionAmount),
          bonus: Math.round(po.bonus),
          totalAmount: Math.round(po.totalAmount),
          status: po.status,
          paidAt: po.paidAt || null,
          note: po.note || null,
          createdAt: po.createdAt,
        },
      });
    }

    // 10. Plans
    for (const pl of data.plans) {
      if (!trainerIds.has(pl.trainerId) || !memberIds.has(pl.memberId)) continue;
      await tx.workoutPlan.create({
        data: {
          id: pl.id,
          title: pl.title,
          goal: pl.goal,
          trainerId: pl.trainerId,
          trainerName: pl.trainerName,
          memberId: pl.memberId,
          memberName: pl.memberName,
          level: pl.level,
          durationWeeks: pl.durationWeeks,
          exercisesJson: JSON.stringify(pl.exercises || []),
          nutritionNotes: pl.nutritionNotes || null,
          active: pl.active,
          createdAt: pl.createdAt,
          updatedAt: pl.updatedAt,
        },
      });
    }

    // 11. Sessions
    for (const s of data.sessions) {
      if (!trainerIds.has(s.trainerId)) continue;
      await tx.trainingSession.create({
        data: {
          id: s.id,
          title: s.title,
          trainerId: s.trainerId,
          trainerName: s.trainerName,
          memberId: s.memberId && memberIds.has(s.memberId) ? s.memberId : null,
          memberName: s.memberName || null,
          date: s.date,
          startTime: s.startTime,
          durationMinutes: s.durationMinutes,
          room: s.room || null,
          status: s.status,
          notes: s.notes || null,
          createdAt: s.createdAt,
        },
      });
    }

    // 12. Progress
    for (const pr of data.progress) {
      if (!memberIds.has(pr.memberId)) continue;
      await tx.bodyProgress.create({
        data: {
          id: pr.id,
          memberId: pr.memberId,
          date: pr.date,
          weightKg: pr.weightKg,
          bodyFatPercent: pr.bodyFatPercent ?? null,
          chestCm: pr.chestCm ?? null,
          waistCm: pr.waistCm ?? null,
          armCm: pr.armCm ?? null,
          notes: pr.notes || null,
          createdAt: pr.createdAt,
        },
      });
    }
  });

  console.log(`Seed complete from ${source}.`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
