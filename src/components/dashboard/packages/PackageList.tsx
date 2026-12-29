"use client";

import React, { useState } from "react";
import { Plus, Filter } from "lucide-react";
import { WorkoutPackage } from "@/types/manager";
import PackageCard from "./PackageCard";

interface PackageListProps {
  packagesList: WorkoutPackage[];
  packageTypesList: string[];
  onDeletePackage: (id: string) => void;
  onEditPackage: (pkg: WorkoutPackage) => void;
  onSwitchToAddMode: () => void;
}

export default function PackageList({
  packagesList,
  packageTypesList,
  onDeletePackage,
  onEditPackage,
  onSwitchToAddMode,
}: PackageListProps) {
  const [pkgTypeFilter, setPkgTypeFilter] = useState("ALL");
  const [pkgDurationFilter, setPkgDurationFilter] = useState("ALL");

  const filteredPackages = packagesList.filter((pkg) => {
    const matchesType =
      pkgTypeFilter === "ALL" || pkg.packageType === pkgTypeFilter;
    const matchesDuration =
      pkgDurationFilter === "ALL" || pkg.duration.includes(pkgDurationFilter);
    return matchesType && matchesDuration;
  });

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#1d2028] p-6 rounded-3xl border border-[#3f4454] shadow-xl">
        <div>
          <h3 className="text-xl font-black text-[#b4fe6e]">
            لیست پکیج‌های تمرینی باشگاه
          </h3>
          <p className="text-xs text-[#8da963] mt-1">
            مدیریت تعرفه‌ها، نام ورزش، نوع پکیج و ویژگی‌ها
          </p>
        </div>
        <button
          onClick={onSwitchToAddMode}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-black text-sm shadow-lg bg-[#b4fe6e] text-[#23262f] hover:opacity-95 transition-all cursor-pointer border-0 shrink-0"
        >
          <Plus className="w-5 h-5" />
          افزودن پکیج تمرینی جدید
        </button>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-3 bg-[#1d2028] p-4 rounded-2xl border border-[#3f4454]">
        <div className="flex items-center gap-2 text-xs text-[#8da963] font-bold shrink-0">
          <Filter className="w-4 h-4 text-[#8dfee0]" />
          <span>فیلتر پکیج‌ها:</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
          <select
            value={pkgTypeFilter}
            onChange={(e) => setPkgTypeFilter(e.target.value)}
            className="bg-[#23262f] border border-[#3f4454] rounded-xl px-3 py-2 text-xs font-bold text-[#b4fe6e] outline-none cursor-pointer"
          >
            <option value="ALL">همه نوع پکیج‌ها</option>
            {packageTypesList.map((type, idx) => (
              <option key={idx} value={type}>
                {type}
              </option>
            ))}
          </select>

          <select
            value={pkgDurationFilter}
            onChange={(e) => setPkgDurationFilter(e.target.value)}
            className="bg-[#23262f] border border-[#3f4454] rounded-xl px-3 py-2 text-xs font-bold text-[#b4fe6e] outline-none cursor-pointer"
          >
            <option value="ALL">همه مدت‌زمان‌ها</option>
            <option value="ماهه">ماهانه</option>
            <option value="روزه">روزه</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredPackages.length > 0 ? (
          filteredPackages.map((pkg) => (
            <PackageCard
              key={pkg.id}
              pkg={pkg}
              onDelete={onDeletePackage}
              onEdit={onEditPackage}
            />
          ))
        ) : (
          <div className="col-span-full py-12 text-center text-[#8da963] text-sm bg-[#1d2028] rounded-3xl border border-[#3f4454]">
            هیچ پکیجی یافت نشد.
          </div>
        )}
      </div>
    </div>
  );
}
