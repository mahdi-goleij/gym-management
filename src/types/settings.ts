export interface ClubFeatures {
  buffet: boolean;
  lockers: boolean;
  smsReminders: boolean;
  privateCoach: boolean;
  onlinePayment: boolean;
}

export interface ClubSettings {
  name: string;
  branchName: string;
  phone: string;
  address: string;
  instagram?: string;
  workingHours: string;
  currencyLabel: string;
  autoReminderDays: number;
  features: ClubFeatures;
  updatedAt: string;
}

export interface DashboardStats {
  activeAthletesCount: number;
  activeAthletesGrowth: number;
  currentMonthRevenue: number;
  revenueGrowthPercent: number;
  expiringSubscriptionsCount: number;
  activeCoachesCount: number;
}
