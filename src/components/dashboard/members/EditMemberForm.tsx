"use client";

import React, { useState } from "react";
import { ArrowRight, Save, Smartphone, User } from "lucide-react";
import { WorkoutPackage, Member, SubscriptionStatus } from "@/types/manager";

interface EditMemberFormProps {
  memberToEdit: Member;
  packagesList: WorkoutPackage[];
  onUpdateMember: (updatedMember: Member) => void;
  onCancel: () => void;
}

export default function EditMemberForm({
  memberToEdit,
  packagesList,
  onUpdateMember,
  onCancel,
}: EditMemberFormProps) {
  // ایمن‌سازی مقادیر اولیه برای جلوگیری از undefined
  const [fullName, setFullName] = useState(memberToEdit.fullName || "");
  const [phoneNumber, setPhoneNumber] = useState(memberToEdit.phoneNumber || memberToEdit.mobile || "");
  const [selectedPackageName, setSelectedPackageName] = useState(memberToEdit.packageName || "");
  const [status, setStatus] = useState<SubscriptionStatus>(memberToEdit.status || "ACTIVE");

  const [errors, setErrors] = useState({ fullName: "", phoneNumber: "" });

  const isValidIranianMobile = (phone: string) => {
    if (!phone) return false;
    const cleaned = phone.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
    return /^09[0-9]{9}$/.test(cleaned);
  };

  const parseDurationToDays = (durationStr: string) => {
    if (!durationStr) return 30;
    const normalized = durationStr.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
    const numMatch = normalized.match(/\d+/);
    const num = numMatch ? parseInt(numMatch[0]) : 30;

    if (normalized.includes("ماه")) {
      return num * 30;
    } else if (normalized.includes("روز")) {
      return num;
    } else if (normalized.includes("سال")) {
      return num * 365;
    }
    return 30;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let hasError = false;
    const newErrors = { fullName: "", phoneNumber: "" };

    if (!fullName.trim()) {
      newErrors.fullName = "لطفاً نام و نام خانوادگی را وارد کنید.";
      hasError = true;
    }

    if (!phoneNumber || !phoneNumber.trim()) {
      newErrors.phoneNumber = "لطفاً شماره همراه را وارد کنید.";
      hasError = true;
    } else if (!isValidIranianMobile(phoneNumber)) {
      newErrors.phoneNumber = "شماره موبایل نامعتبر است (باید ۱۱ رقم و با 09 شروع شود).";
      hasError = true;
    }

    setErrors(newErrors);
    if (hasError) return;

    const targetPkg = packagesList.find(
      (p) => `${p.sportName} (${p.packageType}) — ${p.duration}` === selectedPackageName
    );
    const packageDurationText = targetPkg ? targetPkg.duration : "30 روزه";

    let calculatedDays = memberToEdit.daysRemaining;
    if (status === "ACTIVE" || status === "active") {
      calculatedDays = parseDurationToDays(packageDurationText);
    } else if (status === "WARNING") {
      calculatedDays = 5;
    } else if (status === "EXPIRED" || status === "expired") {
      calculatedDays = 0;
    }

    const updatedMember: Member = {
      ...memberToEdit,
      fullName: fullName.trim(),
      phoneNumber: phoneNumber.trim(),
      mobile: phoneNumber.trim(),
      packageName: selectedPackageName,
      status: status,
      daysRemaining: calculatedDays,
    };

    onUpdateMember(updatedMember);
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#1d2028] p-6 rounded-3xl border border-[#3f4454] shadow-xl">
        <div>
          <h3 className="text-xl font-black text-[#b4fe6e]">ویرایش اطلاعات ورزشکار</h3>
          <p className="text-xs text-[#8da963] mt-1">ویرایش اطلاعات حساب کاربر: {memberToEdit.fullName}</p>
        </div>
        <button
          onClick={onCancel}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm bg-[#23262f] border border-[#3f4454] text-[#b4fe6e] hover:border-[#b4fe6e]/50 transition-all cursor-pointer shrink-0"
        >
          <ArrowRight className="w-4 h-4" />
          بازگشت به لیست اعضا
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 sm:p-8 rounded-3xl bg-[#1d2028] border border-[#3f4454] shadow-xl space-y-6 max-w-3xl mx-auto" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#8da963] block">نام و نام خانوادگی:</label>
            <div className="relative">
              <input 
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) setErrors({ ...errors, fullName: "" });
                }}
                className={`w-full bg-[#23262f] border rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] focus:outline-none transition-all ${
                  errors.fullName ? "border-red-500" : "border-[#3f4454] focus:border-[#b4fe6e]"
                }`}
              />
              <User className="w-4 h-4 text-[#8da963] absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
            {errors.fullName && <span className="text-[11px] text-red-400 block mt-1 font-bold">{errors.fullName}</span>}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-[#8da963] block">شماره همراه:</label>
            <div className="relative">
              <input 
                type="text"
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value);
                  if (errors.phoneNumber) setErrors({ ...errors, phoneNumber: "" });
                }}
                className={`w-full bg-[#23262f] border rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] font-mono focus:outline-none transition-all ${
                  errors.phoneNumber ? "border-red-500" : "border-[#3f4454] focus:border-[#b4fe6e]"
                }`}
                dir="ltr"
              />
              <Smartphone className="w-4 h-4 text-[#8da963] absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
            {errors.phoneNumber && <span className="text-[11px] text-red-400 block mt-1 font-bold">{errors.phoneNumber}</span>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#8da963] block">پکیج تمرینی:</label>
            <select 
              value={selectedPackageName}
              onChange={(e) => setSelectedPackageName(e.target.value)}
              className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e]"
            >
              {packagesList.length > 0 ? (
                packagesList.map((pkg) => {
                  const pName = `${pkg.sportName} (${pkg.packageType}) — ${pkg.duration}`;
                  return (
                    <option key={pkg.id} value={pName} className="bg-[#1d2028] text-[#b4fe6e]">
                      {pName}
                    </option>
                  );
                })
              ) : (
                <option value={memberToEdit.packageName} className="bg-[#1d2028] text-[#b4fe6e]">
                  {memberToEdit.packageName || "بدون پکیج"}
                </option>
              )}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-[#8da963] block">وضعیت اشتراک:</label>
            <select 
              value={status}
              onChange={(e) => setStatus(e.target.value as SubscriptionStatus)}
              className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e]"
            >
              <option value="ACTIVE" className="bg-[#1d2028] text-[#b4fe6e]">فعال</option>
              <option value="WARNING" className="bg-[#1d2028] text-[#b4fe6e]">رو به اتمام</option>
              <option value="EXPIRED" className="bg-[#1d2028] text-[#b4fe6e]">منقضی شده</option>
            </select>
          </div>
        </div>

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
            className="flex items-center gap-2 px-8 py-3 rounded-2xl font-black text-sm bg-[#b4fe6e] text-[#23262f] border-0 cursor-pointer shadow-lg hover:opacity-95"
          >
            <Save className="w-4 h-4" />
            ذخیره تغییرات
          </button>
        </div>
      </form>
    </div>
  );
}