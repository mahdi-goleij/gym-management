import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { assertSafeToman, makeId } from "@/lib/server/finance";
import { mapPayout } from "@/lib/server/mappers";
import { payoutFormSchema } from "@/lib/validators";
import { todayIso } from "@/lib/utils";

export async function GET() {
  try {
    const auth = await requireRole(["manager", "trainer"]);
    if (auth.errorResponse) return auth.errorResponse;

    if (auth.session.role === "trainer") {
      const trainer = auth.session.trainerId
        ? { id: auth.session.trainerId }
        : await prisma.trainer.findFirst({ where: { mobile: auth.session.phone }, select: { id: true } });

      if (!trainer) return jsonSuccess([]);

      const payouts = await prisma.trainerPayout.findMany({
        where: { trainerId: trainer.id },
        orderBy: { createdAt: "desc" },
      });
      return jsonSuccess(payouts.map(mapPayout));
    }

    const payouts = await prisma.trainerPayout.findMany({
      orderBy: { createdAt: "desc" },
    });
    return jsonSuccess(payouts.map(mapPayout));
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await req.json();
    const parsed = payoutFormSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات تسویه‌حساب معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const created = await prisma.$transaction(async (tx) => {
      const trainer = await tx.trainer.findUnique({ where: { id: parsed.data.trainerId } });
      if (!trainer) return null;

      const baseAmount = assertSafeToman(parsed.data.baseAmount, "مبلغ پایه");
      const commissionAmount = assertSafeToman(parsed.data.commissionAmount, "پورسانت");
      const bonus = assertSafeToman(parsed.data.bonus, "پاداش");
      const totalAmount = assertSafeToman(baseAmount + commissionAmount + bonus, "جمع تسویه");
      const today = todayIso();

      return tx.trainerPayout.create({
        data: {
          id: makeId("po"),
          trainerId: trainer.id,
          trainerName: trainer.fullName,
          periodLabel: parsed.data.periodLabel,
          sessionsCount: parsed.data.sessionsCount,
          baseAmount,
          commissionAmount,
          bonus,
          totalAmount,
          status: parsed.data.status,
          paidAt: parsed.data.status === "PAID" ? today : null,
          approvedByUserId: parsed.data.status === "PAID" ? auth.session.userId : null,
          approvedAt: parsed.data.status === "PAID" ? new Date() : null,
          note: parsed.data.note || null,
          createdAt: today,
        },
      });
    });

    if (!created) return jsonError("مربی یافت نشد.", 404);
    return jsonSuccess(mapPayout(created), { status: 201, message: "تسویه‌حساب مربی ثبت شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
