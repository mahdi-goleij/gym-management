import { z } from "zod";
import { normalizeIranMobile, stripNonDigits, isValidIranNationalId } from "@/lib/utils/digits";

export const iranMobileSchema = z
  .string()
  .min(1, "شماره همراه الزامی است.")
  .transform((val) => normalizeIranMobile(val))
  .refine((val) => /^09\d{9}$/.test(val), {
    message: "شماره همراه باید ۱۱ رقم و با 09 شروع شود.",
  });

export const iranNationalIdSchema = z
  .string()
  .min(1, "کد ملی الزامی است.")
  .transform((val) => stripNonDigits(val))
  .refine((val) => isValidIranNationalId(val), {
    message: "کد ملی واردشده معتبر نیست (۱۰ رقم صحیح وارد کنید).",
  });

export const optionalNationalIdSchema = z
  .string()
  .optional()
  .transform((val) => (val ? stripNonDigits(val) : ""))
  .refine((val) => val === "" || isValidIranNationalId(val), {
    message: "کد ملی واردشده معتبر نیست.",
  });

export const loginSchema = z.object({
  phone: iranMobileSchema,
  password: z.string().min(4, "رمز عبور باید حداقل ۴ کاراکتر باشد."),
});

export const otpRequestSchema = z.object({
  phone: iranMobileSchema,
  purpose: z.enum(["login", "register"]).default("login"),
});

export const otpVerifySchema = z.object({
  phone: iranMobileSchema,
  purpose: z.enum(["login", "register"]).default("login"),
  code: z
    .string()
    .transform((v) => stripNonDigits(v))
    .refine((v) => /^\d{5}$/.test(v), "کد تایید ۵ رقمی را کامل وارد کنید."),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(3, "نام و نام خانوادگی باید حداقل ۳ کاراکتر باشد."),
    phone: iranMobileSchema,
    password: z.string().min(6, "رمز عبور باید حداقل ۶ کاراکتر باشد."),
    confirmPassword: z.string().min(6, "تکرار رمز عبور الزامی است."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "رمز عبور و تکرار آن مطابقت ندارند.",
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(4, "رمز عبور فعلی الزامی است."),
    newPassword: z.string().min(6, "رمز عبور جدید باید حداقل ۶ کاراکتر باشد."),
    confirmNewPassword: z.string().min(6, "تکرار رمز عبور جدید الزامی است."),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    path: ["confirmNewPassword"],
    message: "رمز عبور جدید و تکرار آن مطابقت ندارند.",
  });

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(3, "نام و نام خانوادگی باید حداقل ۳ کاراکتر باشد."),
  phone: iranMobileSchema,
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
