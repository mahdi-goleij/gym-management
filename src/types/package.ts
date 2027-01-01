export type DurationUnit = "روز" | "ماه" | "سال";

export interface WorkoutPackage {
  id: string;
  title?: string;
  sportName: string;
  packageType: string;
  durationValue: number;
  durationUnit: DurationUnit;
  duration: string; // e.g. "۳ ماهه"
  durationDays: number;
  priceAmount: number; // numeric price in Tomans
  features: string[];
  active: boolean;
  createdAt: string;
}

export interface SportOrTypeItem {
  id: string;
  name: string;
  active: boolean;
}
