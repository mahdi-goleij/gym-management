import { prisma } from "./prisma";
import {
  mapMember,
  mapPackage,
  mapPayment,
  mapPayout,
  mapPlan,
  mapProgress,
  mapSession,
  mapSettings,
  mapTrainer,
} from "./mappers";
import { makeId, syncOverdueInvoices } from "./finance";
import { getRelativeJalaliMonthLabel, todayIso } from "@/lib/utils";
import type {
  BodyProgress,
  ClubSettings,
  FinanceSummary,
  Member,
  Payment,
  SportOrTypeItem,
  Trainer,
  TrainerPayout,
  TrainingSession,
  WorkoutPackage,
  WorkoutPlan,
} from "@/types";

export { makeId };

export async function computeFinanceSummaryFromDb(): Promise<FinanceSummary> {
  await syncOverdueInvoices();

  const [payments, payouts] = await Promise.all([
    prisma.payment.findMany(),
    prisma.trainerPayout.findMany(),
  ]);

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const isSameMonth = (iso?: string | null) => {
    if (!iso) return false;
    const d = new Date(iso);
    return !Number.isNaN(d.getTime()) && d.getFullYear() === currentYear && d.getMonth() === currentMonth;
  };

  // فقط مبالغ واقعی دریافت‌شده روی فاکتورهای غیرلغو/غیراستردادی
  const activeWithPayments = payments.filter(
    (p) => p.status !== "REFUNDED" && p.status !== "CANCELLED" && p.paidAmount > 0
  );
  const paidInvoices = payments.filter((p) => p.status === "PAID");

  const monthRevenue = activeWithPayments
    .filter((p) => isSameMonth(p.paidAt || p.createdAt))
    .reduce((acc, p) => acc + p.paidAmount, 0);

  const totalRevenue = activeWithPayments.reduce((acc, p) => acc + p.paidAmount, 0);

  const pendingAmount = payments
    .filter((p) => p.status === "PENDING" || p.status === "OVERDUE" || p.status === "AWAITING_APPROVAL")
    .reduce((acc, p) => acc + Math.max(0, p.finalAmount - p.paidAmount), 0);

  const overdueCount = payments.filter((p) => p.status === "OVERDUE").length;
  const awaitingApprovalCount = payments.filter((p) => p.status === "AWAITING_APPROVAL").length;

  const monthExpenses = payouts
    .filter((po) => po.status === "PAID" && isSameMonth(po.paidAt || po.createdAt))
    .reduce((acc, po) => acc + po.totalAmount, 0);

  const pendingPayoutsTotal = payouts
    .filter((po) => po.status === "PENDING")
    .reduce((acc, po) => acc + po.totalAmount, 0);

  const monthlySeries = Array.from({ length: 6 }, (_, idx) => {
    const monthsAgo = 5 - idx;
    const target = new Date();
    target.setDate(15);
    target.setMonth(target.getMonth() - monthsAgo);
    const ty = target.getFullYear();
    const tm = target.getMonth();

    const rev = activeWithPayments
      .filter((p) => {
        const d = new Date(p.paidAt || p.createdAt);
        return !Number.isNaN(d.getTime()) && d.getFullYear() === ty && d.getMonth() === tm;
      })
      .reduce((sum, p) => sum + p.paidAmount, 0);

    const exp = payouts
      .filter((po) => {
        if (po.status !== "PAID") return false;
        const d = new Date(po.paidAt || po.createdAt);
        return !Number.isNaN(d.getTime()) && d.getFullYear() === ty && d.getMonth() === tm;
      })
      .reduce((sum, po) => sum + po.totalAmount, 0);

    return {
      month: getRelativeJalaliMonthLabel(monthsAgo),
      revenue: rev,
      expenses: exp,
      net: rev - exp,
    };
  });

  const prevMonthRev = monthlySeries[4]?.revenue || 0;
  const revenueGrowthPercent =
    prevMonthRev > 0 ? Number((((monthRevenue - prevMonthRev) / prevMonthRev) * 100).toFixed(1)) : 0;

  const categoryMap = new Map<string, number>();
  for (const p of activeWithPayments) {
    categoryMap.set(p.category, (categoryMap.get(p.category) || 0) + p.paidAmount);
  }
  const categoryBreakdown = Array.from(categoryMap.entries()).map(([name, value]) => ({ name, value }));

  return {
    monthRevenue,
    totalRevenue,
    pendingAmount,
    overdueCount,
    awaitingApprovalCount,
    monthExpenses,
    netProfit: monthRevenue - monthExpenses,
    paidInvoicesCount: paidInvoices.length,
    pendingPayoutsTotal,
    revenueGrowthPercent,
    monthlySeries,
    categoryBreakdown,
  };
}

export const repository = {
  async getSettings(): Promise<ClubSettings> {
    const row = await prisma.clubSettings.findUnique({ where: { id: "default" } });
    if (!row) {
      const created = await prisma.clubSettings.create({
        data: {
          id: "default",
          name: "باشگاه ورزشی مانا",
          branchName: "شعبه مرکزی",
          phone: "021-88000000",
          address: "تهران",
          workingHours: "۰۶:۰۰ الی ۲۳:۰۰",
          currencyLabel: "تومان",
          autoReminderDays: 7,
          updatedAt: todayIso(),
        },
      });
      return mapSettings(created);
    }
    return mapSettings(row);
  },

  async updateSettings(patch: Omit<ClubSettings, "updatedAt">): Promise<ClubSettings> {
    const updated = await prisma.clubSettings.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        name: patch.name,
        branchName: patch.branchName,
        phone: patch.phone,
        address: patch.address,
        instagram: patch.instagram || null,
        workingHours: patch.workingHours,
        currencyLabel: patch.currencyLabel,
        autoReminderDays: patch.autoReminderDays,
        buffet: patch.features.buffet,
        lockers: patch.features.lockers,
        smsReminders: patch.features.smsReminders,
        privateCoach: patch.features.privateCoach,
        onlinePayment: patch.features.onlinePayment,
        updatedAt: todayIso(),
      },
      update: {
        name: patch.name,
        branchName: patch.branchName,
        phone: patch.phone,
        address: patch.address,
        instagram: patch.instagram || null,
        workingHours: patch.workingHours,
        currencyLabel: patch.currencyLabel,
        autoReminderDays: patch.autoReminderDays,
        buffet: patch.features.buffet,
        lockers: patch.features.lockers,
        smsReminders: patch.features.smsReminders,
        privateCoach: patch.features.privateCoach,
        onlinePayment: patch.features.onlinePayment,
        updatedAt: todayIso(),
      },
    });
    return mapSettings(updated);
  },

  async getSportsAndTypes(): Promise<{ sports: SportOrTypeItem[]; packageTypes: SportOrTypeItem[] }> {
    const [sports, packageTypes] = await Promise.all([
      prisma.sport.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.packageType.findMany({ orderBy: { sortOrder: "asc" } }),
    ]);
    return {
      sports: sports.map((s) => ({ id: s.id, name: s.name, active: s.active })),
      packageTypes: packageTypes.map((p) => ({ id: p.id, name: p.name, active: p.active })),
    };
  },

  async saveSportsAndTypes(data: { sports?: SportOrTypeItem[]; packageTypes?: SportOrTypeItem[] }) {
    return prisma.$transaction(async (tx) => {
      if (data.sports) {
        await tx.sport.deleteMany();
        for (let i = 0; i < data.sports.length; i++) {
          const item = data.sports[i];
          await tx.sport.create({
            data: { id: item.id, name: item.name, active: item.active, sortOrder: i },
          });
        }
      }
      if (data.packageTypes) {
        await tx.packageType.deleteMany();
        for (let i = 0; i < data.packageTypes.length; i++) {
          const item = data.packageTypes[i];
          await tx.packageType.create({
            data: { id: item.id, name: item.name, active: item.active, sortOrder: i },
          });
        }
      }
      const [sports, packageTypes] = await Promise.all([
        tx.sport.findMany({ orderBy: { sortOrder: "asc" } }),
        tx.packageType.findMany({ orderBy: { sortOrder: "asc" } }),
      ]);
      return {
        sports: sports.map((s) => ({ id: s.id, name: s.name, active: s.active })),
        packageTypes: packageTypes.map((p) => ({ id: p.id, name: p.name, active: p.active })),
      };
    });
  },

  async getPackages(): Promise<WorkoutPackage[]> {
    const rows = await prisma.workoutPackage.findMany({ orderBy: { createdAt: "desc" } });
    return rows.map(mapPackage);
  },

  async getTrainers(options?: { redactSensitive?: boolean; viewerTrainerId?: string }): Promise<Trainer[]> {
    const [rows, counts] = await Promise.all([
      prisma.trainer.findMany({ orderBy: { joinDate: "desc" } }),
      prisma.member.groupBy({
        by: ["trainerId"],
        _count: { _all: true },
        where: { trainerId: { not: null } },
      }),
    ]);
    const countMap = new Map<string, number>();
    for (const c of counts) {
      if (c.trainerId) countMap.set(c.trainerId, c._count._all);
    }
    return rows.map((row) => {
      const redact =
        options?.redactSensitive === true && row.id !== options?.viewerTrainerId;
      return mapTrainer(row, countMap.get(row.id) ?? 0, { redactSensitive: redact });
    });
  },

  async getMembers(): Promise<Member[]> {
    const [settings, rows] = await Promise.all([
      this.getSettings(),
      prisma.member.findMany({
        include: { trainer: { select: { fullName: true } } },
        orderBy: { createdAt: "desc" },
      }),
    ]);
    return rows.map((m) => mapMember(m, settings.autoReminderDays || 7));
  },

  async getPayments(): Promise<Payment[]> {
    await syncOverdueInvoices();
    const rows = await prisma.payment.findMany({
      include: { transactions: { orderBy: { createdAt: "asc" } } },
      orderBy: [{ createdAt: "desc" }, { invoiceNumber: "desc" }],
    });
    return rows.map(mapPayment);
  },

  async getPayouts(): Promise<TrainerPayout[]> {
    const rows = await prisma.trainerPayout.findMany({
      orderBy: { createdAt: "desc" },
    });
    return rows.map(mapPayout);
  },

  async getFinanceSummary(): Promise<FinanceSummary> {
    return computeFinanceSummaryFromDb();
  },

  async getPlans(filter?: { trainerId?: string; memberId?: string }): Promise<WorkoutPlan[]> {
    const rows = await prisma.workoutPlan.findMany({
      where: {
        ...(filter?.trainerId ? { trainerId: filter.trainerId } : {}),
        ...(filter?.memberId ? { memberId: filter.memberId } : {}),
      },
      orderBy: { updatedAt: "desc" },
    });
    return rows.map(mapPlan);
  },

  async getSessions(filter?: { trainerId?: string; memberId?: string }): Promise<TrainingSession[]> {
    const rows = await prisma.trainingSession.findMany({
      where: {
        ...(filter?.trainerId ? { trainerId: filter.trainerId } : {}),
        ...(filter?.memberId ? { memberId: filter.memberId } : {}),
      },
      orderBy: [{ date: "asc" }, { startTime: "asc" }],
    });
    return rows.map(mapSession);
  },

  async getProgress(memberId?: string): Promise<BodyProgress[]> {
    const rows = await prisma.bodyProgress.findMany({
      where: memberId ? { memberId } : undefined,
      orderBy: { date: "asc" },
    });
    return rows.map(mapProgress);
  },
};
