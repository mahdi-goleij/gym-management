"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  PlusCircle,
  AlertTriangle,
  Plus,
  Trash2,
} from "lucide-react";
import { WorkoutPackage } from "@/types/manager";
import Link from "next/link";

interface AddPackageFormProps {
  sportsList: string[];
  packageTypesList: string[];
  packagesList?: WorkoutPackage[]; // اضافه شده برای رفع ارور تایپ‌اسکریپت
  onSavePackage: (newPackage: WorkoutPackage) => void;
  onCancel: () => void;
}

export default function AddPackageForm({
  sportsList,
  packageTypesList,
  packagesList = [],
  onSavePackage,
  onCancel,
}: AddPackageFormProps) {
  const hasNoOptions = sportsList.length === 0 || packageTypesList.length === 0;

  const [sportName, setSportName] = useState(sportsList[0] || "");
  const [subName, setSubName] = useState(""); // اسم مستعار یا عنوان دلخواه اختیاری (مثل: بانوان)
  const [packageType, setPackageType] = useState(packageTypesList[0] || ""); // نوع ارائه / سطح (مثل: VIP)

  const [durationNum, setDurationNum] = useState("1");
  const [durationUnit, setDurationUnit] = useState("ماهه");

  const [price, setPrice] = useState("");

  // مدیریت ویژگی‌ها به صورت آرایه پویا
  const [features, setFeatures] = useState<string[]>([""]);

  const [error, setError] = useState("");

  const handlePriceInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/[^0-9۰-۹]/g, "");
    const englishNumber = rawValue.replace(/[۰-۹]/g, (d) =>
      String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)),
    );
    if (!englishNumber) {
      setPrice("");
      return;
    }
    setPrice(Number(englishNumber).toLocaleString("fa-IR"));
  };

  const handleDurationNumInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/[^0-9۰-۹]/g, "");
    const englishNumber = rawValue.replace(/[۰-۹]/g, (d) =>
      String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)),
    );
    setDurationNum(englishNumber);
  };

  const handleAddFeature = () => {
    setFeatures([...features, ""]);
  };

  const handleRemoveFeature = (index: number) => {
    if (features.length === 1) {
      setError("حداقل وارد کردن یک ویژگی الزامی است.");
      return;
    }
    const updated = features.filter((_, i) => i !== index);
    setFeatures(updated);
    setError("");
  };

  const handleFeatureChange = (index: number, value: string) => {
    const updated = [...features];
    updated[index] = value;
    setFeatures(updated);
    if (error) setError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasNoOptions) {
      setError("باید حداقل یک رشته ورزشی و یک نوع ارائه اضافه کنید.");
      return;
    }
    if (!price.trim()) {
      setError("لطفاً مبلغ پکیج را وارد کنید.");
      return;
    }
    if (!durationNum.trim() || Number(durationNum) <= 0) {
      setError("لطفاً یک مدت زمان معتبر وارد کنید.");
      return;
    }

    const validFeatures = features
      .map((f) => f.trim())
      .filter((f) => f.length > 0);
    if (validFeatures.length === 0) {
      setError("لطفاً حداقل یک ویژگی معتبر برای پکیج وارد کنید.");
      return;
    }

    const baseSport = sportName || sportsList[0];
    const trimmedSub = subName.trim();

    // ترکیب هوشمند نام ورزش و اسم مستعار دلخواه
    const finalSportName = trimmedSub
      ? `${baseSport} (${trimmedSub})`
      : baseSport;
    const finalDuration = `${durationNum} ${durationUnit}`;

    const newPackage: WorkoutPackage = {
      id: `pkg-${Date.now()}`,
      sportName: finalSportName,
      packageType: packageType || packageTypesList[0],
      duration: finalDuration,
      price: `${price} تومان`,
      features: validFeatures,
    };

    onSavePackage(newPackage);
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#1d2028] p-6 rounded-3xl border border-[#3f4454] shadow-xl">
        <div>
          <h3 className="text-xl font-black text-[#b4fe6e]">
            تعریف پکیج ورزشی جدید
          </h3>
          <p className="text-xs text-[#8da963] mt-1">
            مشخصات کامل پکیج جدید را وارد کنید
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm bg-[#23262f] border border-[#3f4454] text-[#b4fe6e] hover:border-[#b4fe6e]/50 transition-all cursor-pointer shrink-0"
        >
          <ArrowRight className="w-4 h-4" />
          بازگشت به لیست پکیج‌ها
        </button>
      </div>

      {hasNoOptions && (
        <div className="p-5 rounded-3xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 shrink-0 text-amber-400" />
            <span>
              باید حداقل یک رشته ورزشی و یک نوع ارائه اضافه کنید تا بتوانید پکیج
              بسازید.
            </span>
          </div>
          <Link
            href="/dashboard/manager/sports-types"
            className="px-5 py-2.5 rounded-2xl bg-[#b4fe6e] text-[#23262f] font-black text-xs shrink-0 hover:opacity-95 transition-all"
          >
            مدیریت رشته‌ها و نوع ارائه
          </Link>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="p-6 sm:p-8 rounded-3xl bg-[#1d2028] border border-[#3f4454] shadow-xl space-y-6 max-w-3xl mx-auto"
        noValidate
      >
        {/* ردیف اول: رشته ورزشی و اسم مستعار اختیاری */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#8da963] block">
              رشته ورزشی اصلی:
            </label>
            <select
              value={sportName}
              onChange={(e) => setSportName(e.target.value)}
              disabled={sportsList.length === 0}
              className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e] disabled:opacity-50"
            >
              {sportsList.length > 0 ? (
                sportsList.map((sport, idx) => (
                  <option
                    key={idx}
                    value={sport}
                    className="bg-[#1d2028] text-[#b4fe6e]"
                  >
                    {sport}
                  </option>
                ))
              ) : (
                <option value="">رشته ورزشی وجود ندارد</option>
              )}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-[#8da963] block">
              اسم مستعار / عنوان دلخواه (اختیاری):
            </label>
            <input
              type="text"
              placeholder="مثل: بانوان، مقدماتی، ویژه..."
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] placeholder:text-[#8da963]/50 focus:outline-none focus:border-[#b4fe6e] transition-all"
            />
          </div>
        </div>

        {/* ردیف دوم: نوع ارائه و مدت زمان */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#8da963] block">
              نوع ارائه (سطح پکیج):
            </label>
            <select
              value={packageType}
              onChange={(e) => setPackageType(e.target.value)}
              disabled={packageTypesList.length === 0}
              className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e] disabled:opacity-50"
            >
              {packageTypesList.length > 0 ? (
                packageTypesList.map((type, idx) => (
                  <option
                    key={idx}
                    value={type}
                    className="bg-[#1d2028] text-[#b4fe6e]"
                  >
                    {type}
                  </option>
                ))
              ) : (
                <option value="">نوع ارائه وجود ندارد</option>
              )}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-[#8da963] block">
              مدت زمان اعتبار:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="عدد (مثل: ۱ یا ۳۰)"
                value={durationNum}
                onChange={handleDurationNumInput}
                className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] font-mono focus:outline-none focus:border-[#b4fe6e]"
                dir="ltr"
              />
              <select
                value={durationUnit}
                onChange={(e) => setDurationUnit(e.target.value)}
                className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e]"
              >
                <option value="روزه" className="bg-[#1d2028] text-[#b4fe6e]">
                  روزه
                </option>
                <option value="ماهه" className="bg-[#1d2028] text-[#b4fe6e]">
                  ماهه
                </option>
                <option value="ساله" className="bg-[#1d2028] text-[#b4fe6e]">
                  ساله
                </option>
              </select>
            </div>
          </div>
        </div>

        {/* ردیف سوم: مبلغ */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-[#8da963] block">
            مبلغ پکیج (تومان):
          </label>
          <input
            type="text"
            placeholder="مثل: ۲,۵۰۰,۰۰۰"
            value={price}
            onChange={(e) => {
              handlePriceInput(e);
              if (error) setError("");
            }}
            className={`w-full bg-[#23262f] border rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] font-mono placeholder:text-[#8da963]/50 focus:outline-none transition-all ${
              error
                ? "border-red-500"
                : "border-[#3f4454] focus:border-[#b4fe6e]"
            }`}
          />
        </div>

        {/* بخش ویژگی‌های پویا */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#8da963] block">
              ویژگی‌های پکیج (حداقل یک مورد الزامی):
            </label>
            <button
              type="button"
              onClick={handleAddFeature}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#23262f] border border-[#3f4454] text-[#b4fe6e] text-xs font-bold hover:border-[#b4fe6e]/50 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              افزودن ویژگی جدید
            </button>
          </div>

          <div className="space-y-2.5">
            {features.map((feature, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  type="text"
                  value={feature}
                  onChange={(e) => handleFeatureChange(index, e.target.value)}
                  placeholder={`ویژگی شماره ${index + 1} (مثل: کمد اختصاصی، برنامه تمرینی...)`}
                  className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] placeholder:text-[#8da963]/50 focus:outline-none focus:border-[#b4fe6e] transition-all"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveFeature(index)}
                  className="p-3 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all cursor-pointer shrink-0"
                  title="حذف این ویژگی"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold text-center">
            {error}
          </div>
        )}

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
            disabled={hasNoOptions}
            className="flex items-center gap-2 px-8 py-3 rounded-2xl font-black text-sm bg-[#b4fe6e] text-[#23262f] border-0 cursor-pointer shadow-lg hover:opacity-95 disabled:opacity-50"
          >
            <PlusCircle className="w-4 h-4" />
            ثبت و ایجاد پکیج جدید
          </button>
        </div>
      </form>
    </div>
  );
}