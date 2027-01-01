import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { makeId } from "@/lib/server/repository";
import { trainingSessionSchema } from "@/lib/validators";
import { todayIso } from "@/lib/utils";
import type { TrainingSession } from "@/types";

export async function GET() {
  try {
    const auth = await requireRole();
    if (auth.errorResponse) return auth.errorResponse;
    const db = await readDb();
    const user = db.users.find((u) => u.id === auth.session.userId);

    const sorted = [...db.sessions].sort((a, b) =>
      `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)
    );

    if (auth.session.role === "manager") {
      return jsonSuccess(sorted);
    }
    if (auth.session.role === "trainer") {
      const trainer = db.trainers.find((t) => t.id === user?.trainerId || t.mobile === auth.session.phone);
      return jsonSuccess(sorted.filter((s) => s.trainerId === trainer?.id));
    }
    const member = db.members.find((m) => m.id === user?.memberId || m.phoneNumber === auth.session.phone);
    return jsonSuccess(sorted.filter((s) => s.memberId === member?.id));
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

    const sessionItem = await mutateDb((db) => {
      const user = db.users.find((u) => u.id === auth.session.userId);
      const trainer =
        db.trainers.find((t) => t.id === user?.trainerId || t.mobile === auth.session.phone) || db.trainers[0];
      const member = parsed.data.memberId
        ? db.members.find((m) => m.id === parsed.data.memberId)
        : undefined;

      const created: TrainingSession = {
        id: makeId("ses"),
        title: parsed.data.title,
        trainerId: trainer?.id || "tr-1",
        trainerName: trainer?.fullName || auth.session.fullName,
        memberId: member?.id,
        memberName: member?.fullName,
        date: parsed.data.date,
        startTime: parsed.data.startTime,
        durationMinutes: parsed.data.durationMinutes,
        room: parsed.data.room,
        status: parsed.data.status,
        notes: parsed.data.notes,
        createdAt: todayIso(),
      };
      db.sessions.push(created);
      return created;
    });

    return jsonSuccess(sessionItem, { status: 201, message: "جلسه تمرینی ثبت شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
