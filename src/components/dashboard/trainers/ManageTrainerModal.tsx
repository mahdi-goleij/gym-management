"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { X, UserCheck, ShieldCheck, ShieldAlert, Edit3 } from "lucide-react";
import { Trainer } from "@/types/manager";

interface ManageTrainerModalProps {
  isOpen: boolean;
  trainer: Trainer | null;
  onClose: () => void;
  onToggleStatus: (id: string) => void;
}

export default function ManageTrainerModal({
  isOpen,
  trainer,
  onClose,
  onToggleStatus,
}: ManageTrainerModalProps) {
  const router = useRouter();

  if (!isOpen || !trainer) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      {/* پس‌زمینه تیره با قابلیت کلیک برای بستن */}
      <div 
        onClick={onClose}
        className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity"
      />

      {/* باکس مودال */}
      <div className="relative w-full max-w-lg bg-[#1d2028] border border-[#3f4454] rounded-3xl p-6 sm:p-8 shadow-2xl z-50 space-y-6">
        {/* دکمه X برای بستن مودال */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 left-5 p-2 rounded-xl text-[#8da963] hover:text-white hover:bg-[#23262f] transition-all cursor-pointer"
          title="بستن پنجره"
        >
          <X className="w-5 h-5" />
        </button>

        {/* هدر مودال */}
        <div className="flex items-center gap-4 border-b border-[#3f4454]/60 pb-5">
          <div className="w-14 h-14 rounded-2xl bg-[#b4fe6e]/10 border border-[#b4fe6e]/30 flex items-center justify-center text-[#b4fe6e] shrink-0 shadow-lg">
            <UserCheck className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-lg font-black text-white">{trainer.fullName}</h3>
            <p className="text-xs text-[#8da963] mt-0.5">پروفایل و اطلاعات تخصصی مربی</p>
          </div>
        </div>

        {/* اطلاعات جزئی مربی */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-[#23262f] border border-[#3f4454]/60 space-y-1">
            <span className="text-[#8da963] block">شماره همراه:</span>
            <span className="text-white font-mono text-sm font-bold" dir="ltr">{trainer.mobile}</span>
          </div>

          <div className="p-4 rounded-2xl bg-[#23262f] border border-[#3f4454]/60 space-y-1">
            <span className="text-[#8da963] block">کد ملی:</span>
            <span className="text-white font-mono text-sm font-bold" dir="ltr">{trainer.nationalId || "ثبت نشده"}</span>
          </div>

          <div className="p-4 rounded-2xl bg-[#23262f] border border-[#3f4454]/60 space-y-1">
            <span className="text-[#8da963] block">رشته تخصصی:</span>
            <span className="text-[#b4fe6e] font-bold text-sm">{trainer.specialty}</span>
          </div>

          <div className="p-4 rounded-2xl bg-[#23262f] border border-[#3f4454]/60 space-y-1">
            <span className="text-[#8da963] block">نوع قرارداد:</span>
            <span className="text-white font-bold text-sm">{trainer.contractType}</span>
          </div>

          <div className="p-4 rounded-2xl bg-[#23262f] border border-[#3f4454]/60 space-y-1">
            <span className="text-[#8da963] block">تاریخ شروع همکاری:</span>
            <span className="text-white font-mono text-sm font-bold">{trainer.joinDate}</span>
          </div>

          <div className="p-4 rounded-2xl bg-[#23262f] border border-[#3f4454]/60 space-y-1">
            <span className="text-[#8da963] block">وضعیت فعلی:</span>
            <span className={`inline-block font-bold px-2.5 py-0.5 rounded-lg text-xs ${
              trainer.status === "active" ? "text-emerald-400 bg-emerald-500/10" : "text-gray-400 bg-gray-500/10"
            }`}>
              {trainer.status === "active" ? "فعال" : "غیرفعال"}
            </span>
          </div>
        </div>

        {/* دکمه‌های عملیات پایین مودال */}
        <div className="pt-2 flex items-center justify-between gap-3">
          {/* دکمه تغییر وضعیت */}
          <button
            type="button"
            onClick={() => onToggleStatus(trainer.id)}
            className={`w-1/2 py-3 rounded-2xl font-black text-xs cursor-pointer shadow-lg transition-all flex items-center justify-center gap-2 ${
              trainer.status === "active" 
                ? "bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20" 
                : "bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20"
            }`}
          >
            {trainer.status === "active" ? <ShieldAlert className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
            {trainer.status === "active" ? "غیرفعال‌سازی" : "فعال‌سازی"}
          </button>

          {/* دکمه جدید: هدایت به صفحه ویرایش مربی */}
          <button
            type="button"
            onClick={() => {
              onClose();
              router.push(`/dashboard/manager/trainers/${trainer.id}/edit`);
            }}
            className="w-1/2 py-3 rounded-2xl font-black text-xs bg-[#b4fe6e] text-[#23262f] border-0 hover:opacity-95 cursor-pointer shadow-lg transition-all flex items-center justify-center gap-2"
          >
            <Edit3 className="w-4 h-4" />
            ویرایش مربی
          </button>
        </div>
      </div>
    </div>
  );
}