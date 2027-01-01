import { z } from "zod";

export const exerciseSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "نام حرکت الزامی است."),
  sets: z.string().trim().min(1, "تعداد ست الزامی است."),
  reps: z.string().trim().min(1, "تکرار الزامی است."),
  rest: z.string().trim().min(1, "زمان استراحت الزامی است."),
  notes: z.string().max(150).optional(),
});

export const workoutPlanFormSchema = z.object({
  title: z.string().trim().min(3, "عنوان برنامه الزامی است."),
  goal: z.string().trim().min(2, "هدف تمرینی الزامی است."),
  memberId: z.string().min(1, "انتخاب ورزشکار الزامی است."),
  level: z.enum(["مبتدی", "متوسط", "حرفه‌ای"]),
  durationWeeks: z.coerce.number().int().min(1).max(52).default(4),
  exercises: z.array(exerciseSchema).min(1, "حداقل یک حرکت تمرینی اضافه کنید."),
  nutritionNotes: z.string().max(1000).optional(),
  active: z.boolean().default(true),
});

export const trainingSessionSchema = z.object({
  title: z.string().trim().min(2, "عنوان جلسه الزامی است."),
  trainerId: z.string().optional(),
  memberId: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "تاریخ جلسه نامعتبر است."),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "ساعت باید به فرمت HH:mm باشد."),
  durationMinutes: z.coerce.number().int().min(15).max(240).default(60),
  room: z.string().max(60).optional(),
  status: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED"]).default("SCHEDULED"),
  notes: z.string().max(300).optional(),
});

export const bodyProgressSchema = z.object({
  memberId: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "تاریخ اندازه‌گیری نامعتبر است."),
  weightKg: z.coerce.number().min(20, "وزن نامعتبر است.").max(300),
  bodyFatPercent: z.coerce.number().min(1).max(70).optional(),
  chestCm: z.coerce.number().min(30).max(200).optional(),
  waistCm: z.coerce.number().min(30).max(200).optional(),
  armCm: z.coerce.number().min(15).max(100).optional(),
  notes: z.string().max(250).optional(),
});

export type WorkoutPlanFormValues = z.input<typeof workoutPlanFormSchema>;
export type WorkoutPlanFormOutput = z.output<typeof workoutPlanFormSchema>;
export type TrainingSessionFormValues = z.input<typeof trainingSessionSchema>;
export type BodyProgressFormValues = z.input<typeof bodyProgressSchema>;
