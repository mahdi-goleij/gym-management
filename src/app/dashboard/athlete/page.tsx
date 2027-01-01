"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, UserCheck, Dumbbell, CreditCard, TrendingDown, CalendarDays, ArrowLeft } from "lucide-react";
import { useApiQuery } from "@/hooks";
import { APP_ROUTES, SESSION_STATUS_META, SUBSCRIPTION_STATUS_META } from "@/lib/constants";
import { formatCurrency, formatJalaliDate, formatNumberFa } from "@/lib/utils";
import { Badge, Card, EmptyState, PageSkeleton, ProgressBar, StatCard } from "@/components/ui";
import type { AthleteDashboardSummary } from "@/types";

export default function AthleteDashboardPage() {
  const { data, isLoading, error } = useApiQuery<AthleteDashboardSummary>("/api/dashboard/summary");

  if (isLoading) return <PageSkeleton />;
  if (error || !data || !data.member) {
    return <EmptyState title="خطا در بارگذاری داشبورد ورزشکار" description={error || undefined} />;
  }

  const { member, trainer, activePlan, upcomingSessions, pendingPaymentsTotal, latestWeightKg, weightDeltaKg } = data;
  const subMeta = SUBSCRIPTION_STATUS_META[member.status];

  return (
    <div className="space-y-6">
      <Card variant="gradient" className="space-y-4 neon-glow">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <Badge variant={subMeta.variant} dot className="mb-2">اشتراک {subMeta.label}</Badge>
            <h2 className="text-xl sm:text-2xl font-black text-primary">سلام {member.fullName} 👋</h2>
            <p className="text-xs sm:text-sm text-text-subtle mt-1">{member.packageName}</p>
          </div>
          <Link
            href={APP_ROUTES.athlete.subscription}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-primary text-text-inverse font-black text-xs sm:text-sm hover:bg-primary-hover transition-all shrink-0"
          >
            مدیریت / تمدید اشتراک
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>

        <ProgressBar
          value={member.daysRemaining}
          max={Math.max(member.totalDays, 1)}
          variant={member.status === "ACTIVE" ? "primary" : member.status === "WARNING" ? "warning" : "danger"}
          label={`اعتبار باقی‌مانده: ${formatNumberFa(member.daysRemaining)} روز تا ${formatJalaliDate(member.endDate)}`}
          showPercent
        />
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="مربی من"
          value={trainer?.fullName || "تمرین آزاد"}
          subtext={trainer?.specialty || "بدون مربی اختصاصی"}
          icon={<UserCheck className="w-6 h-6" />}
          accent="primary"
        />
        <StatCard
          label="برنامه تمرینی فعال"
          value={activePlan ? `${formatNumberFa(activePlan.exercises.length)} حرکت` : "ثبت نشده"}
          subtext={activePlan?.title || "منتظر تخصیص مربی"}
          icon={<Dumbbell className="w-6 h-6" />}
          accent="info"
        />
        <StatCard
          label="آخرین وزن ثبت‌شده"
          value={latestWeightKg !== undefined ? `${formatNumberFa(latestWeightKg)} کیلوگرم` : "ثبت نشده"}
          subtext={
            weightDeltaKg !== undefined
              ? `تغییر از شروع: ${weightDeltaKg > 0 ? "+" : ""}${formatNumberFa(weightDeltaKg)} kg`
              : "اولین رکورد را ثبت کنید"
          }
          icon={<TrendingDown className="w-6 h-6" />}
          accent="success"
        />
        <StatCard
          label="فاکتورهای پرداخت‌نشده"
          value={formatCurrency(pendingPaymentsTotal)}
          subtext={pendingPaymentsTotal > 0 ? "نیاز به تسویه" : "حساب شما تسویه است"}
          icon={<CreditCard className="w-6 h-6" />}
          accent={pendingPaymentsTotal > 0 ? "warning" : "success"}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-primary flex items-center gap-2">
              <Dumbbell className="w-5 h-5" /> برنامه تمرینی امروز
            </h3>
            <Link href={APP_ROUTES.athlete.workouts} className="text-xs font-bold text-primary hover:underline">
              مشاهده کامل
            </Link>
          </div>
          {!activePlan ? (
            <EmptyState title="هنوز برنامه‌ای برای شما ثبت نشده" className="py-8" />
          ) : (
            <div className="space-y-2">
              {activePlan.exercises.slice(0, 4).map((ex) => (
                <div key={ex.id} className="flex items-center justify-between p-3.5 rounded-2xl bg-background border border-border/70 text-xs">
                  <span className="font-bold text-text-body">{ex.name}</span>
                  <span className="text-primary font-semibold">{ex.sets} × {ex.reps}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="xl:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-primary flex items-center gap-2">
              <CalendarDays className="w-5 h-5" /> جلسات پیش‌رو
            </h3>
            <Link href={APP_ROUTES.athlete.schedule} className="text-xs font-bold text-primary hover:underline">
              همه جلسات
            </Link>
          </div>
          {upcomingSessions.length === 0 ? (
            <EmptyState title="جلسه رزروشده‌ای ندارید" className="py-8" />
          ) : (
            <div className="space-y-2.5">
              {upcomingSessions.map((ses) => {
                const meta = SESSION_STATUS_META[ses.status];
                return (
                  <div key={ses.id} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-background border border-border/70">
                    <div>
                      <span className="block text-sm font-bold text-text-body">{ses.title}</span>
                      <span className="block text-[11px] text-text-subtle">
                        {formatJalaliDate(ses.date)} — ساعت {ses.startTime} • {ses.trainerName}
                      </span>
                    </div>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Link href={APP_ROUTES.athlete.progress} className="p-4 rounded-2xl bg-surface border border-border hover:border-primary/40 flex items-center justify-between text-sm font-bold text-text-body transition-all">
          <span className="flex items-center gap-2"><TrendingDown className="w-4 h-4 text-success" /> ثبت وزن جدید</span>
          <ArrowLeft className="w-4 h-4 text-primary" />
        </Link>
        <Link href={APP_ROUTES.athlete.payments} className="p-4 rounded-2xl bg-surface border border-border hover:border-primary/40 flex items-center justify-between text-sm font-bold text-text-body transition-all">
          <span className="flex items-center gap-2"><CreditCard className="w-4 h-4 text-primary" /> مشاهده فاکتورها</span>
          <ArrowLeft className="w-4 h-4 text-primary" />
        </Link>
        <Link href={APP_ROUTES.athlete.subscription} className="p-4 rounded-2xl bg-surface border border-border hover:border-primary/40 flex items-center justify-between text-sm font-bold text-text-body transition-all">
          <span className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-accent-cyan" /> ارتقای پکیج</span>
          <ArrowLeft className="w-4 h-4 text-primary" />
        </Link>
      </div>
    </div>
  );
}
