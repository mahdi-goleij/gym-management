import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { makeId } from "@/lib/server/repository";
import { workoutPlanFormSchema } from "@/lib/validators";
import { todayIso } from "@/lib/utils";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager", "trainer"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const body = await req.json();
    const parsed = workoutPlanFormSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات برنامه تمرینی معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const updated = await mutateDb((db) => {
      const idx = db.plans.findIndex((p) => p.id === decodeURIComponent(id));
      if (idx === -1) return null;
      const member = db.members.find((m) => m.id === parsed.data.memberId);
      db.plans[idx] = {
        ...db.plans[idx],
        title: parsed.data.title,
        goal: parsed.data.goal,
        level: parsed.data.level,
        durationWeeks: parsed.data.durationWeeks,
        memberId: member?.id || db.plans[idx].memberId,
        memberName: member?.fullName || db.plans[idx].memberName,
        exercises: parsed.data.exercises.map((ex) => ({
          id: ex.id || makeId("ex"),
          name: ex.name,
          sets: ex.sets,
          reps: ex.reps,
          rest: ex.rest,
          notes: ex.notes,
        })),
        nutritionNotes: parsed.data.nutritionNotes,
        active: parsed.data.active,
        updatedAt: todayIso(),
      };
      return db.plans[idx];
    });

    if (!updated) return jsonError("برنامه تمرینی یافت نشد.", 404);
    return jsonSuccess(updated, { message: "برنامه تمرینی به‌روزرسانی شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager", "trainer"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const removed = await mutateDb((db) => {
      const idx = db.plans.findIndex((p) => p.id === decodeURIComponent(id));
      if (idx === -1) return false;
      db.plans.splice(idx, 1);
      return true;
    });
    if (!removed) return jsonError("برنامه تمرینی یافت نشد.", 404);
    return jsonSuccess({ deleted: true }, { message: "برنامه تمرینی حذف شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
