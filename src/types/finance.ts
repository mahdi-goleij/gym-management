export type PaymentStatus =
  | "PAID"
  | "PENDING"
  | "AWAITING_APPROVAL"
  | "OVERDUE"
  | "REFUNDED"
  | "CANCELLED";

export type PaymentMethod = "کارت‌خوان" | "کارت‌به‌کارت" | "درگاه آنلاین" | "نقدی";

export type PaymentCategory =
  | "شهریه اشتراک"
  | "تمدید اشتراک"
  | "مربی خصوصی"
  | "بوفه و فروشگاه"
  | "کمد اختصاصی"
  | "سایر";

export type PaymentTransactionType =
  | "CHARGE"
  | "PAYMENT"
  | "REFUND"
  | "ADJUSTMENT"
  | "REVERSAL";

export interface PaymentTransaction {
  id: string;
  paymentId: string;
  type: PaymentTransactionType;
  amount: number;
  method: PaymentMethod;
  trackingCode?: string;
  note?: string;
  actorUserId?: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  invoiceNumber: string;
  idempotencyKey?: string;
  memberId?: string;
  memberName: string;
  memberPhone?: string;
  packageId?: string;
  packageName?: string;
  renewalPackageId?: string;
  renewalDays?: number;
  renewalAppliedAt?: string;
  category: PaymentCategory;
  amount: number; // تومان
  discount: number; // تومان
  finalAmount: number; // amount - discount
  paidAmount: number; // sum of settled payments on this invoice
  remainingAmount: number; // max(0, finalAmount - paidAmount)
  method: PaymentMethod;
  status: PaymentStatus;
  submittedTrackingCode?: string;
  submittedMethod?: PaymentMethod;
  submittedPaidAt?: string;
  submittedNote?: string;
  submittedAt?: string;
  rejectionReason?: string;
  approvedAt?: string;
  paidAt?: string; // ISO date
  dueDate: string; // ISO date
  description?: string;
  createdAt: string;
  transactions?: PaymentTransaction[];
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
  awaitingApprovalCount: number;
  monthExpenses: number;
  netProfit: number;
  paidInvoicesCount: number;
  pendingPayoutsTotal: number;
  revenueGrowthPercent: number;
  monthlySeries: MonthlyFinancePoint[];
  categoryBreakdown: { name: string; value: number }[];
}
