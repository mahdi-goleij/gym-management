import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { mapTrainer } from "@/lib/server/mappers";
import { trainerFormSchema } from "@/lib/validators";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);

    const trainer = await prisma.trainer.findUnique({ where: { id: decodedId } });
    if (!trainer) return jsonError("مربی یافت نشد.", 404);

    const activeAthletesCount = await prisma.member.count({ where: { trainerId: trainer.id } });
    const isManager = auth.session.role === "manager";
    const isSelf = auth.session.role === "trainer" && auth.session.trainerId === trainer.id;

    return jsonSuccess(
      mapTrainer(trainer, activeAthletesCount, { redactSensitive: !isManager && !isSelf })
    );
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

    if (
      body &&
      typeof body.status === "string" &&
      Object.keys(body).length === 1 &&
      auth.session.role === "manager"
    ) {
      const existing = await prisma.trainer.findUnique({ where: { id: decodedId } });
      if (!existing) return jsonError("مربی یافت نشد.", 404);
      const toggled = await prisma.trainer.update({
        where: { id: decodedId },
        data: { status: body.status === "active" ? "active" : "inactive" },
      });
      return jsonSuccess(mapTrainer(toggled), { message: "وضعیت مربی تغییر یافت." });
    }

    const parsed = trainerFormSchema.partial().safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات مربی معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const existing = await prisma.trainer.findUnique({ where: { id: decodedId } });
    if (!existing) return jsonError("مربی یافت نشد.", 404);

    if (auth.session.role === "trainer") {
      const isSelf = existing.id === auth.session.trainerId || existing.mobile === auth.session.phone;
      if (!isSelf) return jsonError("عدم دسترسی", 403);

      const updated = await prisma.trainer.update({
        where: { id: decodedId },
        data: {
          fullName: parsed.data.fullName ?? existing.fullName,
          bio: parsed.data.bio !== undefined ? parsed.data.bio || null : existing.bio,
          experienceYears: parsed.data.experienceYears ?? existing.experienceYears,
          specialty: parsed.data.specialty ?? existing.specialty,
        },
      });
      return jsonSuccess(mapTrainer(updated), { message: "اطلاعات مربی با موفقیت به‌روزرسانی شد." });
    }

    const updated = await prisma.trainer.update({
      where: { id: decodedId },
      data: {
        ...(parsed.data.fullName !== undefined ? { fullName: parsed.data.fullName } : {}),
        ...(parsed.data.mobile !== undefined ? { mobile: parsed.data.mobile } : {}),
        ...(parsed.data.nationalId !== undefined ? { nationalId: parsed.data.nationalId } : {}),
        ...(parsed.data.specialty !== undefined ? { specialty: parsed.data.specialty } : {}),
        ...(parsed.data.contractType !== undefined ? { contractType: parsed.data.contractType } : {}),
        ...(parsed.data.commissionPercent !== undefined
          ? { commissionPercent: Math.round(parsed.data.commissionPercent) }
          : {}),
        ...(parsed.data.baseSalary !== undefined ? { baseSalary: Math.round(parsed.data.baseSalary) } : {}),
        ...(parsed.data.experienceYears !== undefined
          ? { experienceYears: Math.round(parsed.data.experienceYears) }
          : {}),
        ...(parsed.data.bio !== undefined ? { bio: parsed.data.bio || null } : {}),
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      },
    });
    return jsonSuccess(mapTrainer(updated), { message: "اطلاعات مربی با موفقیت به‌روزرسانی شد." });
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

    const existing = await prisma.trainer.findUnique({ where: { id: decodedId } });
    if (!existing) return jsonError("مربی یافت نشد.", 404);

    const payoutsCount = await prisma.trainerPayout.count({ where: { trainerId: decodedId } });
    if (payoutsCount > 0) {
      return jsonError(
        "این مربی دارای سوابق تسویه‌حساب مالی است و قابل حذف نیست. می‌توانید وضعیت او را غیرفعال کنید.",
        409
      );
    }

    await prisma.trainer.delete({ where: { id: decodedId } });
    return jsonSuccess({ deleted: true }, { message: "مربی با موفقیت حذف شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
