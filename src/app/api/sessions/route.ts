import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { makeId } from "@/lib/server/finance";
import { mapSession } from "@/lib/server/mappers";
import { repository } from "@/lib/server/repository";
import { trainingSessionSchema } from "@/lib/validators";
import { todayIso } from "@/lib/utils";

export async function GET() {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;

    if (auth.session.role === "manager") {
      return jsonSuccess(await repository.getSessions());
    }
    if (auth.session.role === "trainer") {
      const trainer = auth.session.trainerId
        ? { id: auth.session.trainerId }
        : await prisma.trainer.findFirst({ where: { mobile: auth.session.phone }, select: { id: true } });
      if (!trainer) return jsonSuccess([]);
      return jsonSuccess(await repository.getSessions({ trainerId: trainer.id }));
    }

    const member = auth.session.memberId
      ? { id: auth.session.memberId }
      : await prisma.member.findFirst({ where: { phoneNumber: auth.session.phone }, select: { id: true } });
    if (!member) return jsonSuccess([]);
    return jsonSuccess(await repository.getSessions({ memberId: member.id }));
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(["manager", "trainer"]);
    if (auth.errorResponse) return auth.errorResponse;
    const body = await req.json();
    const parsed = trainingSessionSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات جلسه معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    let trainer = null;
    if (auth.session.role === "trainer") {
      trainer = auth.session.trainerId
        ? await prisma.trainer.findUnique({ where: { id: auth.session.trainerId } })
        : await prisma.trainer.findFirst({ where: { mobile: auth.session.phone } });
      if (!trainer) return jsonError("پروفایل مربی یافت نشد.", 404);
    } else {
      if (!parsed.data.trainerId) {
        return jsonError("انتخاب مربی برای ثبت جلسه توسط مدیر الزامی است.", 400, {
          trainerId: "مربی را انتخاب کنید.",
        });
      }
      trainer = await prisma.trainer.findUnique({ where: { id: parsed.data.trainerId } });
      if (!trainer) return jsonError("مربی انتخاب‌شده یافت نشد.", 404);
    }

    const member = parsed.data.memberId
      ? await prisma.member.findUnique({ where: { id: parsed.data.memberId } })
      : null;

    if (auth.session.role === "trainer" && member && member.trainerId && member.trainerId !== trainer.id) {
      return jsonError("شما فقط برای شاگردان خودتان می‌توانید جلسه ثبت کنید.", 403);
    }

    const created = await prisma.trainingSession.create({
      data: {
        id: makeId("ses"),
        title: parsed.data.title,
        trainerId: trainer.id,
        trainerName: trainer.fullName,
        memberId: member?.id || null,
        memberName: member?.fullName || null,
        date: parsed.data.date,
        startTime: parsed.data.startTime,
        durationMinutes: parsed.data.durationMinutes,
        room: parsed.data.room || null,
        status: parsed.data.status,
        notes: parsed.data.notes || null,
        createdAt: todayIso(),
      },
    });

    return jsonSuccess(mapSession(created), { status: 201, message: "جلسه تمرینی ثبت شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
