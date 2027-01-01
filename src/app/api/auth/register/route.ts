import { NextRequest } from "next/server";
import { attachSessionCookie, createDbSession, sanitizeDbUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { hashPassword } from "@/lib/server/password";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { makeId } from "@/lib/server/finance";
import { registerSchema } from "@/lib/validators";
import { ROLE_HOME_ROUTES } from "@/lib/constants";
import { addDaysIso, todayIso } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("لطفاً خطاهای فرم را بررسی کنید.", 400, zodFieldErrors(parsed.error));
    }

    const ip = getClientIp(req);
    const limit = checkRateLimit(`register:${ip}`, 6, 30 * 60_000);
    if (!limit.allowed) {
      return jsonError(
        `تعداد ثبت‌نام‌های مجاز از این شبکه به پایان رسیده. لطفاً ${limit.retryAfterSeconds} ثانیه دیگر تلاش کنید.`,
        429
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);

    const result = await prisma.$transaction(async (tx) => {
      const exists = await tx.user.findUnique({ where: { phone: parsed.data.phone } });
      if (exists) {
        return { error: "این شماره همراه قبلاً ثبت‌نام شده است.", status: 409 } as const;
      }

      // Prevent hijacking an existing manager-created member profile by unverified phone registration
      const existingMember = await tx.member.findUnique({ where: { phoneNumber: parsed.data.phone } });
      if (existingMember) {
        return {
          error:
            "این شماره همراه قبلاً در لیست اعضای باشگاه ثبت شده است. لطفاً برای فعال‌سازی حساب با پذیرش باشگاه هماهنگ کنید.",
          status: 409,
        } as const;
      }

      const today = todayIso();
      const userId = makeId("usr");
      const defaultSport = (await tx.sport.findFirst({ where: { active: true }, orderBy: { sortOrder: "asc" } }))?.name || "بدنسازی";

      const user = await tx.user.create({
        data: {
          id: userId,
          fullName: parsed.data.fullName,
          phone: parsed.data.phone,
          role: "athlete",
          passwordHash,
          createdAt: today,
        },
      });

      const member = await tx.member.create({
        data: {
          id: makeId("mem"),
          userId: user.id,
          fullName: parsed.data.fullName,
          phoneNumber: parsed.data.phone,
          sportName: defaultSport,
          packageType: "آزمایشی",
          packageName: "اشتراک آزمایشی اولیه — ۷ روزه",
          startDate: today,
          endDate: addDaysIso(today, 7),
          totalDays: 7,
          paidAmount: 0,
          debtAmount: 0,
          createdAt: today,
        },
      });

      return {
        user: {
          ...user,
          trainer: null,
          member: { id: member.id },
        },
      };
    });

    if ("error" in result && result.error) {
      return jsonError(result.error, result.status, { phone: result.error });
    }

    const { token } = await createDbSession(
      {
        id: result.user.id,
        role: result.user.role,
        phone: result.user.phone,
        fullName: result.user.fullName,
        memberId: result.user.member.id,
      },
      req
    );

    const res = jsonSuccess(
      { user: sanitizeDbUser(result.user), redirectTo: ROLE_HOME_ROUTES.athlete },
      { status: 201, message: "ثبت‌نام با موفقیت انجام شد." }
    );
    attachSessionCookie(res, token);
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
