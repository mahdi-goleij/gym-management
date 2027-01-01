import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { mapPackage } from "@/lib/server/mappers";
import { packageFormSchema } from "@/lib/validators";
import { durationToDays, formatDurationLabel } from "@/lib/utils";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const pkg = await prisma.workoutPackage.findUnique({ where: { id: decodeURIComponent(id) } });
    if (!pkg) return jsonError("پکیج یافت نشد.", 404);
    return jsonSuccess(mapPackage(pkg));
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);
    const body = await req.json();
    const parsed = packageFormSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات پکیج معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const existing = await prisma.workoutPackage.findUnique({ where: { id: decodedId } });
    if (!existing) return jsonError("پکیج یافت نشد.", 404);

    const durationDays = durationToDays(parsed.data.durationValue, parsed.data.durationUnit);
    const duration = formatDurationLabel(parsed.data.durationValue, parsed.data.durationUnit);

    const updated = await prisma.workoutPackage.update({
      where: { id: decodedId },
      data: {
        title: parsed.data.title || `${parsed.data.sportName} ${parsed.data.packageType}`,
        sportName: parsed.data.sportName,
        packageType: parsed.data.packageType,
        durationValue: parsed.data.durationValue,
        durationUnit: parsed.data.durationUnit,
        duration,
        durationDays,
        priceAmount: Math.round(parsed.data.priceAmount),
        featuresJson: JSON.stringify(parsed.data.features),
        active: parsed.data.active,
      },
    });

    return jsonSuccess(mapPackage(updated), { message: "پکیج با موفقیت ویرایش شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);

    const existing = await prisma.workoutPackage.findUnique({ where: { id: decodedId } });
    if (!existing) return jsonError("پکیج یافت نشد.", 404);

    await prisma.workoutPackage.delete({ where: { id: decodedId } });
    return jsonSuccess({ deleted: true }, { message: "پکیج با موفقیت حذف شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
