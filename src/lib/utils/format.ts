import { toPersianDigits } from "./digits";

export function formatNumberFa(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "۰";
  return value.toLocaleString("fa-IR");
}

export function formatCurrency(amount: number | null | undefined, unit = "تومان"): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return `۰ ${unit}`;
  return `${Math.round(amount).toLocaleString("fa-IR")} ${unit}`;
}

export function formatCompactCurrency(amount: number): string {
  if (amount >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toLocaleString("fa-IR", { maximumFractionDigits: 1 })} میلیارد`;
  }
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toLocaleString("fa-IR", { maximumFractionDigits: 1 })} میلیون`;
  }
  if (amount >= 1_000) {
    return `${(amount / 1_000).toLocaleString("fa-IR", { maximumFractionDigits: 0 })} هزار`;
  }
  return amount.toLocaleString("fa-IR");
}

export function formatPercent(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${toPersianDigits(value.toFixed(1))}٪`;
}

export function formatPhoneDisplay(phone?: string): string {
  if (!phone) return "-";
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 11) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return phone;
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
