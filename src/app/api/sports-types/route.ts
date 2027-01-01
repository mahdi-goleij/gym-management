import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { repository } from "@/lib/server/repository";
import { sportsAndTypesPayloadSchema } from "@/lib/validators";

export async function GET() {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;
    const data = await repository.getSportsAndTypes();
    return jsonSuccess(data);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await req.json();
    const parsed = sportsAndTypesPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات ارسالی معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const updated = await repository.saveSportsAndTypes(parsed.data);
    return jsonSuccess(updated, { message: "تغییرات با موفقیت ذخیره شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
