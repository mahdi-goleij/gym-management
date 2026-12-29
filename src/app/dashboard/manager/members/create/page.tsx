"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Member, WorkoutPackage } from "@/types/manager";
import AddMemberForm from "@/components/dashboard/members/AddMemberForm";

export default function CreateMemberPage() {
  const router = useRouter();

  const [packagesList] = useState<WorkoutPackage[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mana_workout_packages");
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  const [membersList] = useState<Member[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mana_members"); // اصلاح کلید به mana_members
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  const handleSaveMember = (newMember: Member) => {
    const updatedList = [newMember, ...membersList];
    localStorage.setItem("mana_members", JSON.stringify(updatedList)); // اصلاح کلید به mana_members
    router.push("/dashboard/manager/members");
  };

  return (
    <AddMemberForm
      packagesList={packagesList}
      onSaveMember={handleSaveMember}
      onCancel={() => router.push("/dashboard/manager/members")}
    />
  );
}