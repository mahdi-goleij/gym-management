"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Dumbbell,
  Users,
  UserCheck,
  CreditCard,
  LayoutDashboard,
  Settings,
  LogOut,
  Layers,
  X,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";

interface SidebarProps {
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
}

export default function Sidebar({
  isMobileOpen,
  setIsMobileOpen,
  isCollapsed,
  setIsCollapsed,
}: SidebarProps) {
  const pathname = usePathname();

  const menuItems = [
    {
      href: "/dashboard/manager",
      label: "داشبورد اصلی",
      icon: LayoutDashboard,
    },
    { href: "/dashboard/manager/members", label: "مدیریت ورزشکاران", icon: Users },
    { href: "/dashboard/manager/trainers", label: "مدیریت مربیان", icon: UserCheck },
    {
      href: "/dashboard/manager/sports-types",
      label: "رشته‌ها و نوع ارائه",
      icon: Layers,
    },
    {
      href: "/dashboard/manager/packages",
      label: "پکیج‌های تمرینی",
      icon: Layers,
    },
    {
      href: "/dashboard/manager/finance",
      label: "امور مالی و شهریه‌ها",
      icon: CreditCard,
    },
    {
      href: "/dashboard/manager/settings",
      label: "تنظیمات باشگاه",
      icon: Settings,
    },
  ];

  return (
    <>
      {isMobileOpen && (
        <div
          onClick={() => setIsMobileOpen(false)}
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-xs transition-opacity"
        />
      )}

      <aside
        className={`
        fixed lg:static inset-y-0 right-0 z-50 bg-[#1d2028] border-l border-[#3f4454] 
        flex flex-col justify-between p-4 sm:p-6 shrink-0 transition-all duration-300 ease-in-out
        ${isMobileOpen ? "translate-x-0 shadow-2xl w-64" : "translate-x-full lg:translate-x-0"}
        ${isCollapsed ? "lg:w-20" : "lg:w-64"}
        w-64
      `}
        dir="rtl"
      >
        <div className="space-y-8">
          <div className="flex items-center justify-between px-1">
            <div
              className={`flex items-center gap-3 overflow-hidden ${isCollapsed ? "lg:justify-center lg:w-full" : ""}`}
            >
              <div className="w-10 h-10 rounded-2xl bg-[#b4fe6e] flex items-center justify-center text-[#23262f] shadow-lg shadow-[#b4fe6e]/20 shrink-0">
                <Dumbbell className="w-6 h-6" />
              </div>
              <div
                className={`transition-all duration-200 overflow-hidden whitespace-nowrap ${isCollapsed ? "lg:opacity-0 lg:w-0 lg:pointer-events-none" : "lg:opacity-100 lg:w-auto"}`}
              >
                <h1 className="text-base font-black text-[#b4fe6e] tracking-wider">
                  باشگاه مانا
                </h1>
                <span className="text-[10px] text-[#8da963] font-mono">
                  پنل مدیریت پیشرفته
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsMobileOpen(false)}
              className="lg:hidden p-2 rounded-xl text-[#8da963] hover:text-[#b4fe6e] hover:bg-[#23262f] transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="hidden lg:flex p-2 rounded-xl text-[#8da963] hover:text-[#b4fe6e] hover:bg-[#23262f] transition-all cursor-pointer shrink-0"
              title={isCollapsed ? "گسترش سایدبار" : "کوچک کردن سایدبار"}
            >
              {isCollapsed ? (
                <ChevronLeft className="w-5 h-5" />
              ) : (
                <ChevronRight className="w-5 h-5" />
              )}
            </button>
          </div>

          <nav className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/dashboard/manager" &&
                  pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileOpen(false)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold text-sm transition-all cursor-pointer ${
                    isActive
                      ? "bg-[#b4fe6e] text-[#23262f] shadow-lg shadow-[#b4fe6e]/15"
                      : "text-[#d4ff9c] hover:bg-[#23262f]/60 hover:text-[#b4fe6e]"
                  } ${isCollapsed ? "lg:justify-center lg:px-2" : ""}`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span
                    className={`transition-all duration-200 overflow-hidden whitespace-nowrap ${isCollapsed ? "lg:opacity-0 lg:w-0 lg:hidden" : "lg:opacity-100 lg:w-auto"}`}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-[#3f4454]">
          <button
            onClick={() => {
              localStorage.clear();
              window.location.href = "/login";
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold text-sm text-red-400 hover:bg-red-500/10 transition-all cursor-pointer ${isCollapsed ? "lg:justify-center lg:px-2" : ""}`}
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span
              className={`transition-all duration-200 overflow-hidden whitespace-nowrap ${isCollapsed ? "lg:opacity-0 lg:w-0 lg:hidden" : "lg:opacity-100 lg:w-auto"}`}
            >
              خروج از حساب
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}