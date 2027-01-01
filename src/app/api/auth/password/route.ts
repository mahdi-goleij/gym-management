import { NextRequest } from "next/server";
import {
  attachSessionCookie,
  createDbSession,
  requireRole,
  revokeAllUserSessions,
} from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { hashPassword, verifyPassword } from "@/lib/server/password";
import { changePasswordSchema } from "@/lib/validators";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await req.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات رمز عبور معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const user = await prisma.user.findUnique({
      where: { id: auth.session.userId },
      include: {
        trainer: { select: { id: true } },
        member: { select: { id: true } },
      },
    });
    if (!user) return jsonError("کاربر یافت نشد.", 404);

    if (!(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
      return jsonError("رمز عبور فعلی اشتباه است.", 400, { currentPassword: "رمز عبور فعلی اشتباه است." });
    }

    const newHash = await hashPassword(parsed.data.newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    });

    // Revoke all previous sessions (including other devices) and issue a fresh session
    await revokeAllUserSessions(user.id);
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

    const res = jsonSuccess(
      { changed: true },
      { message: "رمز عبور با موفقیت تغییر یافت و سایر نشست‌های فعال مسدود شدند." }
    );
    attachSessionCookie(res, token);
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
