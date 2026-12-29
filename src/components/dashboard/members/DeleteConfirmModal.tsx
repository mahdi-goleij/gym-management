"use client";

import React from "react";
import { AlertTriangle, X, Trash2 } from "lucide-react";

interface DeleteConfirmModalProps {
  isOpen: boolean;
  memberName: string;
  onClose: () => void;
  onConfirm: () => void;
}

export default function DeleteConfirmModal({
  isOpen,
  memberName,
  onClose,
  onConfirm,
}: DeleteConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      {/* پس‌زمینه تیره با اکتیو بودن بلور */}
      <div 
        onClick={onClose}
        className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity"
      />

      {/* باکس اصلی مودال */}
      <div className="relative w-full max-w-sm bg-[#1d2028] border border-[#3f4454] rounded-3xl p-6 shadow-2xl z-50 space-y-5 text-center">
        <button
          onClick={onClose}
          className="absolute top-4 left-4 p-2 rounded-xl text-[#8da963] hover:text-white hover:bg-[#23262f] transition-all cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* آیکون هشدار */}
        <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400 mx-auto shadow-lg shadow-red-500/10">
          <AlertTriangle className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <h4 className="text-base font-black text-white">حذف پرونده ورزشکار</h4>
          <p className="text-xs text-[#8da963] leading-relaxed">
            آیا از حذف کامل پرونده <span className="text-[#b4fe6e] font-bold">{memberName}</span> اطمینان دارید؟ این عملیات قابل بازگشت نیست.
          </p>
        </div>

        {/* دکمه‌های تایید و انصراف */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="w-1/2 py-3 rounded-2xl font-bold text-xs bg-[#23262f] border border-[#3f4454] text-[#8da963] cursor-pointer hover:text-white transition-all"
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="w-1/2 py-3 rounded-2xl font-black text-xs bg-red-500 hover:bg-red-600 text-white cursor-pointer shadow-lg transition-all flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            حذف نهایی
          </button>
        </div>
      </div>
    </div>
  );
}