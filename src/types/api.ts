import type { DashboardStats } from "./settings";
import type { Member } from "./member";
import type { Payment } from "./finance";
import type { TrainingSession, WorkoutPlan } from "./training";
import type { Trainer } from "./trainer";

export interface ApiSuccess<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiError {
  success: false;
  error: string;
  fieldErrors?: Record<string, string>;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export interface ManagerDashboardSummary {
  stats: DashboardStats;
  expiringMembers: Member[];
  recentPayments: Payment[];
  revenueSeries: { month: string; revenue: number; expenses: number }[];
  totalMembersCount: number;
  totalDebtAmount: number;
}

export interface TrainerDashboardSummary {
  trainer?: Trainer;
  assignedAthletesCount: number;
  activePlansCount: number;
  upcomingSessionsCount: number;
  monthEarnings: number;
  pendingPayout: number;
  upcomingSessions: TrainingSession[];
  recentAthletes: Member[];
}

export interface AthleteDashboardSummary {
  member?: Member;
  trainer?: Trainer;
  activePlan?: WorkoutPlan;
  upcomingSessions: TrainingSession[];
  pendingPaymentsTotal: number;
  latestWeightKg?: number;
  weightDeltaKg?: number;
}
