"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, RefreshCw, Calendar, ShieldCheck, ArrowLeft } from "lucide-react";
import { useApiQuery } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { APP_ROUTES, SUBSCRIPTION_STATUS_META } from "@/lib/constants";
import { formatCurrency, formatJalaliDate, formatNumberFa } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  PageHeader,
  PageSkeleton,
  ProgressBar,
  useToast,
} from "@/components/ui";
import type { AthleteDashboardSummary, WorkoutPackage } from "@/types";

export default function AthleteSubscriptionPage() {
  const toast = useToast();
  const summaryQuery = useApiQuery<AthleteDashboardSummary>("/api/dashboard/summary");
  const packagesQuery = useApiQuery<WorkoutPackage[]>("/api/packages");

  const [selectedPkg, setSelectedPkg] = useState<WorkoutPackage | null>(null);
  const [trackingCode, setTrackingCode] = useState("");
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (summaryQuery.isLoading || packagesQuery.isLoading) return <PageSkeleton />;
  const member = summaryQuery.data?.member;
  const activePackages = (packagesQuery.data || []).filter((p) => p.active);

  if (!member) return <EmptyState title="اطلاعات اشتراک یافت نشد" />;
  const subMeta = SUBSCRIPTION_STATUS_META[member.status];

  const handleSubmitRenewal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPkg) return;
    setIsSubmitting(true);
    try {
      await apiClient.post(`/api/members/${member.id}/renew`, {
        packageId: selectedPkg.id,
        method: "کارت‌به‌کارت",
        trackingCode: trackingCode.trim() || undefined,
        description: note.trim() || undefined,
      });
      toast.success(
        trackingCode.trim().length >= 4
          ? "درخواست تمدید و کد پیگیری ثبت شد؛ پس از تایید مدیر اشتراک فعال می‌شود."
          : "فاکتور تمدید صادر شد! پس از واریز، کد پیگیری را در صفحه فاکتورها ثبت کنید."
      );
      setSelectedPkg(null);
      setTrackingCode("");
      setNote("");
      await summaryQuery.refetch();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ثبت درخواست تمدید.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="اشتراک فعلی و تمدید پکیج"
        description="اعتبار اشتراک خود را بررسی کنید و درخواست تمدید پکیج جدید ثبت نمایید (فعال‌سازی پس از تایید پرداخت توسط مدیر)."
        actions={
          <Link href={APP_ROUTES.athlete.payments}>
            <Button variant="secondary" leftIcon={<ArrowLeft className="w-4 h-4" />}>
              مشاهده فاکتورها
            </Button>
          </Link>
        }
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
        <h3 className="text-base font-black text-primary">انتخاب و درخواست تمدید پکیج</h3>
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
                onClick={() => setSelectedPkg(pkg)}
                leftIcon={<RefreshCw className="w-4 h-4" />}
              >
                ثبت درخواست تمدید
              </Button>
            </div>
          ))}
        </div>
      </div>

      <Modal
        isOpen={Boolean(selectedPkg)}
        onClose={() => setSelectedPkg(null)}
        title="ثبت درخواست تمدید اشتراک"
        subtitle={selectedPkg ? `${selectedPkg.title || selectedPkg.sportName} — ${formatCurrency(selectedPkg.priceAmount)}` : undefined}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelectedPkg(null)}>انصراف</Button>
            <Button type="submit" form="renew-request-form" isLoading={isSubmitting}>
              ثبت فاکتور تمدید
            </Button>
          </>
        }
      >
        <form id="renew-request-form" onSubmit={handleSubmitRenewal} className="space-y-4">
          <div className="p-3.5 rounded-2xl bg-info/10 border border-info/30 text-xs text-text-body leading-relaxed">
            پس از ثبت این فرم، فاکتور رسمی با مبلغ واقعی پکیج صادر می‌شود. اشتراک شما پس از تایید
            پرداخت توسط مدیر باشگاه به‌صورت خودکار تمدید خواهد شد.
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-text-subtle block">
              کد پیگیری کارت‌به‌کارت (اختیاری — اگر همین حالا واریز کرده‌اید)
            </label>
            <input
              type="text"
              dir="ltr"
              value={trackingCode}
              onChange={(e) => setTrackingCode(e.target.value)}
              placeholder="مثلاً 123456789012"
              className="w-full bg-background border border-border rounded-2xl px-4 py-2.5 text-sm font-mono text-left text-text-body outline-none focus:border-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-text-subtle block">توضیحات (اختیاری)</label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثلاً واریز از کارت به نام ..."
              className="w-full bg-background border border-border rounded-2xl px-4 py-2.5 text-sm text-text-body outline-none focus:border-primary"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
