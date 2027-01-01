"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Phone,
  Lock,
  Shield,
  Users,
  Dumbbell,
  RefreshCw,
  LogIn,
} from "lucide-react";
import { loginSchema, otpRequestSchema, otpVerifySchema, type LoginInput } from "@/lib/validators";
import { APP_ROUTES, DEMO_ACCOUNTS } from "@/lib/constants";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { formatTimer } from "@/lib/utils";
import { Button, Tabs, useToast } from "@/components/ui";
import { FormInput, OtpInput } from "@/components/forms";
import type { User } from "@/types";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const nextUrl = searchParams.get("next");

  const [mode, setMode] = useState<"password" | "otp">("password");
  const [otpStep, setOtpStep] = useState<"phone" | "code">("phone");
  const [otpPhone, setOtpPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpError, setOtpError] = useState("");
  const [timer, setTimer] = useState(120);
  const [isOtpLoading, setIsOtpLoading] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { phone: "", password: "" },
  });

  useEffect(() => {
    if (otpStep !== "code" || timer <= 0) return;
    const id = setInterval(() => {
      setTimer((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [otpStep, timer]);

  const navigateAfterLogin = (redirectTo: string) => {
    const safeNext =
      nextUrl && nextUrl.startsWith("/dashboard") ? nextUrl : redirectTo;
    router.replace(safeNext);
    router.refresh();
  };

  const onSubmitPassword = async (values: LoginInput) => {
    try {
      const data = await apiClient.post<{ user: User; redirectTo: string }>(
        "/api/auth/login",
        values
      );
      toast.success(`خوش آمدید، ${data.user.fullName}`);
      navigateAfterLogin(data.redirectTo);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.fieldErrors?.phone) setError("phone", { message: err.fieldErrors.phone });
        if (err.fieldErrors?.password) setError("password", { message: err.fieldErrors.password });
        toast.error(err.message);
      } else {
        toast.error("خطایی در ورود رخ داد.");
      }
    }
  };

  const handleQuickDemoLogin = async (account: (typeof DEMO_ACCOUNTS)[number]) => {
    setDemoLoadingRole(account.role);
    try {
      const data = await apiClient.post<{ user: User; redirectTo: string }>("/api/auth/login", {
        phone: account.phone,
        password: account.password,
      });
      toast.success(`ورود دمو به پنل ${account.label}`);
      router.replace(data.redirectTo);
      router.refresh();
    } catch {
      toast.error("خطا در ورود دمو.");
    } finally {
      setDemoLoadingRole(null);
    }
  };

  const handleSendOtp = () => {
    setOtpError("");
    const parsed = otpRequestSchema.safeParse({ phone: otpPhone });
    if (!parsed.success) {
      setOtpError(parsed.error.issues[0]?.message || "شماره همراه نامعتبر است.");
      return;
    }
    setOtpPhone(parsed.data.phone);
    setOtpStep("code");
    setTimer(120);
    setOtpCode("");
    toast.info("کد تایید دمو ارسال شد: 12345");
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError("");
    const parsed = otpVerifySchema.safeParse({ phone: otpPhone, code: otpCode });
    if (!parsed.success) {
      setOtpError(parsed.error.issues[0]?.message || "کد ۵ رقمی را کامل وارد کنید.");
      return;
    }
    setIsOtpLoading(true);
    try {
      const data = await apiClient.post<{ user: User; redirectTo: string }>("/api/auth/login", {
        mode: "otp",
        phone: parsed.data.phone,
        code: parsed.data.code,
      });
      toast.success(`خوش آمدید، ${data.user.fullName}`);
      navigateAfterLogin(data.redirectTo);
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : "خطا در تایید کد.";
      setOtpError(msg);
      toast.error(msg);
    } finally {
      setIsOtpLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center sm:text-right">
        <h1 className="text-2xl font-black text-primary">ورود به حساب کاربری</h1>
        <p className="text-xs sm:text-sm text-text-subtle">
          برای دسترسی به پنل مدیریت، مربی یا ورزشکار وارد شوید.
        </p>
      </div>

      <Tabs
        activeTab={mode}
        onChange={(tab) => {
          setMode(tab);
          setOtpError("");
        }}
        items={[
          { id: "password", label: "رمز عبور", icon: <Lock className="w-4 h-4" /> },
          { id: "otp", label: "کد یکبارمصرف (دمو)", icon: <Phone className="w-4 h-4" /> },
        ]}
      />

      {mode === "password" ? (
        <form onSubmit={handleSubmit(onSubmitPassword)} className="space-y-4" noValidate>
          <FormInput
            control={control}
            name="phone"
            label="شماره همراه"
            placeholder="09120000001"
            dir="ltr"
            className="text-left font-mono"
            digitsOnly
            maxDigits={11}
            startIcon={<Phone className="w-4 h-4" />}
          />
          <FormInput
            control={control}
            name="password"
            label="رمز عبور"
            type="password"
            placeholder="••••••"
            dir="ltr"
            className="text-left"
            startIcon={<Lock className="w-4 h-4" />}
          />
          <Button
            type="submit"
            size="lg"
            className="w-full mt-2"
            isLoading={isSubmitting}
            leftIcon={<LogIn className="w-4 h-4" />}
          >
            ورود به سامانه
          </Button>
        </form>
      ) : otpStep === "phone" ? (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-text-subtle block">شماره همراه ثبت‌شده</label>
            <input
              type="tel"
              dir="ltr"
              placeholder="09120000001"
              value={otpPhone}
              onChange={(e) => {
                setOtpPhone(e.target.value);
                if (otpError) setOtpError("");
              }}
              className="w-full bg-background text-text-body text-left font-mono text-sm rounded-2xl border border-border px-4 py-3 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            {otpError && <p className="text-[11px] font-bold text-danger">{otpError}</p>}
          </div>
          <Button size="lg" className="w-full" onClick={handleSendOtp}>
            دریافت کد تایید دمو
          </Button>
        </div>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div className="p-3 rounded-2xl bg-warning/10 border border-warning/30 text-warning text-xs text-center font-bold">
            شبیه‌ساز پیامک: کد تایید دمو <span className="font-mono text-primary mx-1">12345</span>
          </div>
          <div className="flex items-center justify-between text-xs text-text-subtle">
            <span>ارسال‌شده به <strong className="font-mono text-primary">{otpPhone}</strong></span>
            <button
              type="button"
              onClick={() => setOtpStep("phone")}
              className="text-primary font-bold hover:underline cursor-pointer"
            >
              ویرایش شماره
            </button>
          </div>
          <OtpInput value={otpCode} onChange={setOtpCode} length={5} error={otpError} />
          <div className="text-center text-xs text-text-subtle">
            {timer > 0 ? (
              <span className="font-mono">ارسال مجدد تا {formatTimer(timer)}</span>
            ) : (
              <button
                type="button"
                onClick={handleSendOtp}
                className="inline-flex items-center gap-1 text-primary font-bold hover:underline cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                ارسال مجدد کد
              </button>
            )}
          </div>
          <Button type="submit" size="lg" className="w-full" isLoading={isOtpLoading}>
            تایید و ورود
          </Button>
        </form>
      )}

      <div className="p-4 rounded-2xl bg-surface-muted/70 border border-border/80 space-y-3">
        <span className="block text-[11px] font-bold text-text-subtle">
          ورود سریع دمو (برای بررسی هر ۳ پنل با یک کلیک):
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((acc) => {
            const Icon = acc.role === "manager" ? Shield : acc.role === "trainer" ? Users : Dumbbell;
            return (
              <Button
                key={acc.role}
                variant="secondary"
                size="sm"
                className="justify-center"
                isLoading={demoLoadingRole === acc.role}
                disabled={demoLoadingRole !== null}
                onClick={() => handleQuickDemoLogin(acc)}
                leftIcon={<Icon className="w-3.5 h-3.5 text-primary" />}
              >
                {acc.label.split(" ")[0]}
              </Button>
            );
          })}
        </div>
      </div>

      <p className="text-center text-xs text-text-subtle">
        حساب کاربری ندارید؟{" "}
        <Link href={APP_ROUTES.register} className="text-primary font-black hover:underline">
          ثبت‌نام ورزشکار جدید
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface-card/40" />}>
      <LoginFormContent />
    </Suspense>
  );
}
