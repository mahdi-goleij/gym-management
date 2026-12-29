"use client";

import React, { useState, useSyncExternalStore } from "react";
import Sidebar from "@/components/dashboard/Sidebar";
import Header from "@/components/dashboard/Header";
import { Dumbbell } from "lucide-react";

const emptySubscribe = () => () => {};

export default function ManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDesktopSidebarCollapsed, setIsDesktopSidebarCollapsed] = useState(false);

  if (!isMounted) {
    return (
      <div className="min-h-screen bg-[#23262f] flex items-center justify-center" dir="rtl">
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-16 h-16 flex items-center justify-center">
            <div className="absolute inset-0 rounded-2xl border-2 border-dashed border-[#b4fe6e] animate-spin" />
            <div className="w-12 h-12 rounded-2xl bg-[#b4fe6e] flex items-center justify-center text-[#23262f] shadow-lg shadow-[#b4fe6e]/20">
              <Dumbbell className="w-6 h-6" />
            </div>
          </div>
          <span className="text-xs text-[#8da963] font-mono">در حال بارگذاری پنل مدیریت...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#23262f] text-[#d4ff9c] flex font-sans overflow-x-hidden relative" dir="rtl">
      <Sidebar 
        isMobileOpen={isMobileSidebarOpen} 
        setIsMobileOpen={setIsMobileSidebarOpen} 
        isCollapsed={isDesktopSidebarCollapsed} 
        setIsCollapsed={setIsDesktopSidebarCollapsed} 
      />

      <main className="flex-1 flex flex-col min-h-screen overflow-y-auto w-full">
        <Header onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)} />

        <div className="p-4 sm:p-6 lg:p-10 space-y-6 sm:space-y-8 max-w-7xl w-full mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}