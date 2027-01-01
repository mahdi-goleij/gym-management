import { z } from "zod";

export const clubSettingsSchema = z.object({
  name: z.string().trim().min(2, "نام باشگاه الزامی است."),
  branchName: z.string().trim().min(2, "نام شعبه الزامی است."),
  phone: z.string().trim().min(8, "شماره تماس معتبر وارد کنید."),
  address: z.string().trim().min(5, "آدرس باشگاه الزامی است."),
  instagram: z.string().max(60).optional(),
  workingHours: z.string().trim().min(3, "ساعت کاری الزامی است."),
  currencyLabel: z.string().trim().min(1).default("تومان"),
  autoReminderDays: z.coerce.number().int().min(1).max(30).default(7),
  features: z.object({
    buffet: z.boolean(),
    lockers: z.boolean(),
    smsReminders: z.boolean(),
    privateCoach: z.boolean(),
    onlinePayment: z.boolean(),
  }),
});

export type ClubSettingsFormValues = z.input<typeof clubSettingsSchema>;
export type ClubSettingsFormOutput = z.output<typeof clubSettingsSchema>;
