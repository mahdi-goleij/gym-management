import { requireRole } from "@/lib/server/auth";
import { readDb } from "@/lib/server/db";
import { handleRouteError, jsonSuccess } from "@/lib/server/errors";
import { computeFinanceSummary, refreshMemberStatus } from "@/lib/server/repository";
import { todayIso } from "@/lib/utils";
import type { AthleteDashboardSummary, ManagerDashboardSummary, TrainerDashboardSummary } from "@/types";

export async function GET() {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;

    const db = await readDb();
    const warningDays = db.settings.autoReminderDays || 7;
    const members = db.members.map((m) => refreshMemberStatus(m, warningDays));
    const user = db.users.find((u) => u.id === auth.session.userId);
    const today = todayIso();

    if (auth.session.role === "manager") {
      const finance = computeFinanceSummary(db);
      const expiringMembers = members
        .filter((m) => m.status === "WARNING" || m.status === "EXPIRED")
        .sort((a, b) => a.daysRemaining - b.daysRemaining)
        .slice(0, 6);

      const activeAthletesCount = members.filter((m) => m.status !== "EXPIRED").length;
      const totalDebtAmount = db.payments
        .filter((p) => p.status === "PENDING" || p.status === "OVERDUE")
        .reduce((sum, p) => sum + p.finalAmount, 0);

      const summary: ManagerDashboardSummary = {
        stats: {
          activeAthletesCount,
          activeAthletesGrowth: members.filter((m) => m.daysRemaining >= 20).length,
          currentMonthRevenue: finance.monthRevenue,
          revenueGrowthPercent: finance.revenueGrowthPercent,
          expiringSubscriptionsCount: expiringMembers.length,
          activeCoachesCount: db.trainers.filter((t) => t.status === "active").length,
        },
        expiringMembers,
        recentPayments: [...db.payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6),
        revenueSeries: finance.monthlySeries.map(({ month, revenue, expenses }) => ({
          month,
          revenue,
          expenses,
        })),
        totalMembersCount: members.length,
        totalDebtAmount,
      };
      return jsonSuccess(summary);
    }

    if (auth.session.role === "trainer") {
      const trainer = db.trainers.find((t) => t.id === user?.trainerId || t.mobile === auth.session.phone) || db.trainers[0];
      const assigned = members.filter((m) => m.trainerId === trainer?.id);
      const activePlansCount = db.plans.filter((p) => p.trainerId === trainer?.id && p.active).length;
      const upcomingSessions = db.sessions
        .filter((s) => s.trainerId === trainer?.id && s.status === "SCHEDULED" && s.date >= today)
        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
      const payouts = db.payouts.filter((po) => po.trainerId === trainer?.id);
      const monthEarnings = payouts.filter((p) => p.status === "PAID").reduce((s, p) => s + p.totalAmount, 0);
      const pendingPayout = payouts.filter((p) => p.status === "PENDING").reduce((s, p) => s + p.totalAmount, 0);

      const summary: TrainerDashboardSummary = {
        trainer,
        assignedAthletesCount: assigned.length,
        activePlansCount,
        upcomingSessionsCount: upcomingSessions.length,
        monthEarnings,
        pendingPayout,
        upcomingSessions: upcomingSessions.slice(0, 5),
        recentAthletes: assigned.slice(0, 5),
      };
      return jsonSuccess(summary);
    }

    // athlete
    const member = members.find((m) => m.id === user?.memberId || m.phoneNumber === auth.session.phone) || members[0];
    const trainer = member?.trainerId ? db.trainers.find((t) => t.id === member.trainerId) : undefined;
    const activePlan = db.plans.find((p) => p.memberId === member?.id && p.active);
    const upcomingSessions = db.sessions
      .filter((s) => s.memberId === member?.id && s.status === "SCHEDULED" && s.date >= today)
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
      .slice(0, 5);
    const pendingPaymentsTotal = db.payments
      .filter((p) => p.memberId === member?.id && (p.status === "PENDING" || p.status === "OVERDUE"))
      .reduce((sum, p) => sum + p.finalAmount, 0);
    const progressList = db.progress
      .filter((r) => r.memberId === member?.id)
      .sort((a, b) => a.date.localeCompare(b.date));
    const latestWeightKg = progressList.at(-1)?.weightKg;
    const firstWeightKg = progressList[0]?.weightKg;
    const weightDeltaKg =
      latestWeightKg !== undefined && firstWeightKg !== undefined
        ? Number((latestWeightKg - firstWeightKg).toFixed(1))
        : undefined;

    const summary: AthleteDashboardSummary = {
      member,
      trainer,
      activePlan,
      upcomingSessions,
      pendingPaymentsTotal,
      latestWeightKg,
      weightDeltaKg,
    };
    return jsonSuccess(summary);
  } catch (err) {
    return handleRouteError(err);
  }
}
