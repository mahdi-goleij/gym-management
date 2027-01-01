import { z } from "zod";

const safeTomanSchema = (min = 0, message = "مبلغ معتبر نیست.") =>
  z.coerce
    .number()
    .refine((v) => Number.isFinite(v) && Number.isInteger(v), "مبلغ باید عدد صحیح (تومان) باشد.")
    .refine((v) => v >= min, message)
    .refine((v) => Number.isSafeInteger(v), "مبلغ بیش از حد مجاز است.");

export const paymentMethodSchema = z.enum(["کارت‌خوان", "کارت‌به‌کارت", "درگاه آنلاین", "نقدی"]);

export const paymentFormSchema = z
  .object({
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
    amount: safeTomanSchema(1000, "مبلغ باید حداقل ۱,۰۰۰ تومان باشد."),
    discount: safeTomanSchema(0, "تخفیف نمی‌تواند منفی باشد.").default(0),
    initialPaidAmount: safeTomanSchema(0, "مبلغ پرداختی نمی‌تواند منفی باشد.").optional(),
    method: paymentMethodSchema,
    status: z.enum(["PAID", "PENDING", "OVERDUE"]).default("PAID"),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "تاریخ سررسید نامعتبر است."),
    trackingCode: z.string().trim().max(64).optional(),
    idempotencyKey: z.string().trim().max(128).optional(),
    description: z.string().max(300).optional(),
  })
  .refine((data) => data.discount <= data.amount, {
    path: ["discount"],
    message: "تخفیف نمی‌تواند بیشتر از مبلغ اصلی باشد.",
  })
  .refine(
    (data) =>
      data.initialPaidAmount === undefined ||
      data.initialPaidAmount <= Math.max(0, data.amount - data.discount),
    {
      path: ["initialPaidAmount"],
      message: "مبلغ پرداخت‌شده نمی‌تواند بیشتر از مبلغ نهایی باشد.",
    }
  );

export const submitPaymentRequestSchema = z.object({
  trackingCode: z
    .string()
    .trim()
    .min(4, "کد پیگیری یا شماره مرجع حداقل ۴ کاراکتر است.")
    .max(64, "کد پیگیری بیش از حد طولانی است."),
  method: z.enum(["کارت‌به‌کارت", "کارت‌خوان", "نقدی"]).default("کارت‌به‌کارت"),
  paidDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "تاریخ پرداخت معتبر نیست."),
  note: z.string().trim().max(300).optional(),
});

export const approvePaymentSchema = z.object({
  method: paymentMethodSchema.optional(),
  trackingCode: z.string().trim().max(64).optional(),
  note: z.string().trim().max(300).optional(),
});

export const rejectPaymentSchema = z.object({
  reason: z.string().trim().min(3, "لطفاً دلیل رد درخواست را بنویسید.").max(300),
});

export const recordPaymentSchema = z.object({
  amount: safeTomanSchema(1000, "مبلغ دریافتی باید حداقل ۱,۰۰۰ تومان باشد."),
  method: paymentMethodSchema,
  trackingCode: z.string().trim().max(64).optional(),
  note: z.string().trim().max(300).optional(),
});

export const refundPaymentSchema = z.object({
  reason: z.string().trim().min(3, "دلیل استرداد وجه الزامی است.").max(300),
});

export const cancelPaymentSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

export const payoutFormSchema = z.object({
  trainerId: z.string().min(1, "انتخاب مربی الزامی است."),
  periodLabel: z.string().trim().min(3, "عنوان دوره الزامی است (مثلاً آذر ۱۴۰۵)."),
  sessionsCount: z.coerce.number().int().min(0).default(0),
  baseAmount: safeTomanSchema(0).default(0),
  commissionAmount: safeTomanSchema(0).default(0),
  bonus: safeTomanSchema(0).default(0),
  status: z.enum(["PAID", "PENDING"]).default("PENDING"),
  note: z.string().max(300).optional(),
});

export type PaymentFormValues = z.input<typeof paymentFormSchema>;
export type PaymentFormOutput = z.output<typeof paymentFormSchema>;
export type PayoutFormValues = z.input<typeof payoutFormSchema>;
export type PayoutFormOutput = z.output<typeof payoutFormSchema>;
export type SubmitPaymentRequestInput = z.input<typeof submitPaymentRequestSchema>;
export type RecordPaymentInput = z.input<typeof recordPaymentSchema>;
