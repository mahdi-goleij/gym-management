import crypto from "crypto";
import { NextRequest } from "next/server";
import { attachSessionCookie, createDbSession, sanitizeDbUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { hashOtpCode } from "@/lib/server/session-token";
import { otpVerifySchema } from "@/lib/validators";
import { ROLE_HOME_ROUTES } from "@/lib/constants";
import type { UserRole } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = otpVerifySchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات واردشده معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const { phone, code, purpose } = parsed.data;
    const ip = getClientIp(req);
    const limit = checkRateLimit(`otp-ver:${ip}:${phone}`, 10, 15 * 60_000);
    if (!limit.allowed) {
      return jsonError(
        `تلاش‌های تایید بیش از حد مجاز است. لطفاً ${limit.retryAfterSeconds} ثانیه دیگر تلاش کنید.`,
        429
      );
    }

    const challenge = await prisma.otpChallenge.findFirst({
      where: {
        phone,
        purpose,
        consumedAt: null,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!challenge || challenge.expiresAt <= new Date()) {
      return jsonError("کد تایید منقضی شده یا وجود ندارد. لطفاً مجدداً درخواست کنید.", 400, {
        code: "کد منقضی شده است.",
      });
    }

    if (challenge.attempts >= challenge.maxAttempts) {
      return jsonError("تعداد تلاش‌های اشتباه بیش از حد مجاز است. لطفاً کد جدید دریافت کنید.", 429, {
        code: "کد قفل شده است.",
      });
    }

    const expectedHash = Buffer.from(challenge.codeHash, "hex");
    const providedHash = Buffer.from(hashOtpCode(phone, purpose, code), "hex");
    const matches =
      expectedHash.length === providedHash.length &&
      crypto.timingSafeEqual(expectedHash, providedHash);

    if (!matches) {
      const updated = await prisma.otpChallenge.update({
        where: { id: challenge.id },
        data: { attempts: { increment: 1 } },
      });
      const left = Math.max(0, updated.maxAttempts - updated.attempts);
      return jsonError(
        left > 0
          ? `کد تایید اشتباه است. (${left} تلاش باقی‌مانده)`
          : "کد تایید به‌دلیل تلاش‌های ناموفق قفل شد. لطفاً کد جدید درخواست کنید.",
        400,
        { code: "کد تایید اشتباه است." }
      );
    }

    // Consume atomically to guarantee single-use
    const consumed = await prisma.otpChallenge.updateMany({
      where: { id: challenge.id, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    if (consumed.count !== 1) {
      return jsonError("این کد قبلاً استفاده شده است.", 409);
    }

    const user = await prisma.user.findUnique({
      where: { phone },
      include: {
        trainer: { select: { id: true } },
        member: { select: { id: true } },
      },
    });
    if (!user) {
      return jsonError("حساب کاربری با این شماره همراه یافت نشد.", 404);
    }

    if (!user.phoneVerifiedAt) {
      await prisma.user.update({
        where: { id: user.id },
        data: { phoneVerifiedAt: new Date() },
      });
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
