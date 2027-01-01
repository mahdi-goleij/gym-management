"use client";

import React, { useState } from "react";
import { Printer, CreditCard, CheckCircle2, Clock, Send } from "lucide-react";
import { useApiQuery } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { PAYMENT_STATUS_META } from "@/lib/constants";
import { formatCurrency, formatJalaliDate, todayIso } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  PageHeader,
  PageSkeleton,
  StatCard,
  useToast,
} from "@/components/ui";
import { ReceiptModal } from "@/components/features/finance/ReceiptModal";
import type { Payment } from "@/types";

export default function AthletePaymentsPage() {
  const toast = useToast();
  const paymentsQuery = useApiQuery<Payment[]>("/api/finance/payments");
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);
  const [submitTarget, setSubmitTarget] = useState<Payment | null>(null);
  const [trackingCode, setTrackingCode] = useState("");
  const [method, setMethod] = useState<"کارت‌به‌کارت" | "کارت‌خوان" | "نقدی">("کارت‌به‌کارت");
  const [paidDate, setPaidDate] = useState(todayIso());
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (paymentsQuery.isLoading) return <PageSkeleton />;
  const payments = paymentsQuery.data || [];

  const totalPaid = payments
    .filter((p) => p.status !== "REFUNDED" && p.status !== "CANCELLED")
    .reduce((s, p) => s + p.paidAmount, 0);
  const totalPending = payments
    .filter((p) => p.status === "PENDING" || p.status === "OVERDUE" || p.status === "AWAITING_APPROVAL")
    .reduce((s, p) => s + p.remainingAmount, 0);

  const openSubmitModal = (payment: Payment) => {
    setSubmitTarget(payment);
    setTrackingCode("");
    setMethod("کارت‌به‌کارت");
    setPaidDate(todayIso());
    setNote("");
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitTarget) return;
    if (trackingCode.trim().length < 4) {
      toast.error("کد پیگیری باید حداقل ۴ کاراکتر باشد.");
      return;
    }

    setIsSubmitting(true);
    try {
      await apiClient.post(`/api/finance/payments/${submitTarget.id}/submit`, {
        trackingCode: trackingCode.trim(),
        method,
        paidDate,
        note: note.trim() || undefined,
      });
      toast.success("اطلاعات پرداخت ارسال شد و در انتظار تایید مدیر قرار گرفت.");
      setSubmitTarget(null);
      await paymentsQuery.refetch();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ثبت اطلاعات پرداخت.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="فاکتورها و سوابق پرداخت من"
        description="مشاهده پرداختی‌ها، ارسال کد پیگیری پرداخت جهت تایید مدیر و چاپ رسید رسمی"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="کل پرداخت‌شده" value={formatCurrency(totalPaid)} icon={<CheckCircle2 className="w-6 h-6" />} accent="success" />
        <StatCard label="مانده قابل پرداخت" value={formatCurrency(totalPending)} icon={<Clock className="w-6 h-6" />} accent={totalPending > 0 ? "warning" : "primary"} />
        <StatCard label="تعداد فاکتورها" value={`${payments.length.toLocaleString("fa-IR")} فاکتور`} icon={<CreditCard className="w-6 h-6" />} accent="info" />
      </div>

      <Card>
        {payments.length === 0 ? (
          <EmptyState title="فاکتوری برای شما ثبت نشده است" />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border/60">
            <table className="w-full text-right border-collapse min-w-[780px]">
              <thead>
                <tr className="bg-background/70 border-b border-border text-xs text-text-subtle">
                  <th className="py-3.5 px-4 font-bold">شماره فاکتور</th>
                  <th className="py-3.5 px-4 font-bold">بابت</th>
                  <th className="py-3.5 px-4 font-bold">مبلغ نهایی</th>
                  <th className="py-3.5 px-4 font-bold">مانده</th>
                  <th className="py-3.5 px-4 font-bold">تاریخ</th>
                  <th className="py-3.5 px-4 font-bold">وضعیت</th>
                  <th className="py-3.5 px-4 font-bold text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50 text-xs sm:text-sm">
                {payments.map((p) => {
                  const meta = PAYMENT_STATUS_META[p.status];
                  return (
                    <tr key={p.id} className="hover:bg-background/40 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-accent-cyan text-xs">{p.invoiceNumber}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-text-body block">{p.description || p.category}</span>
                        {p.rejectionReason && (p.status === "PENDING" || p.status === "OVERDUE") && (
                          <span className="text-[11px] text-danger block mt-0.5">
                            رد شده: {p.rejectionReason}
                          </span>
                        )}
                        {p.status === "AWAITING_APPROVAL" && p.submittedTrackingCode && (
                          <span className="text-[11px] text-accent-cyan font-mono block mt-0.5">
                            کد پیگیری: {p.submittedTrackingCode}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-black text-primary">{formatCurrency(p.finalAmount)}</td>
                      <td className="py-3.5 px-4 text-xs text-warning font-bold">
                        {p.remainingAmount > 0 ? formatCurrency(p.remainingAmount) : "۰"}
                      </td>
                      <td className="py-3.5 px-4 text-text-subtle">{formatJalaliDate(p.createdAt)}</td>
                      <td className="py-3.5 px-4"><Badge variant={meta.variant}>{meta.label}</Badge></td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-2">
                          {(p.status === "PENDING" || p.status === "OVERDUE") && (
                            <Button
                              size="sm"
                              onClick={() => openSubmitModal(p)}
                              leftIcon={<Send className="w-3.5 h-3.5" />}
                            >
                              ثبت پرداخت
                            </Button>
                          )}
                          <Button size="icon" variant="secondary" onClick={() => setReceiptPayment(p)} title="مشاهده جزئیات و چاپ رسید">
                            <Printer className="w-4 h-4 text-accent-cyan" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        isOpen={Boolean(submitTarget)}
        onClose={() => setSubmitTarget(null)}
        title={`ثبت اطلاعات پرداخت — ${submitTarget?.invoiceNumber || ""}`}
        subtitle={submitTarget ? `مانده قابل پرداخت: ${formatCurrency(submitTarget.remainingAmount)}` : undefined}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSubmitTarget(null)}>انصراف</Button>
            <Button type="submit" form="submit-payment-form" isLoading={isSubmitting}>
              ارسال برای تایید مدیر
            </Button>
          </>
        }
      >
        <form id="submit-payment-form" onSubmit={handleSubmitProof} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-text-subtle block">روش پرداخت</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as "کارت‌به‌کارت" | "کارت‌خوان" | "نقدی")}
              className="w-full bg-background border border-border rounded-2xl px-4 py-2.5 text-sm text-text-body outline-none focus:border-primary"
            >
              <option value="کارت‌به‌کارت">کارت‌به‌کارت</option>
              <option value="کارت‌خوان">کارت‌خوان (پذیرش)</option>
              <option value="نقدی">پرداخت نقدی</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-text-subtle block">کد پیگیری / شماره مرجع</label>
            <input
              type="text"
              dir="ltr"
              required
              value={trackingCode}
              onChange={(e) => setTrackingCode(e.target.value)}
              placeholder="مثلاً 123456789012"
              className="w-full bg-background border border-border rounded-2xl px-4 py-2.5 text-sm font-mono text-left text-text-body outline-none focus:border-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-text-subtle block">تاریخ پرداخت</label>
            <input
              type="date"
              dir="ltr"
              required
              value={paidDate}
              onChange={(e) => setPaidDate(e.target.value)}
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

      <ReceiptModal payment={receiptPayment} onClose={() => setReceiptPayment(null)} />
    </div>
  );
}
