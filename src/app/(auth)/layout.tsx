import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Dumbbell, ShieldCheck } from "lucide-react";
import { APP_ROUTES } from "@/lib/constants";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-4 lg:p-8 bg-background text-text-body relative overflow-hidden"
      dir="rtl"
    >
      <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-success/10 blur-3xl" />

      <div className="w-full max-w-6xl min-h-[640px] grid grid-cols-1 lg:grid-cols-2 rounded-3xl overflow-hidden card-gradient shadow-2xl relative z-10">
        <div className="p-6 sm:p-10 lg:p-12 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-6">
            <Link href={APP_ROUTES.home} className="inline-flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-2xl bg-primary text-text-inverse flex items-center justify-center shadow-lg shadow-primary/20">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div>
                <span className="block text-sm font-black text-primary">باشگاه مانا</span>
                <span className="block text-[10px] text-text-subtle">سامانه مدیریت باشگاه</span>
              </div>
            </Link>
            <Link
              href={APP_ROUTES.home}
              className="text-xs font-bold text-text-subtle hover:text-primary transition-colors"
            >
              بازگشت به صفحه اصلی
            </Link>
          </div>

          <div className="my-auto">{children}</div>

          <div className="mt-8 pt-4 border-t border-border/70 flex items-center justify-center gap-2 text-xs text-text-subtle">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <span>احراز هویت امن با کوکی HttpOnly امضاشده</span>
          </div>
        </div>

        <div className="relative hidden lg:flex flex-col justify-end p-12 bg-surface-muted overflow-hidden">
          <Image
            src="/login-banner.jpg"
            alt="بنر باشگاه ورزشی مانا"
            fill
            priority
            sizes="(max-width: 1024px) 0vw, 50vw"
            className="object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/55 to-transparent" />

          <div className="relative z-10 space-y-3">
            <span className="px-3.5 py-1.5 rounded-full bg-primary/20 text-primary border border-primary/30 text-xs font-extrabold inline-block">
              ۳ پنل اختصاصی: مدیر • مربی • ورزشکار
            </span>
            <h2 className="text-3xl font-black text-white leading-snug">
              مدیریت هوشمند باشگاه با بالاترین کارایی
            </h2>
            <p className="text-sm text-text-muted leading-relaxed">
              کنترل کامل مالی، ورزشکاران، برنامه‌های تمرینی، جلسات و گزارش‌گیری در یک بستر یکپارچه و مدرن.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
