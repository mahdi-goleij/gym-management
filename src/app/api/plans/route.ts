import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { makeId } from "@/lib/server/repository";
import { workoutPlanFormSchema } from "@/lib/validators";
import { todayIso } from "@/lib/utils";
import type { WorkoutPlan } from "@/types";

export async function GET() {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;
    const db = await readDb();
    const user = db.users.find((u) => u.id === auth.session.userId);

    if (auth.session.role === "manager") {
      return jsonSuccess(db.plans);
    }
    if (auth.session.role === "trainer") {
      const trainer = db.trainers.find((t) => t.id === user?.trainerId || t.mobile === auth.session.phone);
      return jsonSuccess(db.plans.filter((p) => p.trainerId === trainer?.id));
    }
    const member = db.members.find((m) => m.id === user?.memberId || m.phoneNumber === auth.session.phone);
    return jsonSuccess(db.plans.filter((p) => p.memberId === member?.id));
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

    const result = await mutateDb((db) => {
      const member = db.members.find((m) => m.id === parsed.data.memberId);
      if (!member) return { error: "ورزشکار انتخاب‌شده یافت نشد." as const };

      const user = db.users.find((u) => u.id === auth.session.userId);
      const trainer =
        db.trainers.find((t) => t.id === user?.trainerId || t.mobile === auth.session.phone) ||
        (member.trainerId ? db.trainers.find((t) => t.id === member.trainerId) : db.trainers[0]);

      const today = todayIso();
      const newPlan: WorkoutPlan = {
        id: makeId("pln"),
        title: parsed.data.title,
        goal: parsed.data.goal,
        trainerId: trainer?.id || "tr-1",
        trainerName: trainer?.fullName || auth.session.fullName,
        memberId: member.id,
        memberName: member.fullName,
        level: parsed.data.level,
        durationWeeks: parsed.data.durationWeeks,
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
        createdAt: today,
        updatedAt: today,
      };
      db.plans.unshift(newPlan);
      return { plan: newPlan };
    });

    if ("error" in result && result.error) return jsonError(result.error, 404);
    return jsonSuccess(result.plan, { status: 201, message: "برنامه تمرینی با موفقیت ثبت و تخصیص داده شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
