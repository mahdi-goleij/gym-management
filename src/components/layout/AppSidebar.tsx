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
  Package,
  ClipboardList,
  CalendarDays,
  Wallet,
  UserCircle,
  TrendingUp,
  ShieldCheck,
  X,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { SIDEBAR_NAV_BY_ROLE, type NavIconName, ROLE_LABELS } from "@/lib/constants";
import type { UserRole } from "@/types";
import { cn } from "@/lib/utils/cn";

const ICONS: Record<NavIconName, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Users,
  UserCheck,
  Layers,
  Package,
  CreditCard,
  Settings,
  ClipboardList,
  CalendarDays,
  Wallet,
  UserCircle,
  Dumbbell,
  TrendingUp,
  ShieldCheck,
};

interface AppSidebarProps {
  role: UserRole;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onLogout: () => void;
  isLoggingOut?: boolean;
}

export function AppSidebar({
  role,
  isMobileOpen,
  onCloseMobile,
  isCollapsed,
  onToggleCollapse,
  onLogout,
  isLoggingOut,
}: AppSidebarProps) {
  const pathname = usePathname();
  const items = SIDEBAR_NAV_BY_ROLE[role];

  return (
    <>
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/65 z-40 lg:hidden backdrop-blur-xs no-print"
        />
      )}

      <aside
        className={cn(
          "fixed lg:sticky lg:top-0 lg:h-screen inset-y-0 right-0 z-50 bg-surface border-l border-border",
          "flex flex-col justify-between p-4 sm:p-5 shrink-0 transition-all duration-300 ease-in-out no-print",
          isMobileOpen ? "translate-x-0 shadow-2xl w-64" : "translate-x-full lg:translate-x-0",
          isCollapsed ? "lg:w-20" : "lg:w-64",
          "w-64"
        )}
        dir="rtl"
      >
        <div className="space-y-7 overflow-y-auto">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className={cn("flex items-center gap-3 overflow-hidden", isCollapsed && "lg:justify-center lg:w-full")}>
              <div className="w-10 h-10 rounded-2xl bg-primary flex items-center justify-center text-text-inverse shadow-lg shadow-primary/20 shrink-0">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div
                className={cn(
                  "overflow-hidden whitespace-nowrap transition-opacity duration-200",
                  isCollapsed ? "lg:hidden" : "lg:block"
                )}
              >
                <span className="block text-base font-black text-primary tracking-tight">باشگاه مانا</span>
                <span className="block text-[10px] text-text-subtle font-semibold">
                  پنل {ROLE_LABELS[role]}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="بستن منو"
              className="lg:hidden p-2 rounded-xl text-text-subtle hover:text-primary hover:bg-background transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onToggleCollapse}
              title={isCollapsed ? "باز کردن سایدبار" : "جمع کردن سایدبار"}
              className="hidden lg:flex p-1.5 rounded-xl text-text-subtle hover:text-primary hover:bg-background transition-all cursor-pointer shrink-0"
            >
              {isCollapsed ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>

          <nav className="space-y-1.5">
            {items.map((item) => {
              const Icon = ICONS[item.icon];
              const isActive = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onCloseMobile}
                  title={isCollapsed ? item.label : undefined}
                  className={cn(
                    "w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl font-bold text-sm transition-all",
                    isActive
                      ? "bg-primary text-text-inverse shadow-lg shadow-primary/15"
                      : "text-text-muted hover:bg-background/80 hover:text-primary",
                    isCollapsed && "lg:justify-center lg:px-2"
                  )}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className={cn("truncate", isCollapsed && "lg:hidden")}>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 mt-4 border-t border-border">
          <button
            type="button"
            disabled={isLoggingOut}
            onClick={onLogout}
            title={isCollapsed ? "خروج از حساب" : undefined}
            className={cn(
              "w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl font-bold text-sm text-danger hover:bg-danger/10 transition-all cursor-pointer disabled:opacity-50",
              isCollapsed && "lg:justify-center lg:px-2"
            )}
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span className={cn("truncate", isCollapsed && "lg:hidden")}>
              {isLoggingOut ? "در حال خروج..." : "خروج از حساب"}
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
