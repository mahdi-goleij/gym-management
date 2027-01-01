import { clearSessionCookie, revokeCurrentSession } from "@/lib/server/auth";
import { handleRouteError, jsonSuccess } from "@/lib/server/errors";

export async function POST() {
  try {
    await revokeCurrentSession();
    const res = jsonSuccess({ loggedOut: true }, { message: "با موفقیت از حساب کاربری خارج شدید." });
    clearSessionCookie(res);
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
