import crypto from "crypto";
import type { SessionPayload } from "@/types";
import { getSessionSecret } from "./env";

export const SESSION_COOKIE_NAME = "mana_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 روز

function toBase64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64Url(input: string): Buffer {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(input.length / 4) * 4, "=");
  return Buffer.from(padded, "base64");
}

function sign(data: string): string {
  return toBase64Url(crypto.createHmac("sha256", getSessionSecret()).update(data).digest());
}

export function hashOpaqueToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function hashOtpCode(phone: string, purpose: string, code: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(`otp:${purpose}:${phone}:${code}`)
    .digest("hex");
}

export function generateOtpCode(): string {
  const num = crypto.randomInt(10000, 100000);
  return String(num);
}

export function generateSessionId(): string {
  return `ses_${crypto.randomBytes(18).toString("base64url")}`;
}

/**
 * تولید توکن سشن امضاشده با HMAC-SHA256
 * شناسه سشن (`sid`) و هش کامل توکن در جدول Session دیتابیس نگهداری می‌شوند.
 */
export function createSessionToken(payload: Omit<SessionPayload, "exp">): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = toBase64Url(JSON.stringify(fullPayload));
  const signature = sign(encoded);
  return `${encoded}.${signature}`;
}

/**
 * اعتبارسنجی امضا و تاریخ انقضای توکن سشن (بررسی خوش‌بینانه برای Next.js 16 proxy.ts)
 * اعتبارسنجی قطعی داخل Route Handlerها و Layoutها از جدول Session دیتابیس انجام می‌شود.
 */
export function verifySessionToken(token?: string | null): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  try {
    const expectedSig = sign(encoded);
    const a = Buffer.from(providedSig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const parsed = JSON.parse(fromBase64Url(encoded).toString("utf8")) as SessionPayload;
    if (!parsed.sid || !parsed.userId || !parsed.role || !parsed.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}
