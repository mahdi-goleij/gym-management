export type ContractType = "درصدی" | "حقوق ثابت" | "جلسه‌ای";
export type TrainerStatus = "active" | "inactive";

export interface Trainer {
  id: string;
  fullName: string;
  mobile: string;
  nationalId: string;
  specialty: string;
  contractType: ContractType;
  commissionPercent: number; // 0-100 for percentage contract
  baseSalary: number; // تومان
  bio?: string;
  experienceYears?: number;
  status: TrainerStatus;
  joinDate: string; // ISO date
  userId?: string;
  activeAthletesCount?: number;
}
