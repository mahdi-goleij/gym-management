import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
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

    const result = await mutateDb((db) => {
      const user = db.users.find((u) => u.id === auth.session.userId);
      if (!user) return "NOT_FOUND" as const;
      if (!verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
        return "INVALID_CURRENT" as const;
      }
      user.passwordHash = hashPassword(parsed.data.newPassword);
      return "OK" as const;
    });

    if (result === "NOT_FOUND") return jsonError("کاربر یافت نشد.", 404);
    if (result === "INVALID_CURRENT") {
      return jsonError("رمز عبور فعلی اشتباه است.", 400, { currentPassword: "رمز عبور فعلی اشتباه است." });
    }

    return jsonSuccess({ changed: true }, { message: "رمز عبور با موفقیت تغییر یافت." });
  } catch (err) {
    return handleRouteError(err);
  }
}
