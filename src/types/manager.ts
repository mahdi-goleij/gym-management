// ==========================================
// وضعیت اشتراک اعضا
// ==========================================
export type SubscriptionStatus = "ACTIVE" | "WARNING" | "EXPIRED" | "active" | "expired";

// ==========================================
// ۱. تایپ و اینترفیس اعضا (ورزشکاران)
// ==========================================
export interface Member {
  id: string;
  fullName: string;
  mobile?: string;
  phoneNumber?: string;
  sportName?: string;
  packageType?: string;
  packageName?: string;
  startDate?: string;
  endDate?: string;
  daysRemaining: number;
  status: SubscriptionStatus;
  paidAmountFormatted?: string;
  trainerId?: string;   // آیدی استاد/مربی منتخب
  trainerName?: string; // نام استاد/مربی منتخب
  createdAt?: number; // تاریخ ثبت‌نام به صورت Timestamp
  totalDays?: number; // کل روزهای پکیج
}

// ==========================================
// ۲. تایپ و اینترفیس پکیج‌های ورزشی
// ==========================================
export interface WorkoutPackage {
  id: string;
  sportName: string;
  packageType: string;
  duration: string;
  price: string;
  features: string[];
}

// ==========================================
// ۳. تایپ و اینترفیس مربیان باشگاه
// ==========================================
export interface Trainer {
  id: string;
  fullName: string;
  mobile: string;
  nationalId?: string;
  specialty: string;
  contractType: string;
  status: "active" | "inactive";
  joinDate: string;
}

// ==========================================
// ۴. تایپ آیتم‌های رشته‌ها و انواع ارائه
// ==========================================
export interface SportOrTypeItem {
  name: string;
  active: boolean;
}