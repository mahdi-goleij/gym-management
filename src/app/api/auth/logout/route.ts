import { clearSessionCookie } from "@/lib/server/auth";
import { jsonSuccess } from "@/lib/server/errors";

export async function POST() {
  const res = jsonSuccess({ loggedOut: true }, { message: "با موفقیت از حساب کاربری خارج شدید." });
  clearSessionCookie(res);
  return res;
}
