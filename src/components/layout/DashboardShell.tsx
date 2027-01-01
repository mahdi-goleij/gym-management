"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";
import { apiClient } from "@/lib/api/client";
import { APP_ROUTES } from "@/lib/constants";
import { useToast } from "@/components/ui/Toast";
import type { UserRole } from "@/types";

interface DashboardShellProps {
  role: UserRole;
  fullName: string;
  children: React.ReactNode;
}

export function DashboardShell({ role, fullName, children }: DashboardShellProps) {
  const router = useRouter();
  const toast = useToast();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await apiClient.post("/api/auth/logout");
      toast.success("با موفقیت خارج شدید.");
      router.replace(APP_ROUTES.login);
      router.refresh();
    } catch {
      toast.error("خطا در خروج از حساب کاربری.");
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-text-body flex overflow-x-hidden" dir="rtl">
      <AppSidebar
        role={role}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed((c) => !c)}
        onLogout={handleLogout}
        isLoggingOut={isLoggingOut}
      />

      <main className="flex-1 flex flex-col min-w-0 min-h-screen">
        <AppHeader
          fullName={fullName}
          role={role}
          onOpenMobileSidebar={() => setIsMobileOpen(true)}
        />
        <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto flex-1">
          {children}
        </div>
      </main>
    </div>
  );
}
