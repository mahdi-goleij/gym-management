import { NextRequest } from "next/server";
import { attachSessionCookie, createDbSession, sanitizeDbUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { verifyPassword } from "@/lib/server/password";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { loginSchema } from "@/lib/validators";
import { ROLE_HOME_ROUTES } from "@/lib/constants";
import type { UserRole } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Reject legacy hardcoded OTP path explicitly
    if (body?.mode === "otp") {
      return jsonError(
        "مسیر قدیمی OTP غیرفعال شده است. لطفاً از /api/auth/otp/request و /api/auth/otp/verify استفاده کنید.",
        410
      );
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات ورود معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const ip = getClientIp(req);
    const limit = checkRateLimit(`login:${ip}:${parsed.data.phone}`, 8, 15 * 60_000);
    if (!limit.allowed) {
      return jsonError(
        `تعداد تلاش‌های ورود بیش از حد مجاز است. لطفاً ${limit.retryAfterSeconds} ثانیه دیگر تلاش کنید.`,
        429
      );
    }

    const user = await prisma.user.findUnique({
      where: { phone: parsed.data.phone },
      include: {
        trainer: { select: { id: true } },
        member: { select: { id: true } },
      },
    });

    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      return jsonError("شماره همراه یا رمز عبور اشتباه است.", 401);
    }

    const { token } = await createDbSession(
      {
        id: user.id,
        role: user.role,
        phone: user.phone,
        fullName: user.fullName,
        trainerId: user.trainer?.id,
        memberId: user.member?.id,
      },
      req
    );

    const role = user.role as UserRole;
    const res = jsonSuccess(
      { user: sanitizeDbUser(user), redirectTo: ROLE_HOME_ROUTES[role] },
      { message: `خوش آمدید، ${user.fullName}!` }
    );
    attachSessionCookie(res, token);
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
