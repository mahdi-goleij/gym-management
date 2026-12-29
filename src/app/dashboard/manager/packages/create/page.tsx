"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { WorkoutPackage } from "@/types/manager";
import AddPackageForm from "@/components/dashboard/packages/AddPackageForm";

// تعریف اینترفیس مشخص برای آیتم‌ها بجای استفاده از any
interface SportOrTypeItem {
  name: string;
  active: boolean;
}

export default function CreatePackagePage() {
  const router = useRouter();

  // گرفتن فقط رشته‌های ورزشی فعال (بدون استفاده از any)
  const sportsList = (() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mana_sports_list_obj");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            return parsed
              .filter((s: SportOrTypeItem) => s && s.active === true)
              .map((s: SportOrTypeItem) => s.name);
          }
        } catch (e) {
          console.error(e);
        }
      }
    }
    return [];
  })();

  // گرفتن فقط انواع ارائه فعال (بدون استفاده از any)
  const packageTypesList = (() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mana_package_types_list_obj");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            return parsed
              .filter((t: SportOrTypeItem) => t && t.active === true)
              .map((t: SportOrTypeItem) => t.name);
          }
        } catch (e) {
          console.error(e);
        }
      }
    }
    return [];
  })();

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

  const handleSavePackage = (newPackage: WorkoutPackage) => {
    const updatedList = [newPackage, ...packagesList];
    localStorage.setItem("mana_workout_packages", JSON.stringify(updatedList));
    router.push("/dashboard/manager/packages");
  };

  return (
    <AddPackageForm
      sportsList={sportsList}
      packageTypesList={packageTypesList}
      onSavePackage={handleSavePackage}
      onCancel={() => router.push("/dashboard/manager/packages")}
    />
  );
}