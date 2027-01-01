import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { makeId } from "@/lib/server/finance";
import { mapPlan } from "@/lib/server/mappers";
import { repository } from "@/lib/server/repository";
import { workoutPlanFormSchema } from "@/lib/validators";
import { todayIso } from "@/lib/utils";

export async function GET() {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;

    if (auth.session.role === "manager") {
      return jsonSuccess(await repository.getPlans());
    }
    if (auth.session.role === "trainer") {
      const trainer = auth.session.trainerId
        ? { id: auth.session.trainerId }
        : await prisma.trainer.findFirst({ where: { mobile: auth.session.phone }, select: { id: true } });
      if (!trainer) return jsonSuccess([]);
      return jsonSuccess(await repository.getPlans({ trainerId: trainer.id }));
    }

    const member = auth.session.memberId
      ? { id: auth.session.memberId }
      : await prisma.member.findFirst({ where: { phoneNumber: auth.session.phone }, select: { id: true } });
    if (!member) return jsonSuccess([]);
    return jsonSuccess(await repository.getPlans({ memberId: member.id }));
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(["manager", "trainer"]);
    if (auth.errorResponse) return auth.errorResponse;
    const body = await req.json();
    const parsed = workoutPlanFormSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات برنامه تمرینی معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const member = await prisma.member.findUnique({ where: { id: parsed.data.memberId } });
    if (!member) return jsonError("ورزشکار انتخاب‌شده یافت نشد.", 404);

    let trainer = null;
    if (auth.session.role === "trainer") {
      trainer = auth.session.trainerId
        ? await prisma.trainer.findUnique({ where: { id: auth.session.trainerId } })
        : await prisma.trainer.findFirst({ where: { mobile: auth.session.phone } });
      if (!trainer) return jsonError("پروفایل مربی یافت نشد.", 404);
      if (member.trainerId && member.trainerId !== trainer.id) {
        return jsonError("شما فقط برای شاگردان خودتان می‌توانید برنامه ثبت کنید.", 403);
      }
    } else {
      trainer = member.trainerId
        ? await prisma.trainer.findUnique({ where: { id: member.trainerId } })
        : await prisma.trainer.findFirst({ where: { status: "active" } });
      if (!trainer) return jsonError("ابتدا یک مربی فعال برای باشگاه ثبت کنید.", 400);
    }

    const today = todayIso();
    const exercises = parsed.data.exercises.map((ex) => ({
      id: ex.id || makeId("ex"),
      name: ex.name,
      sets: ex.sets,
      reps: ex.reps,
      rest: ex.rest,
      notes: ex.notes,
    }));

    const created = await prisma.workoutPlan.create({
      data: {
        id: makeId("pln"),
        title: parsed.data.title,
        goal: parsed.data.goal,
        trainerId: trainer.id,
        trainerName: trainer.fullName,
        memberId: member.id,
        memberName: member.fullName,
        level: parsed.data.level,
        durationWeeks: parsed.data.durationWeeks,
        exercisesJson: JSON.stringify(exercises),
        nutritionNotes: parsed.data.nutritionNotes || null,
        active: parsed.data.active,
        createdAt: today,
        updatedAt: today,
      },
    });

    return jsonSuccess(mapPlan(created), {
      status: 201,
      message: "برنامه تمرینی با موفقیت ثبت و تخصیص داده شد.",
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
