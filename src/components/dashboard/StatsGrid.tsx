"use client";

import React from "react";
import { Users, Clock, Dumbbell, TrendingUp, Minus } from "lucide-react";
import { DashboardStats } from "@/types/manager";

interface StatsGridProps {
  stats: DashboardStats;
}

export default function StatsGrid({ stats }: StatsGridProps) {
  const formatRevenue = (amount: number) => {
    const inMillions = amount / 1000000;
    return `${inMillions.toLocaleString('fa-IR')} میلیون تومان`;
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5" dir="rtl">
      {/* ورزشکاران فعال */}
      <div className="p-5 sm:p-6 rounded-3xl bg-[#1d2028] border border-[#3f4454] shadow-xl relative overflow-hidden flex flex-col justify-between hover:border-emerald-500/50 transition-all">
        <div className="flex items-center justify-between gap-2 mb-6">
          <div>
            <span className="text-xs text-[#8da963] font-bold block mb-1.5">کل ورزشکاران فعال</span>
            <h3 className="text-2xl xl:text-3xl font-black text-emerald-400">{stats.activeAthletesCount.toLocaleString('fa-IR')} نفر</h3>
          </div>
          <div className="w-12 h-12 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 flex items-center justify-center text-emerald-400">
            <Users className="w-6 h-6" />
          </div>
        </div>
        <span className="text-[11px] font-bold text-emerald-400">+{stats.activeAthletesGrowth.toLocaleString('fa-IR')} نفر</span>
      </div>

      {/* درآمد */}
      <div className="p-5 sm:p-6 rounded-3xl bg-[#1d2028] border border-[#3f4454] shadow-xl relative overflow-hidden flex flex-col justify-between hover:border-emerald-500/50 transition-all">
        <div className="flex items-center justify-between gap-2 mb-6">
          <div className="min-w-0">
            <span className="text-xs text-[#8da963] font-bold block mb-1.5">درآمد ماه جاری</span>
            <h3 className="text-xl xl:text-2xl font-black text-emerald-400 truncate">{formatRevenue(stats.currentMonthRevenue)}</h3>
          </div>
          <div className="w-12 h-12 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 flex items-center justify-center text-emerald-400 shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>
        <span className="text-[11px] font-bold text-emerald-400">+{stats.revenueGrowthPercent.toLocaleString('fa-IR')}٪ رشد درآمدی</span>
      </div>

      {/* رو به اتمام */}
      <div className="p-5 sm:p-6 rounded-3xl bg-[#1d2028] border border-[#3f4454] shadow-xl relative overflow-hidden flex flex-col justify-between hover:border-amber-400/50 transition-all">
        <div className="flex items-center justify-between gap-2 mb-6">
          <div>
            <span className="text-xs text-[#8da963] font-bold block mb-1.5">در آستانه اتمام اشتراک</span>
            <h3 className="text-2xl xl:text-3xl font-black text-amber-400">{stats.expiringSubscriptionsCount.toLocaleString('fa-IR')} نفر</h3>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400">
            <Clock className="w-6 h-6" />
          </div>
        </div>
        <span className="text-[11px] text-amber-400 font-bold">نیاز به یادآوری پیامکی</span>
      </div>

      {/* مربیان */}
      <div className="p-5 sm:p-6 rounded-3xl bg-[#1d2028] border border-[#3f4454] shadow-xl relative overflow-hidden flex flex-col justify-between hover:border-[#b4fe6e]/50 transition-all">
        <div className="flex items-center justify-between gap-2 mb-6">
          <div>
            <span className="text-xs text-[#8da963] font-bold block mb-1.5">مربیان حاضر</span>
            <h3 className="text-2xl xl:text-3xl font-black text-[#b4fe6e]">{stats.activeCoachesCount.toLocaleString('fa-IR')} نفر</h3>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#b4fe6e]/10 border border-[#b4fe6e]/20 flex items-center justify-center text-[#b4fe6e]">
            <Dumbbell className="w-6 h-6" />
          </div>
        </div>
        <span className="text-[11px] text-[#8da963] font-bold">شیفت صبح و عصر فعال</span>
      </div>
    </div>
  );
}