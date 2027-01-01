"use client";

import React, { useState } from "react";
import { Printer, CreditCard, CheckCircle2, Clock } from "lucide-react";
import { useApiQuery } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { PAYMENT_STATUS_META } from "@/lib/constants";
import { formatCurrency, formatJalaliDate } from "@/lib/utils";
import { Badge, Button, Card, EmptyState, PageHeader, PageSkeleton, StatCard, useToast } from "@/components/ui";
import { ReceiptModal } from "@/components/features/finance/ReceiptModal";
import type { Payment } from "@/types";

export default function AthletePaymentsPage() {
  const toast = useToast();
  const paymentsQuery = useApiQuery<Payment[]>("/api/finance/payments");
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);

  if (paymentsQuery.isLoading) return <PageSkeleton />;
  const payments = paymentsQuery.data || [];
  const totalPaid = payments.filter((p) => p.status === "PAID").reduce((s, p) => s + p.finalAmount, 0);
  const totalPending = payments.filter((p) => p.status === "PENDING" || p.status === "OVERDUE").reduce((s, p) => s + p.finalAmount, 0);

  const handlePayNow = async (payment: Payment) => {
    setPayingId(payment.id);
    try {
      await apiClient.patch(`/api/finance/payments/${payment.id}`, { status: "PAID" });
      toast.success(`فاکتور ${payment.invoiceNumber} با موفقیت پرداخت شد.`);
      await paymentsQuery.refetch();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ثبت پرداخت.");
    } finally {
      setPayingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="فاکتورها و سوابق پرداخت من"
        description="مشاهده پرداختی‌های انجام‌شده، تسویه فاکتورهای باز و چاپ رسید رسمی"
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
            <table className="w-full text-right border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-background/70 border-b border-border text-xs text-text-subtle">
                  <th className="py-3.5 px-4 font-bold">شماره فاکتور</th>
                  <th className="py-3.5 px-4 font-bold">بابت</th>
                  <th className="py-3.5 px-4 font-bold">روش پرداخت</th>
                  <th className="py-3.5 px-4 font-bold">مبلغ نهایی</th>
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
                      <td className="py-3.5 px-4 font-bold text-text-body">{p.description || p.category}</td>
                      <td className="py-3.5 px-4 text-text-subtle">{p.method}</td>
                      <td className="py-3.5 px-4 font-black text-primary">{formatCurrency(p.finalAmount)}</td>
                      <td className="py-3.5 px-4 text-text-subtle">{formatJalaliDate(p.createdAt)}</td>
                      <td className="py-3.5 px-4"><Badge variant={meta.variant}>{meta.label}</Badge></td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-2">
                          {(p.status === "PENDING" || p.status === "OVERDUE") && (
                            <Button size="sm" isLoading={payingId === p.id} onClick={() => handlePayNow(p)}>
                              پرداخت آنلاین
                            </Button>
                          )}
                          <Button size="icon" variant="secondary" onClick={() => setReceiptPayment(p)} title="مشاهده و چاپ رسید">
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

      <ReceiptModal payment={receiptPayment} onClose={() => setReceiptPayment(null)} />
    </div>
  );
}
