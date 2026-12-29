"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Trainer } from "@/types/manager";
import AddTrainerForm from "@/components/dashboard/trainers/AddTrainerForm";

export default function CreateTrainerPage() {
  const router = useRouter();

  // گرفتن لیست رشته‌های ورزشی از تنظیمات یا localStorage
  const sportsList = (() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mana_sports_list_obj");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            return parsed.filter((s: { active: boolean; name: string }) => s.active).map((s: { name: string }) => s.name);
          }
        } catch (e) { console.error(e); }
      }
    }
    return ["بدنسازی", "فیتنس", "کراس‌فیت", "یوگا"];
  })();

  const [trainersList] = useState<Trainer[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mana_trainers");
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  const handleSaveTrainer = (newTrainer: Trainer) => {
    const updatedList = [newTrainer, ...trainersList];
    localStorage.setItem("mana_trainers", JSON.stringify(updatedList));
    router.push("/dashboard/manager/trainers");
  };

  return (
    <AddTrainerForm
      sportsList={sportsList}
      onSaveTrainer={handleSaveTrainer}
      onCancel={() => router.push("/dashboard/manager/trainers")}
    />
  );
}