export type SubscriptionStatus = "ACTIVE" | "WARNING" | "EXPIRED";

export interface Member {
  id: string;
  fullName: string;
  phoneNumber: string;
  nationalId?: string;
  sportName: string;
  packageId?: string;
  packageType: string;
  packageName: string;
  startDate: string; // ISO date
  endDate: string; // ISO date
  daysRemaining: number;
  totalDays: number;
  status: SubscriptionStatus;
  paidAmount: number;
  debtAmount: number;
  trainerId?: string;
  trainerName?: string;
  notes?: string;
  userId?: string;
  createdAt: string;
}
