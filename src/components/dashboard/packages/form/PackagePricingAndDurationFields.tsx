"use client";

import React from "react";

interface PackagePricingAndDurationFieldsProps {
  packageTypesList: string[];
  newPackageType: string;
  setNewPackageType: (val: string) => void;
  newDurationValue: string;
  setNewDurationValue: (val: string) => void;
  newDurationUnit: string;
  setNewDurationUnit: (val: string) => void;
  newPrice: string;
  handlePriceInput: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export default function PackagePricingAndDurationFields({
  packageTypesList,
  newPackageType,
  setNewPackageType,
  newDurationValue,
  setNewDurationValue,
  newDurationUnit,
  setNewDurationUnit,
  newPrice,
  handlePriceInput,
}: PackagePricingAndDurationFieldsProps) {
  return (
    <div className="space-y-5" dir="rtl">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="space-y-2">
          <label className="text-xs font-bold text-[#8da963] block">نوع ارائه پکیج:</label>
          <select 
            value={newPackageType} 
            onChange={(e) => setNewPackageType(e.target.value)} 
            className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e]"
          >
            {packageTypesList.map((type, i) => (
              <option key={i} value={type} className="bg-[#1d2028] text-[#b4fe6e]">{type}</option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-[#8da963] block">مدت زمان اعتبار:</label>
          <div className="flex items-center gap-2">
            <input 
              type="number" 
              required 
              min="1" 
              placeholder="عدد..." 
              value={newDurationValue} 
              onChange={(e) => setNewDurationValue(e.target.value)} 
              className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] font-mono outline-none focus:border-[#b4fe6e]" 
            />
            <select 
              value={newDurationUnit} 
              onChange={(e) => setNewDurationUnit(e.target.value)} 
              className="w-full max-w-[100px] bg-[#23262f] border border-[#3f4454] rounded-2xl px-3 py-3 text-xs font-bold text-[#b4fe6e] outline-none cursor-pointer shrink-0"
            >
              <option value="ماه" className="bg-[#1d2028]">ماهه</option>
              <option value="روز" className="bg-[#1d2028]">روزه</option>
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-bold text-[#8da963] block">شهریه پایه (تومان):</label>
        <input 
          type="text" 
          placeholder="مثل: ۲,۵۰۰,۰۰۰" 
          value={newPrice} 
          onChange={handlePriceInput} 
          className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] font-mono outline-none focus:border-[#b4fe6e]" 
        />
      </div>
    </div>
  );
}