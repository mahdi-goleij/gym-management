import type {
  ContractType,
  DurationUnit,
  PaymentCategory,
  PaymentMethod,
  PaymentStatus,
  PaymentTransactionType,
  SessionStatus,
  SubscriptionStatus,
} from "@/types";

export const CONTRACT_TYPES: ContractType[] = ["درصدی", "حقوق ثابت", "جلسه‌ای"];

export const DURATION_UNITS: DurationUnit[] = ["روز", "ماه", "سال"];

export const PAYMENT_METHODS: PaymentMethod[] = [
  "کارت‌خوان",
  "کارت‌به‌کارت",
  "درگاه آنلاین",
  "نقدی",
];

export const PAYMENT_CATEGORIES: PaymentCategory[] = [
  "شهریه اشتراک",
  "تمدید اشتراک",
  "مربی خصوصی",
  "بوفه و فروشگاه",
  "کمد اختصاصی",
  "سایر",
];

export const SUBSCRIPTION_STATUS_META: Record<
  SubscriptionStatus,
  { label: string; variant: "success" | "warning" | "danger" }
> = {
  ACTIVE: { label: "فعال", variant: "success" },
  WARNING: { label: "رو به اتمام", variant: "warning" },
  EXPIRED: { label: "منقضی شده", variant: "danger" },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; variant: "success" | "warning" | "danger" | "neutral" | "info" }
> = {
  PAID: { label: "پرداخت‌شده", variant: "success" },
  PENDING: { label: "در انتظار پرداخت", variant: "warning" },
  AWAITING_APPROVAL: { label: "در انتظار تایید مدیر", variant: "info" },
  OVERDUE: { label: "معوق / سررسید گذشته", variant: "danger" },
  REFUNDED: { label: "استردادشده", variant: "neutral" },
  CANCELLED: { label: "لغوشده", variant: "neutral" },
};

export const PAYMENT_TX_TYPE_META: Record<
  PaymentTransactionType,
  { label: string; variant: "success" | "warning" | "danger" | "neutral" | "info" }
> = {
  CHARGE: { label: "صدور بدهی", variant: "info" },
  PAYMENT: { label: "دریافت وجه", variant: "success" },
  REFUND: { label: "استرداد وجه", variant: "danger" },
  ADJUSTMENT: { label: "اصلاح حساب", variant: "warning" },
  REVERSAL: { label: "برگشت تراکنش", variant: "neutral" },
};

export const SESSION_STATUS_META: Record<
  SessionStatus,
  { label: string; variant: "info" | "success" | "danger" }
> = {
  SCHEDULED: { label: "زمان‌بندی‌شده", variant: "info" },
  COMPLETED: { label: "برگزارشده", variant: "success" },
  CANCELLED: { label: "لغوشده", variant: "danger" },
};

export const PLAN_LEVELS = ["مبتدی", "متوسط", "حرفه‌ای"] as const;

export const DEMO_ACCOUNTS = [
  { role: "manager" as const, label: "مدیر باشگاه", phone: "09120000001", password: "123456" },
  { role: "trainer" as const, label: "مربی تخصصی", phone: "09120000002", password: "123456" },
  { role: "athlete" as const, label: "ورزشکار / عضو", phone: "09120000003", password: "123456" },
];
