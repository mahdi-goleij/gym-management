import { NextRequest } from "next/server";
import {
  attachSessionCookie,
  createDbSession,
  requireRole,
  revokeCurrentSession,
  sanitizeDbUser,
} from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { profileUpdateSchema } from "@/lib/validators";

export async function GET() {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;

    const user = await prisma.user.findUnique({
      where: { id: auth.session.userId },
      include: {
        trainer: { select: { id: true } },
        member: { select: { id: true } },
      },
    });
    if (!user) {
      return jsonError("کاربر یافت نشد.", 404);
    }

    return jsonSuccess(sanitizeDbUser(user));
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

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: auth.session.userId },
        include: {
          trainer: { select: { id: true } },
          member: { select: { id: true } },
        },
      });
      if (!user) return null;

      const phoneConflict = await tx.user.findFirst({
        where: { phone: parsed.data.phone, NOT: { id: user.id } },
        select: { id: true },
      });
      if (phoneConflict) return "CONFLICT" as const;

      const phoneChanged = user.phone !== parsed.data.phone;

      const savedUser = await tx.user.update({
        where: { id: user.id },
        data: {
          fullName: parsed.data.fullName,
          phone: parsed.data.phone,
          ...(phoneChanged ? { phoneVerifiedAt: null } : {}),
        },
        include: {
          trainer: { select: { id: true } },
          member: { select: { id: true } },
        },
      });

      if (savedUser.member) {
        await tx.member.update({
          where: { id: savedUser.member.id },
          data: {
            fullName: parsed.data.fullName,
            phoneNumber: parsed.data.phone,
          },
        });
      }
      if (savedUser.trainer) {
        await tx.trainer.update({
          where: { id: savedUser.trainer.id },
          data: {
            fullName: parsed.data.fullName,
            mobile: parsed.data.phone,
          },
        });
      }

      return savedUser;
    });

    if (!updated) return jsonError("کاربر یافت نشد.", 404);
    if (updated === "CONFLICT") {
      return jsonError("این شماره همراه قبلاً ثبت شده است.", 409, { phone: "شماره تکراری است." });
    }

    await revokeCurrentSession();
    const { token } = await createDbSession(
      {
        id: updated.id,
        role: updated.role,
        phone: updated.phone,
        fullName: updated.fullName,
        trainerId: updated.trainer?.id,
        memberId: updated.member?.id,
      },
      req
    );

    const res = jsonSuccess(sanitizeDbUser(updated), { message: "پروفایل با موفقیت به‌روزرسانی شد." });
    attachSessionCookie(res, token);
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
