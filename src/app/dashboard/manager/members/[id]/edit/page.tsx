"use client";

import React, { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Member, WorkoutPackage } from "@/types/manager";
import EditMemberForm from "@/components/dashboard/members/EditMemberForm";

export default function EditMemberPage() {
  const router = useRouter();
  const params = useParams();
  
  // لغو انکودینگ URL برای آیدی‌هایی که کاراکترهای خاص دارند
  const rawId = params?.id as string;
  const memberId = rawId ? decodeURIComponent(rawId) : "";

  const [membersList] = useState<Member[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mana_members");
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  const [packagesList] = useState<WorkoutPackage[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mana_workout_packages");
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  // پیدا کردن عضو با مقایسه رشته‌ای ایمن
  const memberToEdit = membersList.find((m) => String(m.id) === String(memberId));

  const handleUpdateMember = (updatedMember: Member) => {
    const updatedList = membersList.map((m) => 
      String(m.id) === String(updatedMember.id) ? updatedMember : m
    );
    localStorage.setItem("mana_members", JSON.stringify(updatedList));
    router.push("/dashboard/manager/members");
  };

  if (!memberToEdit) {
    return (
      <div className="p-8 text-center space-y-4 bg-[#1d2028] rounded-3xl border border-[#3f4454] max-w-md mx-auto my-12 shadow-2xl" dir="rtl">
        <p className="text-red-400 font-bold text-sm">ورزشکار مورد نظر یافت نشد!</p>
        <button
          onClick={() => router.push("/dashboard/manager/members")}
          className="px-5 py-2.5 rounded-2xl bg-[#b4fe6e] text-[#23262f] font-black text-xs cursor-pointer shadow-lg hover:opacity-95 transition-all"
        >
          بازگشت به لیست اعضا
        </button>
      </div>
    );
  }

  return (
    <EditMemberForm
      memberToEdit={memberToEdit}
      packagesList={packagesList}
      onUpdateMember={handleUpdateMember}
      onCancel={() => router.push("/dashboard/manager/members")}
    />
  );
}