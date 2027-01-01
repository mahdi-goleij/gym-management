/**
 * تاریخ امروز به فرمت YYYY-MM-DD
 */
export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * تبدیل تاریخ ISO به تاریخ شمسی خوانا
 */
export function formatJalaliDate(isoDate?: string | null): string {
  if (!isoDate) return "-";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * تبدیل تاریخ ISO به ماه و سال شمسی (مثلاً آذر ۱۴۰۵)
 */
export function formatJalaliMonthYear(isoDate?: string | null): string {
  if (!isoDate) return "-";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "long",
  }).format(date);
}

/**
 * افزودن تعدادی روز به تاریخ ISO
 */
export function addDaysIso(baseIso: string, days: number): string {
  const date = new Date(baseIso);
  if (Number.isNaN(date.getTime())) {
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + days);
    return fallback.toISOString().slice(0, 10);
  }
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * اختلاف روز بین دو تاریخ (end - start)
 */
export function diffDaysFromToday(endIso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(endIso);
  end.setHours(0, 0, 0, 0);
  if (Number.isNaN(end.getTime())) return 0;
  return Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * نام فارسی ماه شمسی برای چند ماه قبل
 */
export function getRelativeJalaliMonthLabel(monthsAgo: number): string {
  const date = new Date();
  date.setDate(15);
  date.setMonth(date.getMonth() - monthsAgo);
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    month: "short",
  }).format(date);
}
