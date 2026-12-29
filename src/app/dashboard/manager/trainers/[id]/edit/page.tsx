"use client";

import React, { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Trainer } from "@/types/manager";
import EditTrainerForm from "@/components/dashboard/trainers/EditTrainerForm";

export default function EditTrainerPage() {
  const router = useRouter();
  const params = useParams();
  const rawId = params?.id as string;
  const trainerId = rawId ? decodeURIComponent(rawId) : "";

  const [trainersList] = useState<Trainer[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mana_trainers");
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

  // بارگذاری پویا لیست ورزش‌های ساخته شده توسط مدیر
  const sportsList = (() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mana_sports_list_obj");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            return parsed
              .filter((s: { active: boolean; name: string }) => s.active)
              .map((s: { name: string }) => s.name);
          }
        } catch (e) {
          console.error(e);
        }
      }
    }
    return ["بدنسازی", "فیتنس", "کراس‌فیت", "یوگا"];
  })();

  const trainerToEdit = trainersList.find(
    (t) => String(t.id) === String(trainerId),
  );

  const handleUpdateTrainer = (updatedTrainer: Trainer) => {
    const updatedList = trainersList.map((t) =>
      String(t.id) === String(updatedTrainer.id) ? updatedTrainer : t,
    );
    localStorage.setItem("mana_trainers", JSON.stringify(updatedList));
    router.push("/dashboard/manager/trainers");
  };

  if (!trainerToEdit) {
    return (
      <div
        className="p-8 text-center space-y-4 bg-[#1d2028] rounded-3xl border border-[#3f4454] max-w-md mx-auto my-12 shadow-2xl"
        dir="rtl"
      >
        <p className="text-red-400 font-bold text-sm">
          مربی مورد نظر یافت نشد!
        </p>
        <button
          onClick={() => router.push("/dashboard/manager/trainers")}
          className="px-5 py-2.5 rounded-2xl bg-[#b4fe6e] text-[#23262f] font-black text-xs cursor-pointer shadow-lg hover:opacity-95 transition-all"
        >
          بازگشت به لیست مربیان
        </button>
      </div>
    );
  }

  return (
    <EditTrainerForm
      trainerToEdit={trainerToEdit}
      sportsList={sportsList}
      onUpdateTrainer={handleUpdateTrainer}
      onCancel={() => router.push("/dashboard/manager/trainers")}
    />
  );
}
