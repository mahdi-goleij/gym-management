import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { trainerFormSchema } from "@/lib/validators";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const db = await readDb();
    const trainer = db.trainers.find((t) => t.id === decodeURIComponent(id));
    if (!trainer) return jsonError("مربی یافت نشد.", 404);
    return jsonSuccess({
      ...trainer,
      activeAthletesCount: db.members.filter((m) => m.trainerId === trainer.id).length,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager", "trainer"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);
    const body = await req.json();

    // پشتیبانی از تغییر سریع وضعیت توسط مدیر
    if (body && typeof body.status === "string" && Object.keys(body).length === 1 && auth.session.role === "manager") {
      const toggled = await mutateDb((db) => {
        const trainer = db.trainers.find((t) => t.id === decodedId);
        if (!trainer) return null;
        trainer.status = body.status === "active" ? "active" : "inactive";
        return trainer;
      });
      if (!toggled) return jsonError("مربی یافت نشد.", 404);
      return jsonSuccess(toggled, { message: "وضعیت مربی تغییر یافت." });
    }

    const parsed = trainerFormSchema.partial().safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات مربی معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const updated = await mutateDb((db) => {
      const idx = db.trainers.findIndex((t) => t.id === decodedId);
      if (idx === -1) return null;

      if (auth.session.role === "trainer") {
        const user = db.users.find((u) => u.id === auth.session.userId);
        if (db.trainers[idx].id !== user?.trainerId && db.trainers[idx].mobile !== auth.session.phone) {
          return "FORBIDDEN" as const;
        }
        // مربی فقط اطلاعات عمومی/بیو خودش را تغییر می‌دهد
        db.trainers[idx] = {
          ...db.trainers[idx],
          fullName: parsed.data.fullName ?? db.trainers[idx].fullName,
          bio: parsed.data.bio ?? db.trainers[idx].bio,
          experienceYears: parsed.data.experienceYears ?? db.trainers[idx].experienceYears,
          specialty: parsed.data.specialty ?? db.trainers[idx].specialty,
        };
        return db.trainers[idx];
      }

      db.trainers[idx] = {
        ...db.trainers[idx],
        ...parsed.data,
      };
      return db.trainers[idx];
    });

    if (!updated) return jsonError("مربی یافت نشد.", 404);
    if (updated === "FORBIDDEN") return jsonError("عدم دسترسی", 403);
    return jsonSuccess(updated, { message: "اطلاعات مربی با موفقیت به‌روزرسانی شد." });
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
      const idx = db.trainers.findIndex((t) => t.id === decodeURIComponent(id));
      if (idx === -1) return false;
      db.trainers.splice(idx, 1);
      return true;
    });

    if (!removed) return jsonError("مربی یافت نشد.", 404);
    return jsonSuccess({ deleted: true }, { message: "مربی با موفقیت حذف شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
