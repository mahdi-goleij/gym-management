import { NextRequest } from "next/server";
import { attachSessionCookie, requireRole, sanitizeUser } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { repository } from "@/lib/server/repository";
import { profileUpdateSchema } from "@/lib/validators";

export async function GET() {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;

    const user = await repository.findUserById(auth.session.userId);
    if (!user) {
      return jsonError("کاربر یافت نشد.", 404);
    }

    return jsonSuccess(sanitizeUser(user));
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await req.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات پروفایل معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const updated = await mutateDb((db) => {
      const user = db.users.find((u) => u.id === auth.session.userId);
      if (!user) return null;

      const phoneConflict = db.users.some((u) => u.phone === parsed.data.phone && u.id !== user.id);
      if (phoneConflict) return "CONFLICT" as const;

      user.fullName = parsed.data.fullName;
      user.phone = parsed.data.phone;

      if (user.memberId) {
        const member = db.members.find((m) => m.id === user.memberId);
        if (member) {
          member.fullName = parsed.data.fullName;
          member.phoneNumber = parsed.data.phone;
        }
      }
      if (user.trainerId) {
        const trainer = db.trainers.find((t) => t.id === user.trainerId);
        if (trainer) {
          trainer.fullName = parsed.data.fullName;
          trainer.mobile = parsed.data.phone;
        }
      }
      return user;
    });

    if (!updated) return jsonError("کاربر یافت نشد.", 404);
    if (updated === "CONFLICT") return jsonError("این شماره همراه قبلاً ثبت شده است.", 409, { phone: "شماره تکراری است." });

    const res = jsonSuccess(sanitizeUser(updated), { message: "پروفایل با موفقیت به‌روزرسانی شد." });
    attachSessionCookie(res, updated);
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
