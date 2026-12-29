"use client";

import React from "react";
import { X, RefreshCw, Phone, CreditCard, Calendar, UserCheck } from "lucide-react";
import { Member } from "@/types/manager";

interface ManageMemberModalProps {
  isOpen: boolean;
  member: Member | null;
  onClose: () => void;
  onRenewSubscription: (memberId: string, addedDays: number) => void;
}

export default function ManageMemberModal({
  isOpen,
  member,
  onClose,
  onRenewSubscription,
}: ManageMemberModalProps) {
  if (!isOpen || !member) return null;

  const getPackageDurationDays = (packageName?: string) => {
    if (!packageName) return 30;
    const normalized = packageName.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
    const numMatch = normalized.match(/\d+/);
    const num = numMatch ? parseInt(numMatch[0]) : 30;

    if (normalized.includes("ماه")) {
      return num * 30;
    } else if (normalized.includes("روز")) {
      return num;
    } else if (normalized.includes("سال")) {
      return num * 365;
    }
    return 30;
  };

  const extensionDays = getPackageDurationDays(member.packageName);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6" dir="rtl">
      <div 
        onClick={onClose}
        className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
      />

      <div className="relative w-full max-w-lg bg-[#1d2028] border border-[#3f4454] rounded-3xl p-6 sm:p-8 shadow-2xl z-50 space-y-6">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 left-4 p-2 rounded-xl text-[#8da963] hover:text-white hover:bg-[#23262f] transition-all cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-4 border-b border-[#3f4454] pb-4">
          <div className="w-12 h-12 rounded-2xl bg-[#b4fe6e]/10 border border-[#b4fe6e]/30 flex items-center justify-center text-[#b4fe6e] font-black text-lg shrink-0">
            {member.fullName?.charAt(0) || "ک"}
          </div>
          <div>
            <h3 className="text-lg font-black text-white">{member.fullName}</h3>
            <span className="text-xs text-[#8da963] font-mono flex items-center gap-1.5 mt-1" dir="ltr">
              <Phone className="w-3.5 h-3.5 text-[#b4fe6e]" /> {member.phoneNumber || member.mobile}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 bg-[#23262f] p-4 rounded-2xl border border-[#3f4454]">
          <div className="space-y-1">
            <span className="text-[11px] text-[#8da963] block">پکیج فعال:</span>
            <span className="text-xs font-bold text-[#d4ff9c] flex items-center gap-1">
              <CreditCard className="w-3.5 h-3.5 text-[#8dfee0]" /> {member.packageName || "تعیین نشده"}
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-[#8da963] block">وضعیت پرداخت:</span>
            <span className="text-xs font-mono font-bold text-[#b4fe6e]">
              {member.paidAmountFormatted || "پرداخت شده"}
            </span>
          </div>

          {/* نمایش استاد راهنما */}
          <div className="space-y-1 col-span-2 pt-2 border-t border-[#3f4454]/50">
            <span className="text-[11px] text-[#8da963] block">استاد راهنما / مربی:</span>
            <span className="text-xs font-bold text-[#b4fe6e] flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-[#b4fe6e]" /> {member.trainerName || "بدون استاد (تمرین آزاد)"}
            </span>
          </div>

          <div className="space-y-1 pt-2 border-t border-[#3f4454]/50 col-span-2 flex items-center justify-between">
            <span className="text-[11px] text-[#8da963]">اعتبار باقی‌مانده:</span>
            <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> {(member.daysRemaining ?? 0).toLocaleString('fa-IR')} روز باقی‌مانده
            </span>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => {
              onRenewSubscription(member.id, extensionDays);
              onClose();
            }}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#b4fe6e] hover:opacity-95 text-[#23262f] text-xs font-black shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            تمدید اشتراک بر اساس پکیج ({extensionDays.toLocaleString('fa-IR')} روز اضافه)
          </button>
        </div>
      </div>
    </div>
  );
}