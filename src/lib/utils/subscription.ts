import type { DurationUnit, SubscriptionStatus } from "@/types";
import { toPersianDigits } from "./digits";

export function durationToDays(value: number, unit: DurationUnit): number {
  const safeValue = Math.max(1, Math.round(value));
  if (unit === "ماه") return safeValue * 30;
  if (unit === "سال") return safeValue * 365;
  return safeValue;
}

export function formatDurationLabel(value: number, unit: DurationUnit): string {
  return `${toPersianDigits(value)} ${unit === "روز" ? "روزه" : unit === "ماه" ? "ماهه" : "ساله"}`;
}

export function computeSubscriptionStatus(daysRemaining: number, warningThreshold = 7): SubscriptionStatus {
  if (daysRemaining <= 0) return "EXPIRED";
  if (daysRemaining <= warningThreshold) return "WARNING";
  return "ACTIVE";
}

export function buildPackageDisplayName(sportName: string, packageType: string, duration: string): string {
  return `${sportName} (${packageType}) — ${duration}`;
}
