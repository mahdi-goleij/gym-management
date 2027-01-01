"use client";

import React from "react";
import { Printer, Dumbbell } from "lucide-react";
import { Modal, Button, Badge } from "@/components/ui";
import { PAYMENT_STATUS_META } from "@/lib/constants";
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
      title={`رسید فاکتور ${payment.invoiceNumber}`}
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
              <span className="block text-[11px] text-text-subtle">رسید رسمی پرداخت</span>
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
            <span className="text-text-subtle block">تاریخ پرداخت:</span>
            <span className="font-bold text-text-body">
              {payment.paidAt ? formatJalaliDate(payment.paidAt) : "پرداخت نشده"}
            </span>
          </div>
        </div>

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
          <div className="flex justify-between text-base font-black text-primary pt-2 border-t border-border/60">
            <span>مبلغ قابل پرداخت</span>
            <span className="font-mono">{formatCurrency(payment.finalAmount)}</span>
          </div>
        </div>
      </div>
    </Modal>
  );
}
