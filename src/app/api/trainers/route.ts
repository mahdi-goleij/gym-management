import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { makeId, repository } from "@/lib/server/repository";
import { trainerFormSchema } from "@/lib/validators";
import { todayIso } from "@/lib/utils";
import type { Trainer } from "@/types";

export async function GET() {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;
    const trainers = await repository.getTrainers();
    return jsonSuccess(trainers);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await req.json();
    const parsed = trainerFormSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات مربی معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const trainer = await mutateDb((db) => {
      const newTrainer: Trainer = {
        id: makeId("tr"),
        fullName: parsed.data.fullName,
        mobile: parsed.data.mobile,
        nationalId: parsed.data.nationalId,
        specialty: parsed.data.specialty,
        contractType: parsed.data.contractType,
        commissionPercent: parsed.data.commissionPercent,
        baseSalary: parsed.data.baseSalary,
        experienceYears: parsed.data.experienceYears,
        bio: parsed.data.bio,
        status: parsed.data.status,
        joinDate: todayIso(),
      };
      db.trainers.unshift(newTrainer);
      return { ...newTrainer, activeAthletesCount: 0 };
    });

    return jsonSuccess(trainer, { status: 201, message: "مربی جدید با موفقیت اضافه شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
