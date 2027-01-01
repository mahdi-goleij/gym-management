import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/db";
import { handleRouteError, jsonError, jsonSuccess, zodFieldErrors } from "@/lib/server/errors";
import { refreshMemberStatus } from "@/lib/server/repository";
import { memberFormSchema } from "@/lib/validators";
import { buildPackageDisplayName } from "@/lib/utils";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager", "trainer", "athlete"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const db = await readDb();
    const member = db.members.find((m) => m.id === decodeURIComponent(id));
    if (!member) return jsonError("ورزشکار یافت نشد.", 404);

    if (auth.session.role === "athlete") {
      const user = db.users.find((u) => u.id === auth.session.userId);
      if (member.id !== user?.memberId && member.phoneNumber !== auth.session.phone) {
        return jsonError("عدم دسترسی", 403);
      }
    }
    return jsonSuccess(refreshMemberStatus(member, db.settings.autoReminderDays || 7));
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const body = await req.json();
    const parsed = memberFormSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("اطلاعات ورزشکار معتبر نیست.", 400, zodFieldErrors(parsed.error));
    }

    const updated = await mutateDb((db) => {
      const idx = db.members.findIndex((m) => m.id === decodeURIComponent(id));
      if (idx === -1) return null;

      const pkg = db.packages.find((p) => p.id === parsed.data.packageId);
      const trainer = parsed.data.trainerId
        ? db.trainers.find((t) => t.id === parsed.data.trainerId)
        : undefined;

      const existing = db.members[idx];
      const packageName = pkg
        ? buildPackageDisplayName(pkg.sportName, pkg.packageType, pkg.duration)
        : existing.packageName;
      const debtAmount = pkg ? Math.max(0, pkg.priceAmount - (parsed.data.paidAmount || 0)) : existing.debtAmount;

      db.members[idx] = {
        ...existing,
        fullName: parsed.data.fullName,
        phoneNumber: parsed.data.phoneNumber,
        nationalId: parsed.data.nationalId || undefined,
        sportName: parsed.data.sportName,
        packageId: pkg?.id ?? existing.packageId,
        packageType: pkg?.packageType ?? existing.packageType,
        packageName,
        paidAmount: parsed.data.paidAmount ?? existing.paidAmount,
        debtAmount,
        trainerId: trainer?.id,
        trainerName: trainer?.fullName,
        notes: parsed.data.notes,
      };
      return refreshMemberStatus(db.members[idx], db.settings.autoReminderDays || 7);
    });

    if (!updated) return jsonError("ورزشکار یافت نشد.", 404);
    return jsonSuccess(updated, { message: "اطلاعات ورزشکار به‌روزرسانی شد." });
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
      const idx = db.members.findIndex((m) => m.id === decodeURIComponent(id));
      if (idx === -1) return false;
      db.members.splice(idx, 1);
      return true;
    });

    if (!removed) return jsonError("ورزشکار یافت نشد.", 404);
    return jsonSuccess({ deleted: true }, { message: "ورزشکار با موفقیت حذف شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
