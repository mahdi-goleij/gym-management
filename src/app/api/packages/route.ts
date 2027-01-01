import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { makeId, repository } from "@/lib/server/repository";
import { packageFormSchema } from "@/lib/validators";
import { durationToDays, formatDurationLabel, todayIso } from "@/lib/utils";
import type { WorkoutPackage } from "@/types";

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

    const pkg = await mutateDb((db) => {
      const durationDays = durationToDays(parsed.data.durationValue, parsed.data.durationUnit);
      const duration = formatDurationLabel(parsed.data.durationValue, parsed.data.durationUnit);
      const newPkg: WorkoutPackage = {
        id: makeId("pkg"),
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
        createdAt: todayIso(),
      };
      db.packages.unshift(newPkg);
      return newPkg;
    });

    return jsonSuccess(pkg, { status: 201, message: "پکیج تمرینی جدید ایجاد شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
