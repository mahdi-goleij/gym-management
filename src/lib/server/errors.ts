import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export class AppError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status = 400, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function jsonSuccess<T>(data: T, options?: { status?: number; message?: string }) {
  return NextResponse.json(
    {
      success: true,
      data,
      ...(options?.message ? { message: options.message } : {}),
    },
    { status: options?.status ?? 200 }
  );
}

export function jsonError(error: string, status = 400, fieldErrors?: Record<string, string>) {
  return NextResponse.json(
    {
      success: false,
      error,
      ...(fieldErrors ? { fieldErrors } : {}),
    },
    { status }
  );
}

export function zodFieldErrors(err: ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "form";
    if (!result[key]) {
      result[key] = issue.message;
    }
  }
  return result;
}

export function handleRouteError(err: unknown) {
  if (err instanceof AppError) {
    return jsonError(err.message, err.status, err.fieldErrors);
  }

  // Handle Prisma known request errors cleanly without leaking schema internals
  if (err && typeof err === "object" && "code" in err) {
    const code = (err as { code?: string; meta?: { target?: unknown } }).code;
    if (code === "P2002") {
      return jsonError("مقدار واردشده تکراری است و قبلاً ثبت شده است.", 409);
    }
    if (code === "P2025") {
      return jsonError("رکورد مورد نظر یافت نشد.", 404);
    }
    if (code === "P2003") {
      return jsonError("به‌دلیل وابستگی اطلاعاتی، انجام این عملیات ممکن نیست.", 409);
    }
  }

  console.error("[API Error]", err);
  return jsonError("خطای داخلی سرور رخ داد. لطفاً دوباره تلاش کنید.", 500);
}
