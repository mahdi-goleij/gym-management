import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { packageFormSchema } from "@/lib/validators";
import { durationToDays, formatDurationLabel } from "@/lib/utils";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const db = await readDb();
    const pkg = db.packages.find((p) => p.id === decodeURIComponent(id));
    if (!pkg) return jsonError("پکیج یافت نشد.", 404);
    return jsonSuccess(pkg);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const body = await req.json();
    const parsed = packageFormSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات پکیج معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const updated = await mutateDb((db) => {
      const idx = db.packages.findIndex((p) => p.id === decodeURIComponent(id));
      if (idx === -1) return null;
      const durationDays = durationToDays(parsed.data.durationValue, parsed.data.durationUnit);
      const duration = formatDurationLabel(parsed.data.durationValue, parsed.data.durationUnit);
      db.packages[idx] = {
        ...db.packages[idx],
        title: parsed.data.title || `${parsed.data.sportName} ${parsed.data.packageType}`,
        sportName: parsed.data.sportName,
        packageType: parsed.data.packageType,
        durationValue: parsed.data.durationValue,
        durationUnit: parsed.data.durationUnit,
        duration,
        durationDays,
        priceAmount: parsed.data.priceAmount,
        features: parsed.data.features,
        active: parsed.data.active,
      };
      return db.packages[idx];
    });

    if (!updated) return jsonError("پکیج یافت نشد.", 404);
    return jsonSuccess(updated, { message: "پکیج با موفقیت ویرایش شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;

    const removed = await mutateDb((db) => {
      const idx = db.packages.findIndex((p) => p.id === decodeURIComponent(id));
      if (idx === -1) return false;
      db.packages.splice(idx, 1);
      return true;
    });

    if (!removed) return jsonError("پکیج یافت نشد.", 404);
    return jsonSuccess({ deleted: true }, { message: "پکیج با موفقیت حذف شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
