import type {
  BodyProgress,
  ClubSettings,
  ContractType,
  DurationUnit,
  Exercise,
  Member,
  Payment,
  PaymentCategory,
  PaymentMethod,
  PaymentStatus,
  PaymentTransaction,
  PaymentTransactionType,
  PayoutStatus,
  SessionStatus,
  Trainer,
  TrainerPayout,
  TrainerStatus,
  TrainingSession,
  WorkoutPackage,
  WorkoutPlan,
} from "@/types";
import type {
  BodyProgress as DbBodyProgress,
  ClubSettings as DbClubSettings,
  Member as DbMember,
  Payment as DbPayment,
  PaymentTransaction as DbPaymentTransaction,
  Trainer as DbTrainer,
  TrainerPayout as DbTrainerPayout,
  TrainingSession as DbTrainingSession,
  WorkoutPackage as DbWorkoutPackage,
  WorkoutPlan as DbWorkoutPlan,
} from "@prisma/client";
import { computeSubscriptionStatus, diffDaysFromToday } from "@/lib/utils";

function safeParseJsonArray<T>(raw: string | null | undefined): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function mapPackage(row: DbWorkoutPackage): WorkoutPackage {
  return {
    id: row.id,
    title: row.title ?? undefined,
    sportName: row.sportName,
    packageType: row.packageType,
    durationValue: row.durationValue,
    durationUnit: row.durationUnit as DurationUnit,
    duration: row.duration,
    durationDays: row.durationDays,
    priceAmount: row.priceAmount,
    features: safeParseJsonArray<string>(row.featuresJson),
    active: row.active,
    createdAt: row.createdAt,
  };
}

export function mapTrainer(
  row: DbTrainer,
  activeAthletesCount?: number,
  options?: { redactSensitive?: boolean }
): Trainer {
  const redact = options?.redactSensitive === true;
  return {
    id: row.id,
    fullName: row.fullName,
    mobile: redact ? "" : row.mobile,
    nationalId: redact ? "" : row.nationalId,
    specialty: row.specialty,
    contractType: (redact ? "درصدی" : row.contractType) as ContractType,
    commissionPercent: redact ? 0 : row.commissionPercent,
    baseSalary: redact ? 0 : row.baseSalary,
    bio: row.bio ?? undefined,
    experienceYears: row.experienceYears ?? undefined,
    status: row.status as TrainerStatus,
    joinDate: row.joinDate,
    userId: redact ? undefined : (row.userId ?? undefined),
    activeAthletesCount,
  };
}

export function mapMember(
  row: DbMember & { trainer?: { fullName: string } | null },
  warningDays = 7
): Member {
  const days = Math.max(0, diffDaysFromToday(row.endDate));
  return {
    id: row.id,
    fullName: row.fullName,
    phoneNumber: row.phoneNumber,
    nationalId: row.nationalId ?? undefined,
    sportName: row.sportName,
    packageId: row.packageId ?? undefined,
    packageType: row.packageType,
    packageName: row.packageName,
    startDate: row.startDate,
    endDate: row.endDate,
    daysRemaining: days,
    totalDays: row.totalDays,
    status: computeSubscriptionStatus(days, warningDays),
    paidAmount: row.paidAmount,
    debtAmount: row.debtAmount,
    trainerId: row.trainerId ?? undefined,
    trainerName: row.trainer?.fullName ?? undefined,
    notes: row.notes ?? undefined,
    userId: row.userId ?? undefined,
    createdAt: row.createdAt,
  };
}

export function mapPaymentTransaction(row: DbPaymentTransaction): PaymentTransaction {
  return {
    id: row.id,
    paymentId: row.paymentId,
    type: row.type as PaymentTransactionType,
    amount: row.amount,
    method: row.method as PaymentMethod,
    trackingCode: row.trackingCode ?? undefined,
    note: row.note ?? undefined,
    actorUserId: row.actorUserId ?? undefined,
    createdAt: row.createdAt.toISOString(),
  };
}

export function mapPayment(
  row: DbPayment & { transactions?: DbPaymentTransaction[] }
): Payment {
  const isSettledOrClosed = row.status === "CANCELLED" || row.status === "REFUNDED";
  const remainingAmount = isSettledOrClosed ? 0 : Math.max(0, row.finalAmount - row.paidAmount);

  return {
    id: row.id,
    invoiceNumber: row.invoiceNumber,
    idempotencyKey: row.idempotencyKey ?? undefined,
    memberId: row.memberId ?? undefined,
    memberName: row.memberName,
    memberPhone: row.memberPhone ?? undefined,
    packageId: row.packageId ?? undefined,
    packageName: row.packageName ?? undefined,
    renewalPackageId: row.renewalPackageId ?? undefined,
    renewalDays: row.renewalDays ?? undefined,
    renewalAppliedAt: row.renewalAppliedAt?.toISOString() ?? undefined,
    category: row.category as PaymentCategory,
    amount: row.amount,
    discount: row.discount,
    finalAmount: row.finalAmount,
    paidAmount: row.paidAmount,
    remainingAmount,
    method: row.method as PaymentMethod,
    status: row.status as PaymentStatus,
    submittedTrackingCode: row.submittedTrackingCode ?? undefined,
    submittedMethod: (row.submittedMethod as PaymentMethod | null) ?? undefined,
    submittedPaidAt: row.submittedPaidAt ?? undefined,
    submittedNote: row.submittedNote ?? undefined,
    submittedAt: row.submittedAt?.toISOString() ?? undefined,
    rejectionReason: row.rejectionReason ?? undefined,
    approvedAt: row.approvedAt?.toISOString() ?? undefined,
    paidAt: row.paidAt ?? undefined,
    dueDate: row.dueDate,
    description: row.description ?? undefined,
    createdAt: row.createdAt,
    transactions: row.transactions ? row.transactions.map(mapPaymentTransaction) : undefined,
  };
}

export function mapPayout(row: DbTrainerPayout): TrainerPayout {
  return {
    id: row.id,
    trainerId: row.trainerId,
    trainerName: row.trainerName,
    periodLabel: row.periodLabel,
    sessionsCount: row.sessionsCount,
    baseAmount: row.baseAmount,
    commissionAmount: row.commissionAmount,
    bonus: row.bonus,
    totalAmount: row.totalAmount,
    status: row.status as PayoutStatus,
    paidAt: row.paidAt ?? undefined,
    note: row.note ?? undefined,
    createdAt: row.createdAt,
  };
}

export function mapPlan(row: DbWorkoutPlan): WorkoutPlan {
  return {
    id: row.id,
    title: row.title,
    goal: row.goal,
    trainerId: row.trainerId,
    trainerName: row.trainerName,
    memberId: row.memberId,
    memberName: row.memberName,
    level: row.level as WorkoutPlan["level"],
    durationWeeks: row.durationWeeks,
    exercises: safeParseJsonArray<Exercise>(row.exercisesJson),
    nutritionNotes: row.nutritionNotes ?? undefined,
    active: row.active,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function mapSession(row: DbTrainingSession): TrainingSession {
  return {
    id: row.id,
    title: row.title,
    trainerId: row.trainerId,
    trainerName: row.trainerName,
    memberId: row.memberId ?? undefined,
    memberName: row.memberName ?? undefined,
    date: row.date,
    startTime: row.startTime,
    durationMinutes: row.durationMinutes,
    room: row.room ?? undefined,
    status: row.status as SessionStatus,
    notes: row.notes ?? undefined,
    createdAt: row.createdAt,
  };
}

export function mapProgress(row: DbBodyProgress): BodyProgress {
  return {
    id: row.id,
    memberId: row.memberId,
    date: row.date,
    weightKg: row.weightKg,
    bodyFatPercent: row.bodyFatPercent ?? undefined,
    chestCm: row.chestCm ?? undefined,
    waistCm: row.waistCm ?? undefined,
    armCm: row.armCm ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: row.createdAt,
  };
}

export function mapSettings(row: DbClubSettings): ClubSettings {
  return {
    name: row.name,
    branchName: row.branchName,
    phone: row.phone,
    address: row.address,
    instagram: row.instagram ?? undefined,
    workingHours: row.workingHours,
    currencyLabel: row.currencyLabel,
    autoReminderDays: row.autoReminderDays,
    features: {
      buffet: row.buffet,
      lockers: row.lockers,
      smsReminders: row.smsReminders,
      privateCoach: row.privateCoach,
      onlinePayment: row.onlinePayment,
    },
    updatedAt: row.updatedAt,
  };
}
