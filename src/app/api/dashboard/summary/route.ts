import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonSuccess } from "@/lib/server/errors";
import { syncOverdueInvoices } from "@/lib/server/finance";
import { mapMember, mapPayment, mapPlan, mapSession, mapTrainer } from "@/lib/server/mappers";
import { computeFinanceSummaryFromDb, repository } from "@/lib/server/repository";
import { todayIso } from "@/lib/utils";
import type { AthleteDashboardSummary, ManagerDashboardSummary, TrainerDashboardSummary } from "@/types";

export async function GET() {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;

    await syncOverdueInvoices();
    const settings = await repository.getSettings();
    const warningDays = settings.autoReminderDays || 7;
    const today = todayIso();

    if (auth.session.role === "manager") {
      const [finance, rawMembers, recentPayments, activeCoachesCount] = await Promise.all([
        computeFinanceSummaryFromDb(),
        prisma.member.findMany({ include: { trainer: { select: { fullName: true } } } }),
        prisma.payment.findMany({
          orderBy: [{ createdAt: "desc" }, { invoiceNumber: "desc" }],
          take: 6,
        }),
        prisma.trainer.count({ where: { status: "active" } }),
      ]);

      const members = rawMembers.map((m) => mapMember(m, warningDays));
      const allExpiring = members
        .filter((m) => m.status === "WARNING" || m.status === "EXPIRED")
        .sort((a, b) => a.daysRemaining - b.daysRemaining);

      const summary: ManagerDashboardSummary = {
        stats: {
          activeAthletesCount: members.filter((m) => m.status !== "EXPIRED").length,
          activeAthletesGrowth: members.filter((m) => m.daysRemaining >= 20).length,
          currentMonthRevenue: finance.monthRevenue,
          revenueGrowthPercent: finance.revenueGrowthPercent,
          // Fixed: count ALL expiring members BEFORE slicing to 6!
          expiringSubscriptionsCount: allExpiring.length,
          activeCoachesCount,
        },
        expiringMembers: allExpiring.slice(0, 6),
        recentPayments: recentPayments.map(mapPayment),
        revenueSeries: finance.monthlySeries.map(({ month, revenue, expenses }) => ({
          month,
          revenue,
          expenses,
        })),
        totalMembersCount: members.length,
        totalDebtAmount: finance.pendingAmount,
      };
      return jsonSuccess(summary);
    }

    if (auth.session.role === "trainer") {
      // Fixed: NEVER fall back to db.trainers[0]!
      const trainerRow = auth.session.trainerId
        ? await prisma.trainer.findUnique({ where: { id: auth.session.trainerId } })
        : await prisma.trainer.findFirst({ where: { mobile: auth.session.phone } });

      if (!trainerRow) {
        const empty: TrainerDashboardSummary = {
          trainer: undefined,
          assignedAthletesCount: 0,
          activePlansCount: 0,
          upcomingSessionsCount: 0,
          monthEarnings: 0,
          pendingPayout: 0,
          upcomingSessions: [],
          recentAthletes: [],
        };
        return jsonSuccess(empty);
      }

      const [rawAssigned, activePlansCount, rawSessions, payouts] = await Promise.all([
        prisma.member.findMany({
          where: { trainerId: trainerRow.id },
          include: { trainer: { select: { fullName: true } } },
          orderBy: { createdAt: "desc" },
        }),
        prisma.workoutPlan.count({ where: { trainerId: trainerRow.id, active: true } }),
        prisma.trainingSession.findMany({
          where: { trainerId: trainerRow.id, status: "SCHEDULED", date: { gte: today } },
          orderBy: [{ date: "asc" }, { startTime: "asc" }],
        }),
        prisma.trainerPayout.findMany({ where: { trainerId: trainerRow.id } }),
      ]);

      const now = new Date();
      const isCurrentMonth = (iso?: string | null) => {
        if (!iso) return false;
        const d = new Date(iso);
        return !Number.isNaN(d.getTime()) && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
      };

      // Fixed: sum ONLY current month's paid payouts
      const monthEarnings = payouts
        .filter((p) => p.status === "PAID" && isCurrentMonth(p.paidAt || p.createdAt))
        .reduce((s, p) => s + p.totalAmount, 0);
      const pendingPayout = payouts
        .filter((p) => p.status === "PENDING")
        .reduce((s, p) => s + p.totalAmount, 0);

      const assigned = rawAssigned.map((m) => mapMember(m, warningDays));
      const summary: TrainerDashboardSummary = {
        trainer: mapTrainer(trainerRow, assigned.length),
        assignedAthletesCount: assigned.length,
        activePlansCount,
        upcomingSessionsCount: rawSessions.length,
        monthEarnings,
        pendingPayout,
        upcomingSessions: rawSessions.slice(0, 5).map(mapSession),
        recentAthletes: assigned.slice(0, 5),
      };
      return jsonSuccess(summary);
    }

    // athlete — Fixed: NEVER fall back to members[0]!
    const memberRow = auth.session.memberId
      ? await prisma.member.findUnique({
          where: { id: auth.session.memberId },
          include: { trainer: true },
        })
      : await prisma.member.findFirst({
          where: { phoneNumber: auth.session.phone },
          include: { trainer: true },
        });

    if (!memberRow) {
      const empty: AthleteDashboardSummary = {
        member: undefined,
        trainer: undefined,
        activePlan: undefined,
        upcomingSessions: [],
        pendingPaymentsTotal: 0,
      };
      return jsonSuccess(empty);
    }

    const [activePlanRow, rawSessions, openPayments, progressRows] = await Promise.all([
      prisma.workoutPlan.findFirst({ where: { memberId: memberRow.id, active: true }, orderBy: { updatedAt: "desc" } }),
      prisma.trainingSession.findMany({
        where: { memberId: memberRow.id, status: "SCHEDULED", date: { gte: today } },
        orderBy: [{ date: "asc" }, { startTime: "asc" }],
        take: 5,
      }),
      prisma.payment.findMany({
        where: {
          memberId: memberRow.id,
          status: { in: ["PENDING", "OVERDUE", "AWAITING_APPROVAL"] },
        },
        select: { finalAmount: true, paidAmount: true },
      }),
      prisma.bodyProgress.findMany({
        where: { memberId: memberRow.id },
        orderBy: { date: "asc" },
      }),
    ]);

    const pendingPaymentsTotal = openPayments.reduce(
      (sum, p) => sum + Math.max(0, p.finalAmount - p.paidAmount),
      0
    );
    const latestWeightKg = progressRows.at(-1)?.weightKg;
    const firstWeightKg = progressRows[0]?.weightKg;
    const weightDeltaKg =
      latestWeightKg !== undefined && firstWeightKg !== undefined
        ? Number((latestWeightKg - firstWeightKg).toFixed(1))
        : undefined;

    const summary: AthleteDashboardSummary = {
      member: mapMember(memberRow, warningDays),
      // Redact trainer PII/salary for athletes
      trainer: memberRow.trainer
        ? mapTrainer(memberRow.trainer, undefined, { redactSensitive: true })
        : undefined,
      activePlan: activePlanRow ? mapPlan(activePlanRow) : undefined,
      upcomingSessions: rawSessions.map(mapSession),
      pendingPaymentsTotal,
      latestWeightKg,
      weightDeltaKg,
    };
    return jsonSuccess(summary);
  } catch (err) {
    return handleRouteError(err);
  }
}
