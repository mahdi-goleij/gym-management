"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { getPageTitleByPath, ROLE_LABELS } from "@/lib/constants";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import type { UserRole } from "@/types";

interface AppHeaderProps {
  fullName: string;
  role: UserRole;
  onOpenMobileSidebar: () => void;
}

export function AppHeader({ fullName, role, onOpenMobileSidebar }: AppHeaderProps) {
  const pathname = usePathname();
  const title = getPageTitleByPath(pathname);

  return (
    <header
      className="h-20 bg-surface/95 backdrop-blur-md border-b border-border px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30 no-print"
      dir="rtl"
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="باز کردن منو"
          className="lg:hidden p-2.5 rounded-2xl bg-background border border-border text-primary hover:border-primary/50 transition-all cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h2 className="text-sm sm:text-lg font-black text-primary truncate">{title}</h2>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <Badge variant={role === "manager" ? "primary" : role === "trainer" ? "info" : "success"} className="hidden sm:inline-flex">
          {ROLE_LABELS[role]}
        </Badge>
        <div className="flex items-center gap-2.5 pr-3 border-r border-border">
          <Avatar name={fullName} size="sm" />
          <div className="hidden md:block text-right">
            <span className="block text-xs font-bold text-text-body leading-tight">{fullName}</span>
            <span className="block text-[10px] text-text-subtle">{ROLE_LABELS[role]}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
