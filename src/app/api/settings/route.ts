import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { repository } from "@/lib/server/repository";
import { clubSettingsSchema } from "@/lib/validators";

export async function GET() {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;
    const settings = await repository.getSettings();
    return jsonSuccess(settings);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await req.json();
    const parsed = clubSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات تنظیمات معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const updated = await repository.updateSettings(parsed.data);
    return jsonSuccess(updated, { message: "تنظیمات باشگاه با موفقیت ذخیره شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
