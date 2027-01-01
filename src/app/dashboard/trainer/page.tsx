"use client";

import React from "react";
import Link from "next/link";
import { Users, ClipboardList, CalendarDays, Wallet, ArrowLeft, Clock } from "lucide-react";
import { useApiQuery } from "@/hooks";
import { APP_ROUTES, SESSION_STATUS_META, SUBSCRIPTION_STATUS_META } from "@/lib/constants";
import { formatCurrency, formatJalaliDate, formatNumberFa } from "@/lib/utils";
import { Avatar, Badge, Card, EmptyState, PageSkeleton, StatCard } from "@/components/ui";
import type { TrainerDashboardSummary } from "@/types";

export default function TrainerDashboardPage() {
  const { data, isLoading, error } = useApiQuery<TrainerDashboardSummary>("/api/dashboard/summary");

  if (isLoading) return <PageSkeleton />;
  if (error || !data) {
    return <EmptyState title="خطا در بارگذاری داشبورد مربی" description={error || undefined} />;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="شاگردان فعال من"
          value={`${formatNumberFa(data.assignedAthletesCount)} نفر`}
          subtext={`رشته تخصصی: ${data.trainer?.specialty || "-"}`}
          icon={<Users className="w-6 h-6" />}
          accent="primary"
        />
        <StatCard
          label="برنامه‌های تمرینی فعال"
          value={`${formatNumberFa(data.activePlansCount)} برنامه`}
          subtext="طراحی و تخصیص‌یافته"
          icon={<ClipboardList className="w-6 h-6" />}
          accent="info"
        />
        <StatCard
          label="جلسات پیش‌رو"
          value={`${formatNumberFa(data.upcomingSessionsCount)} جلسه`}
          subtext="در انتظار برگزاری"
          icon={<CalendarDays className="w-6 h-6" />}
          accent="warning"
        />
        <StatCard
          label="درآمد تسویه‌شده"
          value={formatCurrency(data.monthEarnings)}
          subtext={`معلق: ${formatCurrency(data.pendingPayout)}`}
          icon={<Wallet className="w-6 h-6" />}
          accent="success"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-primary">جلسات پیش‌رو</h3>
            <Link href={APP_ROUTES.trainer.schedule} className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1">
              مدیریت جلسات <ArrowLeft className="w-3.5 h-3.5" />
            </Link>
          </div>
          {data.upcomingSessions.length === 0 ? (
            <EmptyState title="جلسه پیش‌رویی ثبت نشده" className="py-8" />
          ) : (
            <div className="space-y-3">
              {data.upcomingSessions.map((ses) => {
                const meta = SESSION_STATUS_META[ses.status];
                return (
                  <div key={ses.id} className="p-4 rounded-2xl bg-background border border-border flex items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <h4 className="font-bold text-sm text-text-body truncate">{ses.title}</h4>
                      <span className="text-xs text-text-subtle flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-primary" />
                        {formatJalaliDate(ses.date)} — ساعت {ses.startTime}
                        {ses.memberName ? ` • ${ses.memberName}` : ""}
                      </span>
                    </div>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="xl:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-primary">شاگردان اخیر من</h3>
            <Link href={APP_ROUTES.trainer.athletes} className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1">
              همه شاگردان <ArrowLeft className="w-3.5 h-3.5" />
            </Link>
          </div>
          {data.recentAthletes.length === 0 ? (
            <EmptyState title="هنوز شاگردی به شما تخصیص نیافته" className="py-8" />
          ) : (
            <div className="space-y-2.5">
              {data.recentAthletes.map((a) => {
                const meta = SUBSCRIPTION_STATUS_META[a.status];
                return (
                  <div key={a.id} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-background border border-border/70">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={a.fullName} size="sm" />
                      <div className="min-w-0">
                        <span className="block text-sm font-bold text-text-body truncate">{a.fullName}</span>
                        <span className="block text-[11px] text-text-subtle truncate">{a.packageName}</span>
                      </div>
                    </div>
                    <Badge variant={meta.variant}>{formatNumberFa(a.daysRemaining)} روز</Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
