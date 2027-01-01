import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { makeId } from "@/lib/server/finance";
import { mapPackage } from "@/lib/server/mappers";
import { repository } from "@/lib/server/repository";
import { packageFormSchema } from "@/lib/validators";
import { durationToDays, formatDurationLabel, todayIso } from "@/lib/utils";

export async function GET() {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;
    const packages = await repository.getPackages();
    return jsonSuccess(packages);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await req.json();
    const parsed = packageFormSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات پکیج معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const durationDays = durationToDays(parsed.data.durationValue, parsed.data.durationUnit);
    const duration = formatDurationLabel(parsed.data.durationValue, parsed.data.durationUnit);

    const created = await prisma.workoutPackage.create({
      data: {
        id: makeId("pkg"),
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
        createdAt: todayIso(),
      },
    });

    return jsonSuccess(mapPackage(created), { status: 201, message: "پکیج تمرینی جدید ایجاد شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
