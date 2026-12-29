"use client";

import React, { useState } from "react";
import { ArrowRight, Save, Smartphone, User } from "lucide-react";
import { Trainer } from "@/types/manager";

interface EditTrainerFormProps {
  trainerToEdit: Trainer;
  sportsList: string[];
  onUpdateTrainer: (updatedTrainer: Trainer) => void;
  onCancel: () => void;
}

export default function EditTrainerForm({
  trainerToEdit,
  sportsList,
  onUpdateTrainer,
  onCancel,
}: EditTrainerFormProps) {
  const [fullName, setFullName] = useState(trainerToEdit.fullName || "");
  const [mobile, setMobile] = useState(trainerToEdit.mobile || "");
  const [nationalId, setNationalId] = useState(trainerToEdit.nationalId || "");
  const [specialty, setSpecialty] = useState(trainerToEdit.specialty || (sportsList[0] || "بدنسازی"));
  const [contractType, setContractType] = useState(trainerToEdit.contractType || "درصدی");
  const [status, setStatus] = useState<"active" | "inactive">(trainerToEdit.status || "active");
  const [joinDate] = useState(trainerToEdit.joinDate || "۱۴۰۵/۰۲/۰۱");

  const [errors, setErrors] = useState({ fullName: "", mobile: "", nationalId: "" });

  const normalizeDigits = (str: string) => {
    return str.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
              .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  };

  const handleMobileChange = (val: string) => {
    const cleaned = normalizeDigits(val).replace(/[^0-9]/g, "");
    if (cleaned.length <= 11) {
      setMobile(cleaned);
      if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: "" }));
    }
  };

  const handleNationalIdChange = (val: string) => {
    const cleaned = normalizeDigits(val).replace(/[^0-9]/g, "");
    if (cleaned.length <= 10) {
      setNationalId(cleaned);
      if (errors.nationalId) setErrors((prev) => ({ ...prev, nationalId: "" }));
    }
  };

  const isValidIranianMobile = (phone: string) => {
    if (!phone) return false;
    const cleaned = normalizeDigits(phone);
    return /^09[0-9]{9}$/.test(cleaned);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let hasError = false;
    const newErrors = { fullName: "", mobile: "", nationalId: "" };

    if (!fullName.trim()) {
      newErrors.fullName = "لطفاً نام و نام خانوادگی مربی را وارد کنید.";
      hasError = true;
    }

    if (!mobile || !mobile.trim()) {
      newErrors.mobile = "لطفاً شماره همراه مربی را وارد کنید.";
      hasError = true;
    } else if (!isValidIranianMobile(mobile)) {
      newErrors.mobile = "شماره موبایل نامعتبر است (باید ۱۱ رقم و با 09 شروع شود).";
      hasError = true;
    }

    if (!nationalId.trim()) {
      newErrors.nationalId = "لطفاً کد ملی مربی را وارد کنید.";
      hasError = true;
    } else if (nationalId.trim().length !== 10) {
      newErrors.nationalId = "کد ملی باید دقیقاً ۱۰ رقم باشد.";
      hasError = true;
    }

    setErrors(newErrors);
    if (hasError) return;

    const updatedTrainer: Trainer = {
      ...trainerToEdit,
      fullName: fullName.trim(),
      mobile: normalizeDigits(mobile.trim()),
      nationalId: normalizeDigits(nationalId.trim()),
      specialty,
      contractType,
      status,
      joinDate,
    };

    onUpdateTrainer(updatedTrainer);
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#1d2028] p-6 rounded-3xl border border-[#3f4454] shadow-xl">
        <div>
          <h3 className="text-xl font-black text-[#b4fe6e]">ویرایش اطلاعات مربی</h3>
          <p className="text-xs text-[#8da963] mt-1">ویرایش اطلاعات حساب مربی: {trainerToEdit.fullName}</p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm bg-[#23262f] border border-[#3f4454] text-[#b4fe6e] hover:border-[#b4fe6e]/50 transition-all cursor-pointer shrink-0"
        >
          <ArrowRight className="w-4 h-4" />
          بازگشت به لیست مربیان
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
                inputMode="numeric"
                maxLength={11}
                value={mobile}
                onChange={(e) => handleMobileChange(e.target.value)}
                className={`w-full bg-[#23262f] border rounded-2xl px-4 py-3 pl-10 text-sm text-[#b4fe6e] font-mono focus:outline-none transition-all ${
                  errors.mobile ? "border-red-500" : "border-[#3f4454] focus:border-[#b4fe6e]"
                }`}
                dir="ltr"
              />
              <Smartphone className="w-4 h-4 text-[#8da963] absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
            {errors.mobile && <span className="text-[11px] text-red-400 block mt-1 font-bold">{errors.mobile}</span>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#8da963] block">کد ملی (الزامی - ۱۰ رقم):</label>
            <input 
              type="text"
              inputMode="numeric"
              maxLength={10}
              value={nationalId}
              onChange={(e) => handleNationalIdChange(e.target.value)}
              className={`w-full bg-[#23262f] border rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] font-mono focus:outline-none transition-all ${
                errors.nationalId ? "border-red-500" : "border-[#3f4454] focus:border-[#b4fe6e]"
              }`}
              dir="ltr"
            />
            {errors.nationalId && <span className="text-[11px] text-red-400 block mt-1 font-bold">{errors.nationalId}</span>}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-[#8da963] block">رشته تخصصی:</label>
            <select 
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e]"
            >
              {sportsList.length > 0 ? (
                sportsList.map((sport, idx) => (
                  <option key={idx} value={sport} className="bg-[#1d2028] text-[#b4fe6e]">
                    {sport}
                  </option>
                ))
              ) : (
                <option value={specialty} className="bg-[#1d2028] text-[#b4fe6e]">{specialty}</option>
              )}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#8da963] block">نوع قرارداد:</label>
            <select 
              value={contractType}
              onChange={(e) => setContractType(e.target.value)}
              className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e]"
            >
              <option value="درصدی" className="bg-[#1d2028] text-[#b4fe6e]">درصدی</option>
              <option value="حقوق ثابت" className="bg-[#1d2028] text-[#b4fe6e]">حقوق ثابت</option>
              <option value="جلسه‌ای" className="bg-[#1d2028] text-[#b4fe6e]">جلسه‌ای</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-[#8da963] block">وضعیت فعالیت:</label>
            <select 
              value={status}
              onChange={(e) => setStatus(e.target.value as "active" | "inactive")}
              className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e]"
            >
              <option value="active" className="bg-[#1d2028] text-[#b4fe6e]">فعال</option>
              <option value="inactive" className="bg-[#1d2028] text-[#b4fe6e]">غیرفعال</option>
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