import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import type { SessionPayload, User, UserRole } from "@/types";
import { prisma } from "./prisma";
import { isSecureCookie } from "./env";
import {
  createSessionToken,
  generateSessionId,
  hashOpaqueToken,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  verifySessionToken,
} from "./session-token";
import { jsonError } from "./errors";

export function sanitizeDbUser(user: {
  id: string;
  fullName: string;
  phone: string;
  role: string;
  avatarColor: string | null;
  phoneVerifiedAt: Date | null;
  createdAt: string;
  trainer?: { id: string } | null;
  member?: { id: string } | null;
}): User {
  return {
    id: user.id,
    fullName: user.fullName,
    phone: user.phone,
    role: user.role as UserRole,
    avatarColor: user.avatarColor ?? undefined,
    trainerId: user.trainer?.id ?? undefined,
    memberId: user.member?.id ?? undefined,
    phoneVerifiedAt: user.phoneVerifiedAt?.toISOString() ?? undefined,
    createdAt: user.createdAt,
  };
}

/**
 * ایجاد سشن واقعی داخل دیتابیس و تولید کوکی امضاشده
 */
export async function createDbSession(
  user: { id: string; role: string; phone: string; fullName: string; trainerId?: string; memberId?: string },
  req?: NextRequest
): Promise<{ token: string; sessionId: string; expiresAt: Date }> {
  const sessionId = generateSessionId();
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
  const token = createSessionToken({
    sid: sessionId,
    userId: user.id,
    role: user.role as UserRole,
    phone: user.phone,
    fullName: user.fullName,
    trainerId: user.trainerId,
    memberId: user.memberId,
  });

  const tokenHash = hashOpaqueToken(token);
  const userAgent = req?.headers.get("user-agent")?.slice(0, 255) ?? undefined;
  const ipAddress =
    req?.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req?.headers.get("x-real-ip") ||
    undefined;

  await prisma.session.create({
    data: {
      id: sessionId,
      tokenHash,
      userId: user.id,
      role: user.role,
      expiresAt,
      userAgent,
      ipAddress,
    },
  });

  return { token, sessionId, expiresAt };
}

export function attachSessionCookie(response: NextResponse, token: string) {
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
 * ابطال سشن فعلی در دیتابیس
 */
export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return;
  const tokenHash = hashOpaqueToken(token);
  await prisma.session.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

/**
 * ابطال تمام سشن‌های فعال یک کاربر (مثلاً هنگام تغییر رمز عبور)
 */
export async function revokeAllUserSessions(userId: string): Promise<void> {
  await prisma.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

/**
 * اعتبارسنجی قطعی سشن از داخل دیتابیس (بررسی امضا، ابطال، انقضا و نقش تازه کاربر)
 */
export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const verified = verifySessionToken(token);
  if (!verified) return null;

  const tokenHash = hashOpaqueToken(token);
  const dbSession = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          trainer: { select: { id: true } },
          member: { select: { id: true } },
        },
      },
    },
  });

  if (!dbSession) return null;
  if (dbSession.revokedAt !== null) return null;
  if (dbSession.expiresAt <= new Date()) return null;
  if (dbSession.id !== verified.sid || dbSession.userId !== verified.userId) return null;

  return {
    sid: dbSession.id,
    userId: dbSession.user.id,
    role: dbSession.user.role as UserRole,
    phone: dbSession.user.phone,
    fullName: dbSession.user.fullName,
    trainerId: dbSession.user.trainer?.id ?? undefined,
    memberId: dbSession.user.member?.id ?? undefined,
    exp: Math.floor(dbSession.expiresAt.getTime() / 1000),
  };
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
