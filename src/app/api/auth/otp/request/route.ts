import { NextRequest } from "next/server";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { getSmsProvider } from "@/lib/server/sms";
import { generateOtpCode, hashOtpCode } from "@/lib/server/session-token";
import { makeId } from "@/lib/server/finance";
import { otpRequestSchema } from "@/lib/validators";

const OTP_TTL_MS = 120_000; // 2 minutes
const OTP_COOLDOWN_MS = 60_000; // 1 minute

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = otpRequestSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("شماره همراه معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const { phone, purpose } = parsed.data;
    const ip = getClientIp(req);

    const ipLimit = checkRateLimit(`otp-req-ip:${ip}`, 10, 10 * 60_000);
    if (!ipLimit.allowed) {
      return jsonError(
        `درخواست‌های بیش از حد مجاز. لطفاً ${ipLimit.retryAfterSeconds} ثانیه دیگر تلاش کنید.`,
        429
      );
    }

    const phoneLimit = checkRateLimit(`otp-req-phone:${phone}`, 5, 15 * 60_000);
    if (!phoneLimit.allowed) {
      return jsonError(
        `برای این شماره درخواست‌های زیادی ثبت شده است. لطفاً ${phoneLimit.retryAfterSeconds} ثانیه دیگر تلاش کنید.`,
        429
      );
    }

    // Enforce per-phone cooldown from DB
    const recent = await prisma.otpChallenge.findFirst({
      where: {
        phone,
        purpose,
        createdAt: { gte: new Date(Date.now() - OTP_COOLDOWN_MS) },
      },
      orderBy: { createdAt: "desc" },
    });
    if (recent) {
      const waitSec = Math.max(1, Math.ceil((recent.createdAt.getTime() + OTP_COOLDOWN_MS - Date.now()) / 1000));
      return jsonError(`لطفاً ${waitSec} ثانیه دیگر برای ارسال مجدد کد صبر کنید.`, 429);
    }

    const user = await prisma.user.findUnique({ where: { phone }, select: { id: true } });

    // For login, only actually send OTP if the user exists, while returning a generic response to avoid user enumeration
    if (purpose === "login" && !user) {
      return jsonSuccess(
        { sent: true, expiresInSeconds: Math.floor(OTP_TTL_MS / 1000) },
        { message: "اگر این شماره در سامانه ثبت شده باشد، کد تایید ارسال خواهد شد." }
      );
    }

    // Invalidate older unconsumed challenges for the same phone & purpose
    await prisma.otpChallenge.updateMany({
      where: { phone, purpose, consumedAt: null },
      data: { consumedAt: new Date() },
    });

    const code = generateOtpCode();
    const codeHash = hashOtpCode(phone, purpose, code);

    await prisma.otpChallenge.create({
      data: {
        id: makeId("otp"),
        phone,
        codeHash,
        purpose,
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
        maxAttempts: 5,
      },
    });

    await getSmsProvider().sendOtp(phone, code, purpose);

    return jsonSuccess(
      { sent: true, expiresInSeconds: Math.floor(OTP_TTL_MS / 1000) },
      { message: "کد تایید ارسال شد. (در محیط توسعه کد در لاگ سرور چاپ می‌شود)" }
    );
  } catch (err) {
    return handleRouteError(err);
  }
}
