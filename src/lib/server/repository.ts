import crypto from "crypto";
import { readDb, mutateDb } from "./db";
import type { DatabaseSchema } from "./seed";
import type {
  BodyProgress,
  ClubSettings,
  FinanceSummary,
  Member,
  Payment,
  SportOrTypeItem,
  StoredUser,
  Trainer,
  TrainerPayout,
  TrainingSession,
  WorkoutPackage,
  WorkoutPlan,
} from "@/types";
import { computeSubscriptionStatus, diffDaysFromToday, getRelativeJalaliMonthLabel, todayIso } from "@/lib/utils";

export function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString("hex")}`;
}

export function generateInvoiceNumber(db: DatabaseSchema): string {
  const seq = 1001 + db.payments.length;
  return `INV-1405-${seq}`;
}

/**
 * به‌روزرسانی خودکار daysRemaining و status هر عضو هنگام خواندن
 */
export function refreshMemberStatus(member: Member, warningDays = 7): Member {
  const days = Math.max(0, diffDaysFromToday(member.endDate));
  return {
    ...member,
    daysRemaining: days,
    status: computeSubscriptionStatus(days, warningDays),
  };
}

export function computeFinanceSummary(db: DatabaseSchema): FinanceSummary {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const isSameMonth = (iso?: string) => {
    if (!iso) return false;
    const d = new Date(iso);
    return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
  };

  const paidPayments = db.payments.filter((p) => p.status === "PAID");
  const monthRevenue = paidPayments
    .filter((p) => isSameMonth(p.paidAt || p.createdAt))
    .reduce((acc, p) => acc + p.finalAmount, 0);
  const totalRevenue = paidPayments.reduce((acc, p) => acc + p.finalAmount, 0);

  const pendingAmount = db.payments
    .filter((p) => p.status === "PENDING" || p.status === "OVERDUE")
    .reduce((acc, p) => acc + p.finalAmount, 0);

  const overdueCount = db.payments.filter((p) => p.status === "OVERDUE").length;

  const monthExpenses = db.payouts
    .filter((po) => po.status === "PAID" && isSameMonth(po.paidAt || po.createdAt))
    .reduce((acc, po) => acc + po.totalAmount, 0);

  const pendingPayoutsTotal = db.payouts
    .filter((po) => po.status === "PENDING")
    .reduce((acc, po) => acc + po.totalAmount, 0);

  // سری ۶ ماه اخیر
  const monthlySeries = Array.from({ length: 6 }, (_, idx) => {
    const monthsAgo = 5 - idx;
    const target = new Date();
    target.setDate(15);
    target.setMonth(target.getMonth() - monthsAgo);
    const ty = target.getFullYear();
    const tm = target.getMonth();

    const rev = paidPayments
      .filter((p) => {
        const d = new Date(p.paidAt || p.createdAt);
        return d.getFullYear() === ty && d.getMonth() === tm;
      })
      .reduce((sum, p) => sum + p.finalAmount, 0);

    const exp = db.payouts
      .filter((po) => {
        const d = new Date(po.paidAt || po.createdAt);
        return d.getFullYear() === ty && d.getMonth() === tm;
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
  for (const p of paidPayments) {
    categoryMap.set(p.category, (categoryMap.get(p.category) || 0) + p.finalAmount);
  }
  const categoryBreakdown = Array.from(categoryMap.entries()).map(([name, value]) => ({ name, value }));

  return {
    monthRevenue,
    totalRevenue,
    pendingAmount,
    overdueCount,
    monthExpenses,
    netProfit: monthRevenue - monthExpenses,
    paidInvoicesCount: paidPayments.length,
    pendingPayoutsTotal,
    revenueGrowthPercent,
    monthlySeries,
    categoryBreakdown,
  };
}

export const repository = {
  // ===== Users =====
  async findUserByPhone(phone: string): Promise<StoredUser | undefined> {
    const db = await readDb();
    return db.users.find((u) => u.phone === phone);
  },

  async findUserById(id: string): Promise<StoredUser | undefined> {
    const db = await readDb();
    return db.users.find((u) => u.id === id);
  },

  // ===== Settings =====
  async getSettings(): Promise<ClubSettings> {
    const db = await readDb();
    return db.settings;
  },

  async updateSettings(patch: Omit<ClubSettings, "updatedAt">): Promise<ClubSettings> {
    return mutateDb((db) => {
      db.settings = { ...patch, updatedAt: todayIso() };
      return db.settings;
    });
  },

  // ===== Sports & Package Types =====
  async getSportsAndTypes(): Promise<{ sports: SportOrTypeItem[]; packageTypes: SportOrTypeItem[] }> {
    const db = await readDb();
    return { sports: db.sports, packageTypes: db.packageTypes };
  },

  async saveSportsAndTypes(data: { sports?: SportOrTypeItem[]; packageTypes?: SportOrTypeItem[] }) {
    return mutateDb((db) => {
      if (data.sports) db.sports = data.sports;
      if (data.packageTypes) db.packageTypes = data.packageTypes;
      return { sports: db.sports, packageTypes: db.packageTypes };
    });
  },

  // ===== Packages =====
  async getPackages(): Promise<WorkoutPackage[]> {
    const db = await readDb();
    return db.packages;
  },

  // ===== Trainers =====
  async getTrainers(): Promise<Trainer[]> {
    const db = await readDb();
    return db.trainers.map((t) => ({
      ...t,
      activeAthletesCount: db.members.filter((m) => m.trainerId === t.id).length,
    }));
  },

  // ===== Members =====
  async getMembers(): Promise<Member[]> {
    const db = await readDb();
    const warningDays = db.settings.autoReminderDays || 7;
    return db.members.map((m) => refreshMemberStatus(m, warningDays));
  },

  // ===== Finance =====
  async getPayments(): Promise<Payment[]> {
    const db = await readDb();
    return [...db.payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getPayouts(): Promise<TrainerPayout[]> {
    const db = await readDb();
    return [...db.payouts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getFinanceSummary(): Promise<FinanceSummary> {
    const db = await readDb();
    return computeFinanceSummary(db);
  },

  // ===== Training =====
  async getPlans(filter?: { trainerId?: string; memberId?: string }): Promise<WorkoutPlan[]> {
    const db = await readDb();
    return db.plans.filter((p) => {
      if (filter?.trainerId && p.trainerId !== filter.trainerId) return false;
      if (filter?.memberId && p.memberId !== filter.memberId) return false;
      return true;
    });
  },

  async getSessions(filter?: { trainerId?: string; memberId?: string }): Promise<TrainingSession[]> {
    const db = await readDb();
    return db.sessions
      .filter((s) => {
        if (filter?.trainerId && s.trainerId !== filter.trainerId) return false;
        if (filter?.memberId && s.memberId !== filter.memberId) return false;
        return true;
      })
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  },

  async getProgress(memberId: string): Promise<BodyProgress[]> {
    const db = await readDb();
    return db.progress
      .filter((r) => r.memberId === memberId)
      .sort((a, b) => a.date.localeCompare(b.date));
  },
};
