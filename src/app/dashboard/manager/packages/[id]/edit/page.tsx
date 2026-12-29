"use client";

import React, { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { WorkoutPackage } from "@/types/manager";
import EditPackageForm from "@/components/dashboard/packages/EditPackageForm";

export default function EditPackagePage() {
  const router = useRouter();
  const params = useParams();
  const packageId = params?.id as string;

  const sportsList = ["بدنسازی", "فیتنس", "کراس‌فیت", "یوگا", "پیلاتس", "شنا", "هنرهای رزمی"];
  const packageTypesList = ["VIP", "CIP", "استاندارد", "پلاتینوم"];

  // بارگذاری اولیه لیست پکیج‌ها بدون نیاز به useEffect
  const [packagesList] = useState<WorkoutPackage[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mana_workout_packages");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error(e);
        }
      }
    }
    return [];
  });

  // پیدا کردن پکیج انتخابی به صورت مستقیم
  const packageToEdit = packagesList.find((p) => p.id === packageId) || null;

  const handleUpdatePackage = (updatedPackage: WorkoutPackage) => {
    const updatedList = packagesList.map((p) => (p.id === updatedPackage.id ? updatedPackage : p));
    localStorage.setItem("mana_workout_packages", JSON.stringify(updatedList));
    router.push("/dashboard/manager/packages");
  };

  if (!packageToEdit) {
    return (
      <div className="p-8 text-center space-y-4 bg-[#1d2028] rounded-3xl border border-[#3f4454]" dir="rtl">
        <p className="text-red-400 font-bold">پکیج مورد نظر یافت نشد!</p>
        <button
          onClick={() => router.push("/dashboard/manager/packages")}
          className="px-5 py-2.5 rounded-xl bg-[#b4fe6e] text-[#23262f] font-bold text-xs cursor-pointer"
        >
          بازگشت به لیست پکیج‌ها
        </button>
      </div>
    );
  }

  return (
    <EditPackageForm
      packageToEdit={packageToEdit}
      sportsList={sportsList}
      packageTypesList={packageTypesList}
      onUpdatePackage={handleUpdatePackage}
      onCancel={() => router.push("/dashboard/manager/packages")}
    />
  );
}