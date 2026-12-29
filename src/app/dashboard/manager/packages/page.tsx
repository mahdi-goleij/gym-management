"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { WorkoutPackage } from "@/types/manager";
import ConfirmDeleteModal from "@/components/dashboard/packages/ConfirmDeleteModal";
import PackageList from "@/components/dashboard/packages/PackageList";

export default function PackagesListPage() {
  const router = useRouter();

  const [packagesList, setPackagesList] = useState<WorkoutPackage[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mana_workout_packages");
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return [
      { id: "p1", sportName: "بدنسازی شماره ۱", packageType: "VIP", duration: "۳ ماهه", price: "۲,۵۰۰,۰۰۰ تومان", features: ["برنامه تمرینی اختصاصی", "برنامه غذایی"] },
      { id: "p2", sportName: "کراس‌فیت شماره ۱", packageType: "CIP", duration: "۶ ماهه", price: "۴,۸۰۰,۰۰۰ تومان", features: ["دسترسی کامل به تجهیزات"] }
    ];
  });

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);

  const packageTypesList = ["VIP", "CIP", "استاندارد", "پلاتینوم"];

  useEffect(() => {
    localStorage.setItem("mana_workout_packages", JSON.stringify(packagesList));
  }, [packagesList]);

  const handleOpenDeleteModal = (id: string) => {
    setSelectedPackageId(id);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (selectedPackageId) {
      setPackagesList(packagesList.filter(pkg => pkg.id !== selectedPackageId));
    }
    setIsDeleteModalOpen(false);
    setSelectedPackageId(null);
  };

  return (
    <>
      <ConfirmDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />

      <PackageList
        packagesList={packagesList}
        packageTypesList={packageTypesList}
        onDeletePackage={handleOpenDeleteModal}
        onEditPackage={(pkg) => router.push(`/dashboard/manager/packages/${pkg.id}/edit`)}
        onSwitchToAddMode={() => router.push("/dashboard/manager/packages/create")}
      />
    </>
  );
}