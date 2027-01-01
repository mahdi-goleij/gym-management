import { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";
import { handleRouteError, jsonError, jsonSuccess } from "@/lib/server/errors";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_req: NextRequest, context: RouteContext) {
  try {
    const auth = await requireRole(["athlete", "manager", "trainer"]);
    if (auth.errorResponse) return auth.errorResponse;
    const { id } = await context.params;
    const decodedId = decodeURIComponent(id);

    const record = await prisma.bodyProgress.findUnique({
      where: { id: decodedId },
      include: { member: { select: { id: true, phoneNumber: true, trainerId: true } } },
    });
    if (!record) return jsonError("رکورد یافت نشد.", 404);

    if (auth.session.role === "athlete") {
      const owns =
        (auth.session.memberId && record.memberId === auth.session.memberId) ||
        record.member.phoneNumber === auth.session.phone;
      if (!owns) return jsonError("عدم دسترسی", 403);
    }

    if (auth.session.role === "trainer") {
      if (!auth.session.trainerId || record.member.trainerId !== auth.session.trainerId) {
        return jsonError("شما فقط مجاز به حذف رکوردهای شاگردان خودتان هستید.", 403);
      }
    }

    await prisma.bodyProgress.delete({ where: { id: decodedId } });
    return jsonSuccess({ deleted: true }, { message: "رکورد حذف شد." });
  } catch (err) {
    return handleRouteError(err);
  }
}
