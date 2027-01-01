import { z } from "zod";

export const packageFormSchema = z.object({
  title: z.string().max(80).optional(),
  sportName: z.string().trim().min(1, "انتخاب رشته ورزشی الزامی است."),
  packageType: z.string().trim().min(1, "انتخاب نوع ارائه الزامی است."),
  durationValue: z.coerce.number().int().min(1, "مدت باید حداقل ۱ باشد.").max(365),
  durationUnit: z.enum(["روز", "ماه", "سال"]),
  priceAmount: z.coerce.number().int("مبلغ پکیج باید عدد صحیح باشد.").min(1000, "مبلغ پکیج باید حداقل ۱,۰۰۰ تومان باشد."),
  features: z.array(z.string().trim().min(1)).default([]),
  active: z.boolean().default(true),
});

export const sportOrTypeSchema = z.object({
  name: z.string().trim().min(2, "عنوان باید حداقل ۲ کاراکتر باشد.").max(40, "حداکثر ۴۰ کاراکتر مجاز است."),
});

export const sportOrTypeItemSchema = z.object({
  id: z.string().trim().min(1).max(64),
  name: z.string().trim().min(2, "عنوان باید حداقل ۲ کاراکتر باشد.").max(40, "حداکثر ۴۰ کاراکتر مجاز است."),
  active: z.boolean(),
});

export const sportsAndTypesPayloadSchema = z
  .object({
    sports: z.array(sportOrTypeItemSchema).min(1, "حداقل یک رشته ورزشی باید وجود داشته باشد.").optional(),
    packageTypes: z.array(sportOrTypeItemSchema).min(1, "حداقل یک نوع ارائه باید وجود داشته باشد.").optional(),
  })
  .refine((data) => Boolean(data.sports || data.packageTypes), {
    message: "حداقل یکی از لیست‌های رشته‌ها یا نوع ارائه باید ارسال شود.",
  });

export type PackageFormValues = z.input<typeof packageFormSchema>;
export type PackageFormOutput = z.output<typeof packageFormSchema>;
