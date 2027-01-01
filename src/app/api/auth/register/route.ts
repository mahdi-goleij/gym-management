import { NextRequest } from "next/server";
import { attachSessionCookie, sanitizeUser } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { hashPassword } from "@/lib/server/password";
import { makeId } from "@/lib/server/repository";
import { registerSchema } from "@/lib/validators";
import { ROLE_HOME_ROUTES } from "@/lib/constants";
import { addDaysIso, todayIso } from "@/lib/utils";
import type { Member, StoredUser } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("لطفاً خطاهای فرم را بررسی کنید.", 400, zodFieldErrors(parsed.error));
    }

    const result = await mutateDb((db) => {
      const exists = db.users.some((u) => u.phone === parsed.data.phone);
      if (exists) {
        return { error: "این شماره همراه قبلاً ثبت‌نام شده است." as const };
      }

      const today = todayIso();
      const userId = makeId("usr");
      // اگر ورزشکار قبلاً توسط مدیر ثبت شده باشد، به همان رکورد متصل شود
      let member = db.members.find((m) => m.phoneNumber === parsed.data.phone);
      if (!member) {
        const defaultSport = db.sports.find((s) => s.active)?.name || "بدنسازی";
        const newMember: Member = {
          id: makeId("mem"),
          fullName: parsed.data.fullName,
          phoneNumber: parsed.data.phone,
          sportName: defaultSport,
          packageType: "آزمایشی",
          packageName: "اشتراک آزمایشی اولیه — ۷ روزه",
          startDate: today,
          endDate: addDaysIso(today, 7),
          daysRemaining: 7,
          totalDays: 7,
          status: "WARNING",
          paidAmount: 0,
          debtAmount: 0,
          userId,
          createdAt: today,
        };
        db.members.unshift(newMember);
        member = newMember;
      } else {
        member.userId = userId;
      }

      const newUser: StoredUser = {
        id: userId,
        fullName: parsed.data.fullName,
        phone: parsed.data.phone,
        role: "athlete",
        memberId: member.id,
        passwordHash: hashPassword(parsed.data.password),
        createdAt: today,
      };
      db.users.push(newUser);

      return { user: newUser };
    });

    if ("error" in result && result.error) {
      return jsonError(result.error, 409, { phone: result.error });
    }

    const res = jsonSuccess(
      { user: sanitizeUser(result.user), redirectTo: ROLE_HOME_ROUTES.athlete },
      { status: 201, message: "ثبت‌نام با موفقیت انجام شد." }
    );
    attachSessionCookie(res, result.user);
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
