"use client";

import React from "react";
import { AlertTriangle, X, Trash2 } from "lucide-react";

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title?: string;
  description?: string;
  onClose: () => void;
  onConfirm: () => void;
}

export default function ConfirmDeleteModal({
  isOpen,
  title = "حذف پکیج تمرینی",
  description = "آیا از حذف این پکیج تمرینی اطمینان دارید؟ این عملیات غیرقابل بازگشت است.",
  onClose,
  onConfirm,
}: ConfirmDeleteModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6" dir="rtl">
      {/* بک‌دراپ تاریک با افکت بلر */}
      <div 
        onClick={onClose}
        className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
      />

      {/* کارت مودال */}
      <div className="relative w-full max-w-md bg-[#1d2028] border border-[#3f4454] rounded-3xl p-6 shadow-2xl z-10 space-y-6 animate-in zoom-in-95 duration-200">
        
        {/* دکمه بستن در بالای مودال */}
        <button
          onClick={onClose}
          className="absolute top-4 left-4 p-2 rounded-xl text-[#8da963] hover:text-white hover:bg-[#23262f] transition-all cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* محتوای مودال */}
        <div className="flex flex-col items-center text-center space-y-4 pt-2">
          {/* آیکون هشدار با افکت نور قرمز */}
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 shadow-lg shadow-red-500/10 shrink-0">
            <AlertTriangle className="w-8 h-8 animate-bounce" />
          </div>

          <div className="space-y-2">
            <h4 className="text-lg font-black text-white">{title}</h4>
            <p className="text-xs text-[#8da963] leading-relaxed max-w-xs mx-auto">
              {description}
            </p>
          </div>
        </div>

        {/* دکمه‌های عملیات */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-2xl bg-[#23262f] border border-[#3f4454] text-[#8da963] hover:text-white hover:border-[#8da963] text-xs font-bold transition-all cursor-pointer"
          >
            انصراف
          </button>

          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 py-3 px-4 rounded-2xl bg-red-500 hover:bg-red-600 text-white text-xs font-black shadow-lg shadow-red-500/20 transition-all cursor-pointer flex items-center justify-center gap-2 border-0"
          >
            <Trash2 className="w-4 h-4" />
            تأیید و حذف
          </button>
        </div>

      </div>
    </div>
  );
}