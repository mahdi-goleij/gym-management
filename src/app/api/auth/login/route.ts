import { NextRequest } from "next/server";
import { attachSessionCookie, sanitizeUser } from "@/lib/server/auth";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { verifyPassword } from "@/lib/server/password";
import { repository } from "@/lib/server/repository";
import { loginSchema, otpVerifySchema } from "@/lib/validators";
import { ROLE_HOME_ROUTES } from "@/lib/constants";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // پشتیبانی از حالت ورود با OTP شبیه‌سازی‌شده (برای دمو)
    if (body?.mode === "otp") {
      const parsed = otpVerifySchema.safeParse(body);
      if (!parsed.success) {
        return jsonError("اطلاعات واردشده معتبر نیست.", 400, zodFieldErrors(parsed.error));
      }
      if (parsed.data.code !== "12345") {
        return jsonError("کد تایید اشتباه است. (در نسخه دمو از کد 12345 استفاده کنید)", 400, {
          code: "کد تایید اشتباه است.",
        });
      }
      const user = await repository.findUserByPhone(parsed.data.phone);
      if (!user) {
        return jsonError("حساب کاربری با این شماره همراه یافت نشد.", 404);
      }
      const res = jsonSuccess(
        { user: sanitizeUser(user), redirectTo: ROLE_HOME_ROUTES[user.role] },
        { message: "ورود با موفقیت انجام شد." }
      );
      attachSessionCookie(res, user);
      return res;
    }

    // ورود استاندارد با شماره همراه + رمز عبور
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات ورود معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const user = await repository.findUserByPhone(parsed.data.phone);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return jsonError("شماره همراه یا رمز عبور اشتباه است.", 401);
    }

    const res = jsonSuccess(
      { user: sanitizeUser(user), redirectTo: ROLE_HOME_ROUTES[user.role] },
      { message: `خوش آمدید، ${user.fullName}!` }
    );
    attachSessionCookie(res, user);
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
