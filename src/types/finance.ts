export type PaymentStatus = "PAID" | "PENDING" | "OVERDUE" | "REFUNDED";
export type PaymentMethod = "کارت‌خوان" | "کارت‌به‌کارت" | "درگاه آنلاین" | "نقدی";
export type PaymentCategory = "شهریه اشتراک" | "تمدید اشتراک" | "مربی خصوصی" | "بوفه و فروشگاه" | "کمد اختصاصی" | "سایر";

export interface Payment {
  id: string;
  invoiceNumber: string;
  memberId?: string;
  memberName: string;
  memberPhone?: string;
  packageId?: string;
  packageName?: string;
  category: PaymentCategory;
  amount: number; // تومان
  discount: number; // تومان
  finalAmount: number; // amount - discount
  method: PaymentMethod;
  status: PaymentStatus;
  paidAt?: string; // ISO date
  dueDate: string; // ISO date
  description?: string;
  createdAt: string;
}

export type PayoutStatus = "PAID" | "PENDING";

export interface TrainerPayout {
  id: string;
  trainerId: string;
  trainerName: string;
  periodLabel: string; // e.g. "آذر ۱۴۰۵"
  sessionsCount: number;
  baseAmount: number;
  commissionAmount: number;
  bonus: number;
  totalAmount: number;
  status: PayoutStatus;
  paidAt?: string;
  note?: string;
  createdAt: string;
}

export interface MonthlyFinancePoint {
  month: string;
  revenue: number;
  expenses: number;
  net: number;
}

export interface FinanceSummary {
  monthRevenue: number;
  totalRevenue: number;
  pendingAmount: number;
  overdueCount: number;
  monthExpenses: number;
  netProfit: number;
  paidInvoicesCount: number;
  pendingPayoutsTotal: number;
  revenueGrowthPercent: number;
  monthlySeries: MonthlyFinancePoint[];
  categoryBreakdown: { name: string; value: number }[];
}
