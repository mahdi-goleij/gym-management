import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { makeId } from "@/lib/server/repository";
import { bodyProgressSchema } from "@/lib/validators";
import { todayIso } from "@/lib/utils";
import type { BodyProgress } from "@/types";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;
    const db = await readDb();
    const user = db.users.find((u) => u.id === auth.session.userId);
    const requestedMemberId = req.nextUrl.searchParams.get("memberId");

    let targetMemberId: string | undefined;
    if (auth.session.role === "athlete") {
      const member = db.members.find((m) => m.id === user?.memberId || m.phoneNumber === auth.session.phone);
      targetMemberId = member?.id;
    } else {
      targetMemberId = requestedMemberId || undefined;
    }

    const list = db.progress
      .filter((r) => (!targetMemberId ? true : r.memberId === targetMemberId))
      .sort((a, b) => a.date.localeCompare(b.date));
    return jsonSuccess(list);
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

    const record = await mutateDb((db) => {
      const user = db.users.find((u) => u.id === auth.session.userId);
      const memberId =
        auth.session.role === "athlete"
          ? db.members.find((m) => m.id === user?.memberId || m.phoneNumber === auth.session.phone)?.id
          : (body.memberId as string | undefined) || db.members[0]?.id;

      if (!memberId) return null;

      const created: BodyProgress = {
        id: makeId("pr"),
        memberId,
        date: parsed.data.date,
        weightKg: parsed.data.weightKg,
        bodyFatPercent: parsed.data.bodyFatPercent || undefined,
        chestCm: parsed.data.chestCm || undefined,
        waistCm: parsed.data.waistCm || undefined,
        armCm: parsed.data.armCm || undefined,
        notes: parsed.data.notes,
        createdAt: todayIso(),
      };
      db.progress.push(created);
      return created;
    });

    if (!record) return jsonError("پروفایل ورزشکار یافت نشد.", 404);
    return jsonSuccess(record, { status: 201, message: "رکورد پیشرفت بدنی ثبت شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
