import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { makeId } from "@/lib/server/repository";
import { payoutFormSchema } from "@/lib/validators";
import { todayIso } from "@/lib/utils";
import type { TrainerPayout } from "@/types";

export async function GET() {
  try {
    const auth = await requireRole(["manager", "trainer"]);
    if (auth.errorResponse) return auth.errorResponse;

    const db = await readDb();
    const payouts = [...db.payouts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (auth.session.role === "trainer") {
      const user = db.users.find((u) => u.id === auth.session.userId);
      const trainer = db.trainers.find((t) => t.id === user?.trainerId || t.mobile === auth.session.phone);
      return jsonSuccess(payouts.filter((po) => po.trainerId === trainer?.id));
    }

    return jsonSuccess(payouts);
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

    const result = await mutateDb((db) => {
      const trainer = db.trainers.find((t) => t.id === parsed.data.trainerId);
      if (!trainer) return { error: "مربی یافت نشد." as const };
      const today = todayIso();
      const totalAmount = parsed.data.baseAmount + parsed.data.commissionAmount + parsed.data.bonus;
      const newPayout: TrainerPayout = {
        id: makeId("po"),
        trainerId: trainer.id,
        trainerName: trainer.fullName,
        periodLabel: parsed.data.periodLabel,
        sessionsCount: parsed.data.sessionsCount,
        baseAmount: parsed.data.baseAmount,
        commissionAmount: parsed.data.commissionAmount,
        bonus: parsed.data.bonus,
        totalAmount,
        status: parsed.data.status,
        paidAt: parsed.data.status === "PAID" ? today : undefined,
        note: parsed.data.note,
        createdAt: today,
      };
      db.payouts.unshift(newPayout);
      return { payout: newPayout };
    });

    if ("error" in result && result.error) return jsonError(result.error, 404);
    return jsonSuccess(result.payout, { status: 201, message: "تسویه‌حساب مربی ثبت شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
