import { z } from "zod";

export const paymentFormSchema = z.object({
  memberId: z.string().optional(),
  memberName: z.string().trim().min(2, "نام پرداخت‌کننده الزامی است."),
  memberPhone: z.string().optional(),
  category: z.enum([
    "شهریه اشتراک",
    "تمدید اشتراک",
    "مربی خصوصی",
    "بوفه و فروشگاه",
    "کمد اختصاصی",
    "سایر",
  ]),
  amount: z.coerce.number().min(1000, "مبلغ باید حداقل ۱,۰۰۰ تومان باشد."),
  discount: z.coerce.number().min(0, "تخفیف نمی‌تواند منفی باشد.").default(0),
  method: z.enum(["کارت‌خوان", "کارت‌به‌کارت", "درگاه آنلاین", "نقدی"]),
  status: z.enum(["PAID", "PENDING", "OVERDUE", "REFUNDED"]).default("PAID"),
  dueDate: z.string().min(1, "تاریخ سررسید الزامی است."),
  description: z.string().max(300).optional(),
}).refine((data) => data.discount <= data.amount, {
  path: ["discount"],
  message: "تخفیف نمی‌تواند بیشتر از مبلغ اصلی باشد.",
});

export const payoutFormSchema = z.object({
  trainerId: z.string().min(1, "انتخاب مربی الزامی است."),
  periodLabel: z.string().trim().min(3, "عنوان دوره الزامی است (مثلاً آذر ۱۴۰۵)."),
  sessionsCount: z.coerce.number().int().min(0).default(0),
  baseAmount: z.coerce.number().min(0).default(0),
  commissionAmount: z.coerce.number().min(0).default(0),
  bonus: z.coerce.number().min(0).default(0),
  status: z.enum(["PAID", "PENDING"]).default("PENDING"),
  note: z.string().max(300).optional(),
});

export type PaymentFormValues = z.input<typeof paymentFormSchema>;
export type PaymentFormOutput = z.output<typeof paymentFormSchema>;
export type PayoutFormValues = z.input<typeof payoutFormSchema>;
export type PayoutFormOutput = z.output<typeof payoutFormSchema>;
