import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { handleRouteError, jsonError, jsonSuccess } from "@/lib/server/errors";
import { repository } from "@/lib/server/repository";
import type { SportOrTypeItem } from "@/types";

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

    const body = (await req.json()) as { sports?: SportOrTypeItem[]; packageTypes?: SportOrTypeItem[] };
    if (body.sports && (!Array.isArray(body.sports) || body.sports.length === 0)) {
      return jsonError("حداقل یک رشته ورزشی باید وجود داشته باشد.", 400);
    }
    if (body.packageTypes && (!Array.isArray(body.packageTypes) || body.packageTypes.length === 0)) {
      return jsonError("حداقل یک نوع ارائه باید وجود داشته باشد.", 400);
    }

    const updated = await repository.saveSportsAndTypes(body);
    return jsonSuccess(updated, { message: "تغییرات با موفقیت ذخیره شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
