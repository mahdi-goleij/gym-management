"use client";

import React from "react";
import Link from "next/link";
import {
  Users,
  TrendingUp,
  Clock,
  Dumbbell,
  ArrowLeft,
  CreditCard,
  AlertTriangle,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { useApiQuery } from "@/hooks";
import { APP_ROUTES, PAYMENT_STATUS_META, SUBSCRIPTION_STATUS_META } from "@/lib/constants";
import { formatCompactCurrency, formatCurrency, formatJalaliDate, formatNumberFa, formatPercent } from "@/lib/utils";
import { Badge, Card, EmptyState, PageSkeleton, StatCard } from "@/components/ui";
import type { ManagerDashboardSummary } from "@/types";

export default function ManagerDashboardPage() {
  const { data, isLoading, error } = useApiQuery<ManagerDashboardSummary>("/api/dashboard/summary");

  if (isLoading) return <PageSkeleton />;
  if (error || !data) {
    return (
      <EmptyState
        title="خطا در دریافت اطلاعات داشبورد"
        description={error || "لطفاً صفحه را مجدداً بارگذاری کنید."}
      />
    );
  }

  const { stats, expiringMembers, recentPayments, revenueSeries, totalDebtAmount } = data;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="ورزشکاران فعال"
          value={`${formatNumberFa(stats.activeAthletesCount)} نفر`}
          subtext={`از مجموع ${formatNumberFa(data.totalMembersCount)} عضو ثبت‌شده`}
          icon={<Users className="w-6 h-6" />}
          accent="success"
        />
        <StatCard
          label="درآمد ماه جاری"
          value={formatCurrency(stats.currentMonthRevenue)}
          subtext="پرداخت‌های تاییدشده"
          trend={{
            value: formatPercent(stats.revenueGrowthPercent),
            positive: stats.revenueGrowthPercent >= 0,
          }}
          icon={<TrendingUp className="w-6 h-6" />}
          accent="primary"
        />
        <StatCard
          label="در آستانه اتمام / منقضی"
          value={`${formatNumberFa(stats.expiringSubscriptionsCount)} نفر`}
          subtext={`مطالبات باز: ${formatCurrency(totalDebtAmount)}`}
          icon={<Clock className="w-6 h-6" />}
          accent="warning"
        />
        <StatCard
          label="مربیان فعال"
          value={`${formatNumberFa(stats.activeCoachesCount)} نفر`}
          subtext="آماده پذیرش شاگرد"
          icon={<Dumbbell className="w-6 h-6" />}
          accent="info"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-7 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-black text-primary">روند درآمد و هزینه ۶ ماه اخیر</h3>
              <p className="text-xs text-text-subtle mt-0.5">مقایسه دریافتی‌ها با تسویه‌حساب مربیان</p>
            </div>
            <Link
              href={APP_ROUTES.manager.finance}
              className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
            >
              گزارش کامل مالی
              <ArrowLeft className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueSeries} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3f4454" vertical={false} />
                <XAxis dataKey="month" stroke="#8da963" fontSize={12} />
                <YAxis
                  stroke="#8da963"
                  fontSize={11}
                  tickFormatter={(v) => formatCompactCurrency(Number(v))}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1d2028",
                    borderColor: "#3f4454",
                    borderRadius: "14px",
                    color: "#eef4e5",
                    direction: "rtl",
                  }}
                  formatter={(value) => formatCurrency(Number(value ?? 0))}
                />
                <Bar dataKey="revenue" name="درآمد" fill="#b4fe6e" radius={[8, 8, 0, 0]} />
                <Bar dataKey="expenses" name="هزینه / تسویه" fill="#38bdf8" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="xl:col-span-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-warning" />
              <h3 className="text-base font-black text-text-body">هشدار اتمام اشتراک</h3>
            </div>
            <Link
              href={APP_ROUTES.manager.members}
              className="text-xs font-bold text-primary hover:underline"
            >
              همه اعضا
            </Link>
          </div>

          {expiringMembers.length === 0 ? (
            <EmptyState
              title="همه اشتراک‌ها معتبر هستند"
              description="در حال حاضر هیچ اشتراکی در آستانه اتمام نیست."
              className="py-8"
            />
          ) : (
            <div className="space-y-2.5">
              {expiringMembers.map((member) => {
                const statusMeta = SUBSCRIPTION_STATUS_META[member.status];
                return (
                  <Link
                    key={member.id}
                    href={APP_ROUTES.manager.memberEdit(member.id)}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-background border border-border/70 hover:border-primary/40 transition-all"
                  >
                    <div className="min-w-0">
                      <span className="block text-sm font-bold text-text-body truncate">
                        {member.fullName}
                      </span>
                      <span className="block text-[11px] text-text-subtle truncate">
                        {member.packageName}
                      </span>
                    </div>
                    <Badge variant={statusMeta.variant}>
                      {member.daysRemaining > 0
                        ? `${formatNumberFa(member.daysRemaining)} روز`
                        : "منقضی"}
                    </Badge>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-primary" />
            <h3 className="text-base font-black text-primary">آخرین تراکنش‌های مالی</h3>
          </div>
          <Link
            href={APP_ROUTES.manager.finance}
            className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
          >
            مدیریت تراکنش‌ها
            <ArrowLeft className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-border/60">
          <table className="w-full text-right border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-background/70 border-b border-border text-xs text-text-subtle">
                <th className="py-3.5 px-4 font-bold">شماره فاکتور</th>
                <th className="py-3.5 px-4 font-bold">پرداخت‌کننده</th>
                <th className="py-3.5 px-4 font-bold">دسته‌بندی</th>
                <th className="py-3.5 px-4 font-bold">مبلغ نهایی</th>
                <th className="py-3.5 px-4 font-bold">تاریخ</th>
                <th className="py-3.5 px-4 font-bold">وضعیت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50 text-xs sm:text-sm">
              {recentPayments.map((payment) => {
                const meta = PAYMENT_STATUS_META[payment.status];
                return (
                  <tr key={payment.id} className="hover:bg-background/40 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-accent-cyan">{payment.invoiceNumber}</td>
                    <td className="py-3.5 px-4 font-bold text-text-body">{payment.memberName}</td>
                    <td className="py-3.5 px-4 text-text-subtle">{payment.category}</td>
                    <td className="py-3.5 px-4 font-bold text-primary">
                      {formatCurrency(payment.finalAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-text-subtle">
                      {formatJalaliDate(payment.createdAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
