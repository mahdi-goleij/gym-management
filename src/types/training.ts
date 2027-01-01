export interface Exercise {
  id: string;
  name: string;
  sets: string;
  reps: string;
  rest: string;
  notes?: string;
}

export interface WorkoutPlan {
  id: string;
  title: string;
  goal: string; // e.g. "چربی‌سوزی", "افزایش حجم", "استقامت"
  trainerId: string;
  trainerName: string;
  memberId: string;
  memberName: string;
  level: "مبتدی" | "متوسط" | "حرفه‌ای";
  durationWeeks: number;
  exercises: Exercise[];
  nutritionNotes?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SessionStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED";

export interface TrainingSession {
  id: string;
  title: string;
  trainerId: string;
  trainerName: string;
  memberId?: string;
  memberName?: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  durationMinutes: number;
  room?: string;
  status: SessionStatus;
  notes?: string;
  createdAt: string;
}

export interface BodyProgress {
  id: string;
  memberId: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  bodyFatPercent?: number;
  chestCm?: number;
  waistCm?: number;
  armCm?: number;
  notes?: string;
  createdAt: string;
}
