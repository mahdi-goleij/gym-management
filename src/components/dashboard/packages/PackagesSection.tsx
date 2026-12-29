"use client";

import React, { useState } from "react";
import { WorkoutPackage } from "@/types/manager";
import ConfirmDeleteModal from "./ConfirmDeleteModal";
import PackageList from "./PackageList";
import AddPackageForm from "./AddPackageForm";
import EditPackageForm from "./EditPackageForm";

interface PackagesSectionProps {
  packagesList: WorkoutPackage[];
  setPackagesList: React.Dispatch<React.SetStateAction<WorkoutPackage[]>>;
}

export default function PackagesSection({
  packagesList,
  setPackagesList,
}: PackagesSectionProps) {
  const [packageViewMode, setPackageViewMode] = useState<
    "list" | "add" | "edit"
  >("list");

  // استیت‌های مودال حذف
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(
    null,
  );

  // استیت پکیج در حال ویرایش
  const [packageToEdit, setPackageToEdit] = useState<WorkoutPackage | null>(
    null,
  );

  const sportsList = [
    "بدنسازی",
    "فیتنس",
    "کراس‌فیت",
    "یوگا",
    "پیلاتس",
    "شنا",
    "هنرهای رزمی",
  ];
  const packageTypesList = ["VIP", "CIP", "استاندارد", "پلاتینوم"];

  const handleOpenDeleteModal = (id: string) => {
    setSelectedPackageId(id);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (selectedPackageId) {
      setPackagesList(
        packagesList.filter((pkg) => pkg.id !== selectedPackageId),
      );
    }
    setIsDeleteModalOpen(false);
    setSelectedPackageId(null);
  };

  const handleSavePackage = (newPackage: WorkoutPackage) => {
    setPackagesList([...packagesList, newPackage]);
    setPackageViewMode("list");
  };

  const handleStartEdit = (pkg: WorkoutPackage) => {
    setPackageToEdit(pkg);
    setPackageViewMode("edit");
  };

  const handleUpdatePackage = (updatedPackage: WorkoutPackage) => {
    setPackagesList(
      packagesList.map((pkg) =>
        pkg.id === updatedPackage.id ? updatedPackage : pkg,
      ),
    );
    setPackageViewMode("list");
    setPackageToEdit(null);
  };

  return (
    <>
      <ConfirmDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />

      {packageViewMode === "list" && (
        <PackageList
          packagesList={packagesList}
          packageTypesList={packageTypesList}
          onDeletePackage={handleOpenDeleteModal}
          onEditPackage={handleStartEdit}
          onSwitchToAddMode={() => setPackageViewMode("add")}
        />
      )}

      {packageViewMode === "add" && (
        <AddPackageForm
          sportsList={sportsList}
          packageTypesList={packageTypesList}
          packagesList={packagesList}
          onSavePackage={handleSavePackage}
          onCancel={() => setPackageViewMode("list")}
        />
      )}

      {packageViewMode === "edit" && packageToEdit && (
        <EditPackageForm
          packageToEdit={packageToEdit}
          sportsList={sportsList}
          packageTypesList={packageTypesList}
          onUpdatePackage={handleUpdatePackage}
          onCancel={() => {
            setPackageViewMode("list");
            setPackageToEdit(null);
          }}
        />
      )}
    </>
  );
}
