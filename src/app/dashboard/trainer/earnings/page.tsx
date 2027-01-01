"use client";

import React from "react";
import { Wallet, Clock, CheckCircle2 } from "lucide-react";
import { useApiQuery } from "@/hooks";
import { formatCurrency, formatJalaliDate, formatNumberFa } from "@/lib/utils";
import { Badge, Card, EmptyState, PageHeader, PageSkeleton, StatCard } from "@/components/ui";
import type { TrainerPayout } from "@/types";

export default function TrainerEarningsPage() {
  const { data, isLoading } = useApiQuery<TrainerPayout[]>("/api/finance/payouts");

  if (isLoading) return <PageSkeleton />;
  const payouts = data || [];
  const totalPaid = payouts.filter((p) => p.status === "PAID").reduce((s, p) => s + p.totalAmount, 0);
  const totalPending = payouts.filter((p) => p.status === "PENDING").reduce((s, p) => s + p.totalAmount, 0);
  const totalSessions = payouts.reduce((s, p) => s + p.sessionsCount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="درآمد، پورسانت و تسویه‌حساب‌ها"
        description="گزارش شفاف تمام دریافتی‌ها و مبالغ در انتظار پرداخت از باشگاه"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="کل مبلغ پرداخت‌شده"
          value={formatCurrency(totalPaid)}
          icon={<CheckCircle2 className="w-6 h-6" />}
          accent="success"
        />
        <StatCard
          label="در انتظار تسویه"
          value={formatCurrency(totalPending)}
          icon={<Clock className="w-6 h-6" />}
          accent="warning"
        />
        <StatCard
          label="مجموع جلسات ثبت‌شده"
          value={`${formatNumberFa(totalSessions)} جلسه`}
          icon={<Wallet className="w-6 h-6" />}
          accent="primary"
        />
      </div>

      <Card>
        {payouts.length === 0 ? (
          <EmptyState title="هنوز رکورد تسویه‌حسابی ثبت نشده است" />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border/60">
            <table className="w-full text-right border-collapse min-w-[680px]">
              <thead>
                <tr className="bg-background/70 border-b border-border text-xs text-text-subtle">
                  <th className="py-3.5 px-4 font-bold">دوره</th>
                  <th className="py-3.5 px-4 font-bold">تعداد جلسات</th>
                  <th className="py-3.5 px-4 font-bold">حقوق پایه</th>
                  <th className="py-3.5 px-4 font-bold">پورسانت</th>
                  <th className="py-3.5 px-4 font-bold">پاداش</th>
                  <th className="py-3.5 px-4 font-bold">جمع کل</th>
                  <th className="py-3.5 px-4 font-bold">تاریخ پرداخت</th>
                  <th className="py-3.5 px-4 font-bold">وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50 text-xs sm:text-sm">
                {payouts.map((po) => (
                  <tr key={po.id} className="hover:bg-background/40 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-text-body">{po.periodLabel}</td>
                    <td className="py-3.5 px-4">{formatNumberFa(po.sessionsCount)} جلسه</td>
                    <td className="py-3.5 px-4 text-text-subtle">{formatCurrency(po.baseAmount)}</td>
                    <td className="py-3.5 px-4 text-text-subtle">{formatCurrency(po.commissionAmount)}</td>
                    <td className="py-3.5 px-4 text-text-subtle">{formatCurrency(po.bonus)}</td>
                    <td className="py-3.5 px-4 font-black text-primary">{formatCurrency(po.totalAmount)}</td>
                    <td className="py-3.5 px-4 text-text-subtle">{po.paidAt ? formatJalaliDate(po.paidAt) : "-"}</td>
                    <td className="py-3.5 px-4">
                      <Badge variant={po.status === "PAID" ? "success" : "warning"}>
                        {po.status === "PAID" ? "پرداخت‌شده" : "در انتظار"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
