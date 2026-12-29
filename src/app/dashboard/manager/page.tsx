"use client";

import React, { useState } from "react";
import StatsGrid from "@/components/dashboard/StatsGrid";
import { DashboardStats } from "@/types/manager";

export default function ManagerHomePage() {
  const [stats] = useState<DashboardStats>({
    activeAthletesCount: 384,
    activeAthletesGrowth: 12,
    currentMonthRevenue: 128500000,
    revenueGrowthPercent: 18.5,
    expiringSubscriptionsCount: 14,
    activeCoachesCount: 8,
  });

  return (
    <div className="space-y-8">
      <StatsGrid stats={stats} />
      <div className="p-8 rounded-3xl bg-[#1d2028] border border-[#3f4454] text-center text-[#8da963]">
        برای دسترسی به اعضا و پکیج‌ها از سایدبار استفاده کنید.
      </div>
    </div>
  );
}