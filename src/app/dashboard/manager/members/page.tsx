"use client";

import React, { useState, useEffect } from "react";
import { Member, WorkoutPackage } from "@/types/manager";
import MembersSection from "@/components/dashboard/members/MembersSection";

export default function MembersPage() {
  // لیست ورزشکاران (خوانده شده از localStorage)
  const [members, setMembers] = useState<Member[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mana_members");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error(e);
        }
      }
    }
    return [
      {
        id: "1",
        fullName: "رضا محمدی",
        phoneNumber: "09121111111",
        packageName: "بدنسازی (VIP) — 1 ماهه",
        daysRemaining: 15,
        status: "ACTIVE",
        paidAmountFormatted: "۲,۵۰۰,۰۰۰ تومان",
      },
    ];
  });

  // لیست پکیج‌های ورزشی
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

  // ذخیره خودکار در localStorage هنگام تغییر اعضا
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("mana_members", JSON.stringify(members));
    }
  }, [members]);

  // تابع تمدید اشتراک
  const handleRenewSubscription = (memberId: string, addedDays: number) => {
    setMembers(
      members.map((m) => {
        if (m.id === memberId) {
          const newDays = m.daysRemaining + addedDays;
          let newStatus: Member["status"] = "ACTIVE";
          if (newDays <= 0) newStatus = "EXPIRED";
          else if (newDays <= 5) newStatus = "WARNING";

          return {
            ...m,
            daysRemaining: newDays,
            status: newStatus,
            paidAmountFormatted: "پرداخت شده",
          };
        }
        return m;
      }),
    );
  };

  // تابع حذف عضو
  const handleDeleteMember = (memberId: string) => {
    setMembers(members.filter((m) => m.id !== memberId));
  };

  return (
    <MembersSection
      members={members}
      packagesList={packagesList}
      onRenewSubscription={handleRenewSubscription}
      onDeleteMember={handleDeleteMember}
    />
  );
}
