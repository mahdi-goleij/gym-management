import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { makeId } from "@/lib/server/finance";
import { mapProgress } from "@/lib/server/mappers";
import { bodyProgressSchema } from "@/lib/validators";
import { todayIso } from "@/lib/utils";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;

    const requestedMemberId = req.nextUrl.searchParams.get("memberId") || undefined;

    if (auth.session.role === "athlete") {
      const member = auth.session.memberId
        ? { id: auth.session.memberId }
        : await prisma.member.findFirst({ where: { phoneNumber: auth.session.phone }, select: { id: true } });
      if (!member) return jsonSuccess([]);
      const list = await prisma.bodyProgress.findMany({
        where: { memberId: member.id },
        orderBy: { date: "asc" },
      });
      return jsonSuccess(list.map(mapProgress));
    }

    if (auth.session.role === "trainer") {
      const trainer = auth.session.trainerId
        ? { id: auth.session.trainerId }
        : await prisma.trainer.findFirst({ where: { mobile: auth.session.phone }, select: { id: true } });
      if (!trainer) return jsonSuccess([]);

      if (requestedMemberId) {
        const member = await prisma.member.findUnique({ where: { id: requestedMemberId }, select: { trainerId: true } });
        if (!member || member.trainerId !== trainer.id) {
          return jsonError("شما فقط به روند پیشرفت شاگردان خودتان دسترسی دارید.", 403);
        }
        const list = await prisma.bodyProgress.findMany({
          where: { memberId: requestedMemberId },
          orderBy: { date: "asc" },
        });
        return jsonSuccess(list.map(mapProgress));
      }

      const assigned = await prisma.member.findMany({
        where: { trainerId: trainer.id },
        select: { id: true },
      });
      const assignedIds = assigned.map((m) => m.id);
      if (assignedIds.length === 0) return jsonSuccess([]);

      const list = await prisma.bodyProgress.findMany({
        where: { memberId: { in: assignedIds } },
        orderBy: { date: "asc" },
      });
      return jsonSuccess(list.map(mapProgress));
    }

    // manager
    const list = await prisma.bodyProgress.findMany({
      where: requestedMemberId ? { memberId: requestedMemberId } : undefined,
      orderBy: { date: "asc" },
    });
    return jsonSuccess(list.map(mapProgress));
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(["athlete", "trainer", "manager"]);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await req.json();
    const parsed = bodyProgressSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات اندازه‌گیری معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    let memberId: string | undefined;
    if (auth.session.role === "athlete") {
      const self = auth.session.memberId
        ? { id: auth.session.memberId }
        : await prisma.member.findFirst({ where: { phoneNumber: auth.session.phone }, select: { id: true } });
      memberId = self?.id;
    } else {
      if (!parsed.data.memberId) {
        return jsonError("انتخاب ورزشکار الزامی است.", 400, { memberId: "ورزشکار را انتخاب کنید." });
      }
      const target = await prisma.member.findUnique({ where: { id: parsed.data.memberId } });
      if (!target) return jsonError("پروفایل ورزشکار یافت نشد.", 404);

      if (auth.session.role === "trainer") {
        if (!auth.session.trainerId || target.trainerId !== auth.session.trainerId) {
          return jsonError("شما فقط برای شاگردان خودتان می‌توانید رکورد ثبت کنید.", 403);
        }
      }
      memberId = target.id;
    }

    if (!memberId) return jsonError("پروفایل ورزشکار یافت نشد.", 404);

    const created = await prisma.bodyProgress.create({
      data: {
        id: makeId("pr"),
        memberId,
        date: parsed.data.date,
        weightKg: parsed.data.weightKg,
        bodyFatPercent: parsed.data.bodyFatPercent || null,
        chestCm: parsed.data.chestCm || null,
        waistCm: parsed.data.waistCm || null,
        armCm: parsed.data.armCm || null,
        notes: parsed.data.notes || null,
        createdAt: todayIso(),
      },
    });

    return jsonSuccess(mapProgress(created), { status: 201, message: "رکورد پیشرفت بدنی ثبت شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
