import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { SessionPayload, StoredUser, User, UserRole } from "@/types";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  verifySessionToken,
} from "./session-token";
import { jsonError } from "./errors";

export function sanitizeUser(user: StoredUser): User {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

function isSecureCookie(): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  return false; // برای اجرا روی http://localhost بدون نیاز به SSL؛ در دیپلوی HTTPS مقدار COOKIE_SECURE=true بگذارید
}

export function attachSessionCookie(response: NextResponse, user: Pick<User, "id" | "role" | "phone" | "fullName">) {
  const token = createSessionToken({
    userId: user.id,
    role: user.role,
    phone: user.phone,
    fullName: user.fullName,
  });

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(),
    path: "/",
    maxAge: 0,
  });
}

/**
 * کنترل احراز هویت و نقش در داخل Route Handlers (Defense in Depth)
 */
export async function requireRole(
  allowedRoles?: UserRole[]
): Promise<{ session: SessionPayload; errorResponse?: never } | { session?: never; errorResponse: NextResponse }> {
  const session = await getServerSession();
  if (!session) {
    return { errorResponse: jsonError("برای انجام این عملیات ابتدا وارد حساب کاربری شوید.", 401) };
  }
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return { errorResponse: jsonError("شما دسترسی لازم برای این بخش را ندارید.", 403) };
  }
  return { session };
}
