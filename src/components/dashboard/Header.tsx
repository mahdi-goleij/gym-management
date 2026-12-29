"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Menu, Bell } from "lucide-react";

interface HeaderProps {
  onOpenMobileSidebar: () => void;
}

export default function Header({ onOpenMobileSidebar }: HeaderProps) {
  const pathname = usePathname();

  const getPageTitle = () => {
    if (pathname.includes("/packages/create")) return "افزودن پکیج تمرینی جدید ➕";
    if (pathname.includes("/packages") && pathname.includes("/edit")) return "ویرایش پکیج تمرینی ✏️";
    if (pathname.includes("/packages")) return "مدیریت پکیج‌های تمرینی 🏋️‍♂️";
    if (pathname.includes("/members")) return "مدیریت اعضا 👥";
    if (pathname.includes("/finance")) return "امور مالی و شهریه‌ها 💳";
    if (pathname.includes("/settings")) return "تنظیمات باشگاه ⚙️";
    return "خوش آمدید، مدیر عزیز 👋";
  };

  return (
    <header className="h-20 bg-[#1d2028] border-b border-[#3f4454] px-4 sm:px-8 lg:px-10 flex items-center justify-between sticky top-0 z-30" dir="rtl">
      <div className="flex items-center gap-3">
        <button onClick={onOpenMobileSidebar} className="lg:hidden p-2.5 rounded-2xl bg-[#23262f] border border-[#3f4454] text-[#b4fe6e] hover:border-[#b4fe6e]/50 transition-all cursor-pointer shrink-0">
          <Menu className="w-5 h-5" />
        </button>
        <h2 className="text-sm sm:text-xl font-black text-[#b4fe6e] truncate">
          {getPageTitle()}
        </h2>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        <button className="relative p-2.5 rounded-2xl bg-[#23262f] border border-[#3f4454] text-[#b4fe6e] hover:border-[#b4fe6e]/50 transition-all cursor-pointer shrink-0">
          <Bell className="w-5 h-5" />
          <span className="absolute top-2 left-2 w-2 h-2 rounded-full bg-[#b4fe6e] animate-pulse" />
        </button>

        <div className="flex items-center gap-3 pl-2 border-l border-[#3f4454]">
          <div className="w-10 h-10 rounded-2xl bg-[#b4fe6e]/20 border border-[#b4fe6e]/40 flex items-center justify-center text-[#b4fe6e] font-black shrink-0">م</div>
          <div className="hidden sm:block text-right">
            <span className="block text-sm font-bold text-white">ارشد مدیریت</span>
            <span className="block text-xs text-[#8da963]">باشگاه مرکزی</span>
          </div>
        </div>
      </div>
    </header>
  );
}