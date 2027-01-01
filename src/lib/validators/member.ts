import { z } from "zod";
import { iranMobileSchema, optionalNationalIdSchema } from "./auth";

export const memberFormSchema = z.object({
  fullName: z.string().trim().min(3, "نام و نام خانوادگی باید حداقل ۳ کاراکتر باشد."),
  phoneNumber: iranMobileSchema,
  nationalId: optionalNationalIdSchema.optional(),
  sportName: z.string().trim().min(1, "انتخاب رشته ورزشی الزامی است."),
  packageId: z.string().trim().min(1, "انتخاب پکیج تمرینی الزامی است."),
  trainerId: z.string().optional(),
  paidAmount: z.coerce
    .number()
    .int("مبلغ پرداختی باید عدد صحیح باشد.")
    .min(0, "مبلغ پرداختی نمی‌تواند منفی باشد.")
    .optional(),
  paymentMethod: z.enum(["کارت‌خوان", "کارت‌به‌کارت", "درگاه آنلاین", "نقدی"]).default("کارت‌خوان"),
  notes: z.string().max(400, "توضیحات حداکثر ۴۰۰ کاراکتر می‌تواند باشد.").optional(),
});

export const renewMemberSchema = z.object({
  packageId: z.string().optional(),
  addedDays: z.coerce.number().int().min(1, "تعداد روز باید حداقل ۱ باشد.").max(730).optional(),
  amount: z.coerce.number().int().min(0, "مبلغ نمی‌تواند منفی باشد.").optional(),
  method: z.enum(["کارت‌خوان", "کارت‌به‌کارت", "درگاه آنلاین", "نقدی"]).default("کارت‌خوان"),
  markPaid: z.boolean().default(false),
  trackingCode: z.string().trim().max(64).optional(),
  description: z.string().max(300).optional(),
});

export type MemberFormValues = z.input<typeof memberFormSchema>;
export type MemberFormOutput = z.output<typeof memberFormSchema>;
export type RenewMemberInput = z.input<typeof renewMemberSchema>;
