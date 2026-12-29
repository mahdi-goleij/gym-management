"use client";

import React from "react";

interface PackageBasicInfoFieldsProps {
  sportsList: string[];
  newSportName: string;
  setNewSportName: (val: string) => void;
  packageCustomTitle: string;
  setPackageCustomTitle: (val: string) => void;
}

export default function PackageBasicInfoFields({
  sportsList,
  newSportName,
  setNewSportName,
  packageCustomTitle,
  setPackageCustomTitle,
}: PackageBasicInfoFieldsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5" dir="rtl">
      <div className="space-y-2">
        <label className="text-xs font-bold text-[#8da963] block">رشته ورزشی:</label>
        <select 
          value={newSportName} 
          onChange={(e) => setNewSportName(e.target.value)} 
          className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e]"
        >
          {sportsList.map((sport, i) => (
            <option key={i} value={sport} className="bg-[#1d2028] text-[#b4fe6e]">{sport}</option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-bold text-[#8da963] block">
          عنوان یا شماره پکیج <span className="text-[10px] text-[#8da963]/70 font-normal">(اختیاری)</span>:
        </label>
        <input 
          type="text"
          placeholder="مثلاً: شماره ۲ / سانس بانوان"
          value={packageCustomTitle}
          onChange={(e) => setPackageCustomTitle(e.target.value)}
          className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] placeholder:text-[#8da963]/50 focus:outline-none focus:border-[#b4fe6e] transition-all"
        />
      </div>
    </div>
  );
}