import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { makeId } from "@/lib/server/finance";
import { mapPlan } from "@/lib/server/mappers";
import { workoutPlanFormSchema } from "@/lib/validators";
import { todayIso } from "@/lib/utils";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager", "trainer"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);

    const body = await req.json();
    const parsed = workoutPlanFormSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات برنامه تمرینی معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const existing = await prisma.workoutPlan.findUnique({ where: { id: decodedId } });
    if (!existing) return jsonError("برنامه تمرینی یافت نشد.", 404);

    if (auth.session.role === "trainer") {
      const trainerId = auth.session.trainerId;
      if (!trainerId || existing.trainerId !== trainerId) {
        return jsonError("شما مجاز به ویرایش برنامه مربی دیگر نیستید.", 403);
      }
    }

    const member = await prisma.member.findUnique({ where: { id: parsed.data.memberId } });
    if (!member) return jsonError("ورزشکار یافت نشد.", 404);

    const exercises = parsed.data.exercises.map((ex) => ({
      id: ex.id || makeId("ex"),
      name: ex.name,
      sets: ex.sets,
      reps: ex.reps,
      rest: ex.rest,
      notes: ex.notes,
    }));

    const updated = await prisma.workoutPlan.update({
      where: { id: decodedId },
      data: {
        title: parsed.data.title,
        goal: parsed.data.goal,
        level: parsed.data.level,
        durationWeeks: parsed.data.durationWeeks,
        memberId: member.id,
        memberName: member.fullName,
        exercisesJson: JSON.stringify(exercises),
        nutritionNotes: parsed.data.nutritionNotes || null,
        active: parsed.data.active,
        updatedAt: todayIso(),
      },
    });

    return jsonSuccess(mapPlan(updated), { message: "برنامه تمرینی به‌روزرسانی شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager", "trainer"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);

    const existing = await prisma.workoutPlan.findUnique({ where: { id: decodedId } });
    if (!existing) return jsonError("برنامه تمرینی یافت نشد.", 404);

    if (auth.session.role === "trainer") {
      if (!auth.session.trainerId || existing.trainerId !== auth.session.trainerId) {
        return jsonError("شما مجاز به حذف برنامه مربی دیگر نیستید.", 403);
      }
    }

    await prisma.workoutPlan.delete({ where: { id: decodedId } });
    return jsonSuccess({ deleted: true }, { message: "برنامه تمرینی حذف شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
