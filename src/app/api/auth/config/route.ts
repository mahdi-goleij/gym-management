import { isDemoModeEnabled } from "@/lib/server/env";
import { DEMO_ACCOUNTS } from "@/lib/constants";
import { jsonSuccess } from "@/lib/server/errors";

export async function GET() {
  const demoMode = isDemoModeEnabled();
  return jsonSuccess({
    demoMode,
    demoAccounts: demoMode ? DEMO_ACCOUNTS : [],
  });
}
