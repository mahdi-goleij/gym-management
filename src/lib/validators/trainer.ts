import { z } from "zod";
import { iranMobileSchema, iranNationalIdSchema } from "./auth";

export const trainerFormSchema = z.object({
  fullName: z.string().trim().min(3, "نام و نام خانوادگی مربی باید حداقل ۳ کاراکتر باشد."),
  mobile: iranMobileSchema,
  nationalId: iranNationalIdSchema,
  specialty: z.string().trim().min(1, "انتخاب رشته تخصصی الزامی است."),
  contractType: z.enum(["درصدی", "حقوق ثابت", "جلسه‌ای"]),
  commissionPercent: z.coerce.number().min(0).max(100, "درصد پورسانت باید بین ۰ تا ۱۰۰ باشد.").default(30),
  baseSalary: z.coerce.number().min(0, "حقوق پایه نمی‌تواند منفی باشد.").default(0),
  experienceYears: z.coerce.number().min(0).max(50).default(1),
  bio: z.string().max(500).optional(),
  status: z.enum(["active", "inactive"]).default("active"),
});

export type TrainerFormValues = z.input<typeof trainerFormSchema>;
export type TrainerFormOutput = z.output<typeof trainerFormSchema>;
