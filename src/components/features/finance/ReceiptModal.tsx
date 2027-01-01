"use client";

import React from "react";
import { Printer, Dumbbell, History } from "lucide-react";
import { Modal, Button, Badge } from "@/components/ui";
import { PAYMENT_STATUS_META, PAYMENT_TX_TYPE_META } from "@/lib/constants";
import { formatCurrency, formatJalaliDate } from "@/lib/utils";
import type { Payment } from "@/types";

export function ReceiptModal({
  payment,
  onClose,
}: {
  payment: Payment | null;
  onClose: () => void;
}) {
  if (!payment) return null;
  const meta = PAYMENT_STATUS_META[payment.status];

  return (
    <Modal
      isOpen={Boolean(payment)}
      onClose={onClose}
      title={`رسید و جزئیات فاکتور ${payment.invoiceNumber}`}
      subtitle="قابل چاپ و ذخیره به‌صورت PDF"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} className="no-print">
            بستن
          </Button>
          <Button
            onClick={() => window.print()}
            leftIcon={<Printer className="w-4 h-4" />}
            className="no-print"
          >
            چاپ رسید
          </Button>
        </>
      }
    >
      <div className="printable-receipt rounded-2xl border border-border bg-background p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-primary text-text-inverse flex items-center justify-center">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-sm font-black text-primary">باشگاه ورزشی مانا</span>
              <span className="block text-[11px] text-text-subtle">رسید رسمی مالی</span>
            </div>
          </div>
          <Badge variant={meta.variant}>{meta.label}</Badge>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="space-y-1">
            <span className="text-text-subtle block">شماره فاکتور:</span>
            <span className="font-mono font-bold text-text-body">{payment.invoiceNumber}</span>
          </div>
          <div className="space-y-1">
            <span className="text-text-subtle block">تاریخ صدور:</span>
            <span className="font-bold text-text-body">{formatJalaliDate(payment.createdAt)}</span>
          </div>
          <div className="space-y-1">
            <span className="text-text-subtle block">نام پرداخت‌کننده:</span>
            <span className="font-bold text-text-body">{payment.memberName}</span>
          </div>
          <div className="space-y-1">
            <span className="text-text-subtle block">روش پرداخت:</span>
            <span className="font-bold text-text-body">{payment.method}</span>
          </div>
          <div className="space-y-1">
            <span className="text-text-subtle block">دسته‌بندی:</span>
            <span className="font-bold text-text-body">{payment.category}</span>
          </div>
          <div className="space-y-1">
            <span className="text-text-subtle block">تاریخ تسویه:</span>
            <span className="font-bold text-text-body">
              {payment.paidAt ? formatJalaliDate(payment.paidAt) : "تسویه نشده"}
            </span>
          </div>
          {payment.submittedTrackingCode && (
            <div className="space-y-1 col-span-2">
              <span className="text-text-subtle block">کد پیگیری ثبت‌شده:</span>
              <span className="font-mono font-bold text-accent-cyan">{payment.submittedTrackingCode}</span>
            </div>
          )}
        </div>

        {payment.rejectionReason && (
          <div className="text-xs p-3 rounded-xl bg-danger/10 border border-danger/30 text-danger font-semibold">
            {payment.status === "REFUNDED" ? "دلیل استرداد: " : payment.status === "CANCELLED" ? "دلیل لغو: " : "دلیل رد درخواست قبلی: "}
            {payment.rejectionReason}
          </div>
        )}

        {payment.description && (
          <div className="text-xs p-3 rounded-xl bg-surface border border-border/60">
            <span className="text-text-subtle block mb-1">بابت:</span>
            <span className="text-text-body font-semibold">{payment.description}</span>
          </div>
        )}

        <div className="border-t border-border pt-4 space-y-2 text-sm">
          <div className="flex justify-between text-xs text-text-subtle">
            <span>مبلغ کل</span>
            <span className="font-mono">{formatCurrency(payment.amount)}</span>
          </div>
          {payment.discount > 0 && (
            <div className="flex justify-between text-xs text-warning">
              <span>تخفیف</span>
              <span className="font-mono">- {formatCurrency(payment.discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-xs text-success">
            <span>پرداخت‌شده</span>
            <span className="font-mono">{formatCurrency(payment.paidAmount)}</span>
          </div>
          <div className="flex justify-between text-base font-black text-primary pt-2 border-t border-border/60">
            <span>{payment.remainingAmount > 0 ? "مانده قابل پرداخت" : "مبلغ نهایی"}</span>
            <span className="font-mono">
              {formatCurrency(payment.remainingAmount > 0 ? payment.remainingAmount : payment.finalAmount)}
            </span>
          </div>
        </div>

        {payment.transactions && payment.transactions.length > 0 && (
          <div className="border-t border-border pt-4 space-y-2.5 no-print">
            <div className="flex items-center gap-1.5 text-xs font-bold text-text-subtle">
              <History className="w-3.5 h-3.5" />
              تاریخچه دفتر کل تراکنش‌ها (Ledger)
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {payment.transactions.map((tx) => {
                const txMeta = PAYMENT_TX_TYPE_META[tx.type];
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface border border-border/50 text-[11px]"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <Badge variant={txMeta.variant}>{txMeta.label}</Badge>
                        {tx.trackingCode && (
                          <span className="font-mono text-accent-cyan">{tx.trackingCode}</span>
                        )}
                      </div>
                      {tx.note && <p className="text-text-subtle truncate">{tx.note}</p>}
                    </div>
                    <span className="font-mono font-bold text-text-body whitespace-nowrap">
                      {formatCurrency(tx.amount)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
