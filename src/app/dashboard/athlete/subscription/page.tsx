"use client";

import React, { useState } from "react";
import { CheckCircle2, RefreshCw, Calendar, ShieldCheck } from "lucide-react";
import { useApiQuery } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { SUBSCRIPTION_STATUS_META } from "@/lib/constants";
import { formatCurrency, formatJalaliDate, formatNumberFa } from "@/lib/utils";
import { Badge, Button, Card, EmptyState, PageHeader, PageSkeleton, ProgressBar, useToast } from "@/components/ui";
import type { AthleteDashboardSummary, WorkoutPackage } from "@/types";

export default function AthleteSubscriptionPage() {
  const toast = useToast();
  const summaryQuery = useApiQuery<AthleteDashboardSummary>("/api/dashboard/summary");
  const packagesQuery = useApiQuery<WorkoutPackage[]>("/api/packages");
  const [buyingId, setBuyingId] = useState<string | null>(null);

  if (summaryQuery.isLoading || packagesQuery.isLoading) return <PageSkeleton />;
  const member = summaryQuery.data?.member;
  const activePackages = (packagesQuery.data || []).filter((p) => p.active);

  if (!member) return <EmptyState title="اطلاعات اشتراک یافت نشد" />;
  const subMeta = SUBSCRIPTION_STATUS_META[member.status];

  const handleRenewPackage = async (pkg: WorkoutPackage) => {
    setBuyingId(pkg.id);
    try {
      await apiClient.post(`/api/members/${member.id}/renew`, {
        packageId: pkg.id,
        addedDays: pkg.durationDays,
        amount: pkg.priceAmount,
        method: "درگاه آنلاین",
        markPaid: true,
        description: `تمدید آنلاین پکیج ${pkg.sportName} (${pkg.packageType}) — ${pkg.duration}`,
      });
      toast.success(`پکیج «${pkg.title || pkg.sportName}» با موفقیت فعال و فاکتور صادر شد!`);
      await summaryQuery.refetch();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در تمدید اشتراک.");
    } finally {
      setBuyingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="اشتراک فعلی و تمدید پکیج"
        description="اعتبار اشتراک خود را بررسی کنید و به‌صورت آنلاین پکیج جدید یا تمدید ثبت نمایید."
      />

      <Card variant="gradient" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <Badge variant={subMeta.variant} dot>{subMeta.label}</Badge>
            <h3 className="text-xl font-black text-primary pt-1">{member.packageName}</h3>
            <p className="text-xs text-text-subtle flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              شروع: {formatJalaliDate(member.startDate)} • انقضا: {formatJalaliDate(member.endDate)}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-background/80 border border-border/70 text-center min-w-[140px]">
            <ShieldCheck className="w-6 h-6 text-primary mx-auto mb-1" />
            <span className="block text-2xl font-black text-primary">{formatNumberFa(member.daysRemaining)}</span>
            <span className="block text-[11px] text-text-subtle">روز باقی‌مانده</span>
          </div>
        </div>
        <ProgressBar
          value={member.daysRemaining}
          max={Math.max(member.totalDays, 1)}
          variant={member.status === "ACTIVE" ? "primary" : member.status === "WARNING" ? "warning" : "danger"}
          label="میزان اعتبار باقی‌مانده دوره"
          showPercent
        />
      </Card>

      <div className="space-y-3">
        <h3 className="text-base font-black text-primary">انتخاب و تمدید پکیج‌های موجود</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {activePackages.map((pkg) => (
            <div key={pkg.id} className="card-gradient rounded-3xl p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant="primary">{pkg.packageType}</Badge>
                  <span className="text-xs text-text-subtle">{pkg.duration}</span>
                </div>
                <h4 className="text-lg font-black text-text-body">
                  {pkg.title || `${pkg.sportName} (${pkg.packageType})`}
                </h4>
                <div className="text-2xl font-black text-primary">{formatCurrency(pkg.priceAmount)}</div>
                <ul className="space-y-2 pt-2 border-t border-border/60">
                  {pkg.features.map((feat, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-xs text-text-muted">
                      <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                      {feat}
                    </li>
                  ))}
                </ul>
              </div>

              <Button
                className="w-full"
                isLoading={buyingId === pkg.id}
                onClick={() => handleRenewPackage(pkg)}
                leftIcon={<RefreshCw className="w-4 h-4" />}
              >
                انتخاب و تمدید (شبیه‌ساز پرداخت)
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
