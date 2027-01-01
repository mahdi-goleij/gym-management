import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/server/session-token";
import { APP_ROUTES, AUTH_ROUTES, ROLE_HOME_ROUTES } from "@/lib/constants/routes";
import type { UserRole } from "@/types";

const DASHBOARD_ROLE_RULES: { prefix: string; role: UserRole }[] = [
  { prefix: "/dashboard/manager", role: "manager" },
  { prefix: "/dashboard/trainer", role: "trainer" },
  { prefix: "/dashboard/athlete", role: "athlete" },
];

function withSecurityHeaders(response: NextResponse, pathname: string) {
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  response.headers.set("x-pathname", pathname);
  return response;
}

/**
 * Next.js 16 Proxy (جایگزین middleware.ts)
 * وظایف:
 * 1) بررسی خوش‌بینانه کوکی سشن امضاشده (HMAC-SHA256)
 * 2) جلوگیری از دسترسی کاربران مهمان به مسیرهای /dashboard/*
 * 3) کنترل دسترسی نقش‌محور (RBAC) بین پنل‌های manager / trainer / athlete
 * 4) هدایت کاربر لاگین‌کرده از /login و /register به داشبورد خودش
 * 5) اعمال هدرهای امنیتی پایه روی پاسخ‌ها
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);

  const isAuthPage = AUTH_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
  const isDashboardRoot = pathname === "/dashboard" || pathname === "/dashboard/";
  const matchedRule = DASHBOARD_ROLE_RULES.find(
    (rule) => pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)
  );

  // ۱. اگر کاربر لاگین‌کرده وارد صفحات ورود/ثبت‌نام شد -> هدایت به داشبورد نقش خودش
  if (isAuthPage && session) {
    const target = ROLE_HOME_ROUTES[session.role];
    return withSecurityHeaders(NextResponse.redirect(new URL(target, request.url)), pathname);
  }

  // ۲. اگر کاربر وارد /dashboard شد
  if (isDashboardRoot) {
    if (!session) {
      const loginUrl = new URL(APP_ROUTES.login, request.url);
      loginUrl.searchParams.set("next", pathname + search);
      return withSecurityHeaders(NextResponse.redirect(loginUrl), pathname);
    }
    return withSecurityHeaders(
      NextResponse.redirect(new URL(ROLE_HOME_ROUTES[session.role], request.url)),
      pathname
    );
  }

  // ۳. محافظت از پنل‌های نقش‌محور
  if (matchedRule) {
    if (!session) {
      const loginUrl = new URL(APP_ROUTES.login, request.url);
      loginUrl.searchParams.set("next", pathname + search);
      return withSecurityHeaders(NextResponse.redirect(loginUrl), pathname);
    }

    if (session.role !== matchedRule.role) {
      // هدایت به داشبورد مجاز خود کاربر با پارامتر اطلاع‌رسانی
      const unauthorizedUrl = new URL(APP_ROUTES.unauthorized, request.url);
      unauthorizedUrl.searchParams.set("required", matchedRule.role);
      return withSecurityHeaders(NextResponse.redirect(unauthorizedUrl), pathname);
    }
  }

  // ۴. افزودن هدر x-pathname برای درخواست‌های بعدی
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  return withSecurityHeaders(
    NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    }),
    pathname
  );
}

export const config = {
  matcher: [
    /*
     * اجرا روی تمام مسیرهای صفحه به جز APIها، فایل‌های استاتیک و تصاویر
     */
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|gif|ico|woff2?|css|js)$).*)",
  ],
};
