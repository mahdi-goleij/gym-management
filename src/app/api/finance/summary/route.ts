import { requireRole } from "@/lib/server/auth";
import { handleRouteError, jsonSuccess } from "@/lib/server/errors";
import { repository } from "@/lib/server/repository";

export async function GET() {
  try {
    const auth = await requireRole(["manager"]);
    if (auth.errorResponse) return auth.errorResponse;
    const summary = await repository.getFinanceSummary();
    return jsonSuccess(summary);
  } catch (err) {
    return handleRouteError(err);
  }
}
