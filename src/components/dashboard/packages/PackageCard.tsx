"use client";

import React from "react";
import { Trash2, Check, Edit3 } from "lucide-react";
import { WorkoutPackage } from "@/types/manager";

interface PackageCardProps {
  pkg: WorkoutPackage;
  onDelete: (id: string) => void;
  onEdit: (pkg: WorkoutPackage) => void;
}

export default function PackageCard({ pkg, onDelete, onEdit }: PackageCardProps) {
  return (
    <div className="p-6 rounded-3xl bg-[#1d2028] border border-[#3f4454] shadow-xl flex flex-col justify-between hover:border-[#8dfee0]/50 transition-all group">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="px-3 py-1 rounded-full bg-[#8dfee0]/10 text-[#8dfee0] border border-[#8dfee0]/20 text-xs font-bold">
            {pkg.packageType}
          </span>
          <span className="text-xs font-mono text-[#8da963]">مدت: {pkg.duration}</span>
        </div>

        <div>
          <h4 className="text-xl font-black text-white group-hover:text-[#b4fe6e] transition-colors">{pkg.sportName}</h4>
          <span className="text-xs text-[#8da963] block mt-1">شهریه: <strong className="text-[#b4fe6e] font-mono">{pkg.price}</strong></span>
        </div>

        {pkg.features?.length > 0 && (
          <div className="pt-3 border-t border-[#3f4454]/60 space-y-2">
            <span className="text-[11px] text-[#8da963] font-bold block">ویژگی‌ها:</span>
            <ul className="space-y-1.5">
              {pkg.features.map((feat, idx) => (
                <li key={idx} className="text-xs text-[#d4ff9c] flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-[#b4fe6e] shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="pt-6 mt-6 border-t border-[#3f4454] flex items-center justify-between">
        <button 
          onClick={() => onEdit(pkg)}
          className="px-4 py-2 rounded-xl bg-[#23262f] border border-[#3f4454] text-[#8dfee0] hover:border-[#8dfee0] text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-all"
        >
          <Edit3 className="w-3.5 h-3.5" /> ویرایش
        </button>
        <button 
          onClick={() => onDelete(pkg.id)} 
          className="px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-all"
        >
          <Trash2 className="w-3.5 h-3.5" /> حذف
        </button>
      </div>
    </div>
  );
}