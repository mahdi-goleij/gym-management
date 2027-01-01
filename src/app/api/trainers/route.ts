import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { makeId } from "@/lib/server/finance";
import { mapTrainer } from "@/lib/server/mappers";
import { repository } from "@/lib/server/repository";
import { trainerFormSchema } from "@/lib/validators";
import { todayIso } from "@/lib/utils";

export async function GET() {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;

    const isManager = auth.session.role === "manager";
    const trainers = await repository.getTrainers({
      redactSensitive: !isManager,
      viewerTrainerId: auth.session.trainerId,
    });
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

    const exists = await prisma.trainer.findUnique({ where: { mobile: parsed.data.mobile } });
    if (exists) {
      return jsonError("مربی دیگری با این شماره همراه ثبت شده است.", 409, { mobile: "شماره تکراری است." });
    }

    const created = await prisma.trainer.create({
      data: {
        id: makeId("tr"),
        fullName: parsed.data.fullName,
        mobile: parsed.data.mobile,
        nationalId: parsed.data.nationalId,
        specialty: parsed.data.specialty,
        contractType: parsed.data.contractType,
        commissionPercent: Math.round(parsed.data.commissionPercent),
        baseSalary: Math.round(parsed.data.baseSalary),
        experienceYears: Math.round(parsed.data.experienceYears),
        bio: parsed.data.bio || null,
        status: parsed.data.status,
        joinDate: todayIso(),
      },
    });

    return jsonSuccess(mapTrainer(created, 0), { status: 201, message: "مربی جدید با موفقیت اضافه شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
