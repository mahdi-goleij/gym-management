"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";

interface PackageFeaturesSectionProps {
  newFeatures: string[];
  onAddFeature: () => void;
  onFeatureChange: (index: number, value: string) => void;
  onRemoveFeature: (index: number) => void;
}

export default function PackageFeaturesSection({
  newFeatures,
  onAddFeature,
  onFeatureChange,
  onRemoveFeature,
}: PackageFeaturesSectionProps) {
  return (
    <div className="space-y-3 pt-4 border-t border-[#3f4454]" dir="rtl">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-[#b4fe6e]">ویژگی‌های پکیج تمرینی:</label>
        <button
          type="button"
          onClick={onAddFeature}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#8dfee0]/10 border border-[#8dfee0]/30 text-[#8dfee0] text-xs font-bold hover:bg-[#8dfee0]/20 transition-all cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          افزودن ویژگی جدید
        </button>
      </div>

      <div className="space-y-3">
        {newFeatures.map((feat, index) => (
          <div key={index} className="flex items-center gap-2">
            <input 
              type="text"
              placeholder={`ویژگی شماره ${index + 1}...`}
              value={feat}
              onChange={(e) => onFeatureChange(index, e.target.value)}
              className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-2.5 text-sm text-[#b4fe6e] placeholder:text-[#8da963]/50 focus:outline-none focus:border-[#b4fe6e]"
            />
            <button
              type="button"
              onClick={() => onRemoveFeature(index)}
              className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all cursor-pointer shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}