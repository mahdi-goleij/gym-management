import { z } from "zod";

export const packageFormSchema = z.object({
  title: z.string().max(80).optional(),
  sportName: z.string().trim().min(1, "انتخاب رشته ورزشی الزامی است."),
  packageType: z.string().trim().min(1, "انتخاب نوع ارائه الزامی است."),
  durationValue: z.coerce.number().int().min(1, "مدت باید حداقل ۱ باشد.").max(365),
  durationUnit: z.enum(["روز", "ماه", "سال"]),
  priceAmount: z.coerce.number().min(1000, "مبلغ پکیج باید حداقل ۱,۰۰۰ تومان باشد."),
  features: z.array(z.string().trim().min(1)).default([]),
  active: z.boolean().default(true),
});

export const sportOrTypeSchema = z.object({
  name: z.string().trim().min(2, "عنوان باید حداقل ۲ کاراکتر باشد.").max(40, "حداکثر ۴۰ کاراکتر مجاز است."),
});

export type PackageFormValues = z.input<typeof packageFormSchema>;
export type PackageFormOutput = z.output<typeof packageFormSchema>;
