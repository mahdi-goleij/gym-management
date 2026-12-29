"use client";

import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { WorkoutPackage } from "@/types/manager";
import PackageBasicInfoFields from "./form/PackageBasicInfoFields";
import PackagePricingAndDurationFields from "./form/PackagePricingAndDurationFields";
import PackageFeaturesSection from "./form/PackageFeaturesSection";

interface EditPackageFormProps {
  packageToEdit: WorkoutPackage;
  sportsList: string[];
  packageTypesList: string[];
  onUpdatePackage: (updatedPackage: WorkoutPackage) => void;
  onCancel: () => void;
}

export default function EditPackageForm({
  packageToEdit,
  sportsList,
  packageTypesList,
  onUpdatePackage,
  onCancel,
}: EditPackageFormProps) {
  const initialSport = sportsList.find(s => packageToEdit.sportName.startsWith(s)) || sportsList[0];
  const remainder = packageToEdit.sportName.replace(initialSport, "").trim();
  const initialCustomTitle = remainder.replace(/[()]/g, "").replace("شماره ", "").trim();

  const [newSportName, setNewSportName] = useState(initialSport);
  const [packageCustomTitle, setPackageCustomTitle] = useState(initialCustomTitle);
  const [newPackageType, setNewPackageType] = useState(packageToEdit.packageType || packageTypesList[0]);
  
  const durationParts = packageToEdit.duration.split(" ");
  const [newDurationValue, setNewDurationValue] = useState(durationParts[0].replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))) || "");
  const [newDurationUnit, setNewDurationUnit] = useState(durationParts[1]?.includes("روزه") ? "روز" : "ماه");

  const priceClean = packageToEdit.price.replace(" تومان", "").trim();
  const [newPrice, setNewPrice] = useState(priceClean);
  const [newFeatures, setNewFeatures] = useState<string[]>(packageToEdit.features || []);

  const handlePriceInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/[^0-9۰-۹]/g, "");
    const englishNumber = rawValue.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
    if (!englishNumber) {
      setNewPrice("");
      return;
    }
    setNewPrice(Number(englishNumber).toLocaleString('fa-IR'));
  };

  const handleAddFeatureInput = () => {
    setNewFeatures([...newFeatures, ""]);
  };

  const handleFeatureChange = (index: number, value: string) => {
    const updated = [...newFeatures];
    updated[index] = value;
    setNewFeatures(updated);
  };

  const handleRemoveFeatureInput = (index: number) => {
    setNewFeatures(newFeatures.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDurationValue.trim()) return;

    let finalSportName = newSportName;
    if (packageCustomTitle.trim()) {
      finalSportName = `${newSportName} (${packageCustomTitle.trim()})`;
    } else {
      finalSportName = newSportName;
    }

    const updatedPackage: WorkoutPackage = {
      ...packageToEdit,
      sportName: finalSportName,
      packageType: newPackageType,
      duration: `${Number(newDurationValue).toLocaleString('fa-IR')} ${newDurationUnit === "ماه" ? "ماهه" : "روزه"}`,
      price: newPrice.trim() ? `${newPrice} تومان` : "محاسبه بر اساس فرمول",
      features: newFeatures.filter((f) => f.trim() !== "")
    };

    onUpdatePackage(updatedPackage);
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#1d2028] p-6 rounded-3xl border border-[#3f4454] shadow-xl">
        <div>
          <h3 className="text-xl font-black text-[#b4fe6e]">ویرایش پکیج تمرینی</h3>
          <p className="text-xs text-[#8da963] mt-1">مشخصات پکیج را به‌روزرسانی کنید</p>
        </div>
        <button
          onClick={onCancel}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm bg-[#23262f] border border-[#3f4454] text-[#b4fe6e] hover:border-[#b4fe6e]/50 transition-all cursor-pointer shrink-0"
        >
          <ArrowRight className="w-4 h-4" />
          بازگشت به لیست پکیج‌ها
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 sm:p-8 rounded-3xl bg-[#1d2028] border border-[#3f4454] shadow-xl space-y-6 max-w-3xl mx-auto">
        <PackageBasicInfoFields
          sportsList={sportsList}
          newSportName={newSportName}
          setNewSportName={setNewSportName}
          packageCustomTitle={packageCustomTitle}
          setPackageCustomTitle={setPackageCustomTitle}
        />

        <PackagePricingAndDurationFields
          packageTypesList={packageTypesList}
          newPackageType={newPackageType}
          setNewPackageType={setNewPackageType}
          newDurationValue={newDurationValue}
          setNewDurationValue={setNewDurationValue}
          newDurationUnit={newDurationUnit}
          setNewDurationUnit={setNewDurationUnit}
          newPrice={newPrice}
          handlePriceInput={handlePriceInput}
        />

        <PackageFeaturesSection
          newFeatures={newFeatures}
          onAddFeature={handleAddFeatureInput}
          onFeatureChange={handleFeatureChange}
          onRemoveFeature={handleRemoveFeatureInput}
        />

        <div className="pt-4 flex items-center justify-end gap-3">
          <button 
            type="button" 
            onClick={onCancel} 
            className="px-6 py-3 rounded-2xl font-bold text-sm bg-[#23262f] border border-[#3f4454] text-[#8da963] cursor-pointer hover:text-white"
          >
            انصراف
          </button>
          <button 
            type="submit" 
            className="px-8 py-3 rounded-2xl font-black text-sm bg-[#b4fe6e] text-[#23262f] border-0 cursor-pointer shadow-lg hover:opacity-95"
          >
            ذخیره تغییرات پکیج
          </button>
        </div>
      </form>
    </div>
  );
}