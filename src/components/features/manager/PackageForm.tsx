"use client";

import React, { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Plus, Save, X } from "lucide-react";
import { packageFormSchema, type PackageFormValues } from "@/lib/validators";
import { DURATION_UNITS } from "@/lib/constants";
import { Button, Card, Input, PageHeader } from "@/components/ui";
import { CurrencyInput, FormInput, FormSelect, FormSwitch } from "@/components/forms";
import type { SportOrTypeItem, WorkoutPackage } from "@/types";

interface PackageFormProps {
  mode: "create" | "edit";
  initialPackage?: WorkoutPackage;
  sports: SportOrTypeItem[];
  packageTypes: SportOrTypeItem[];
  onSubmit: (values: PackageFormValues) => Promise<void>;
  onCancel: () => void;
}

export function PackageForm({
  mode,
  initialPackage,
  sports,
  packageTypes,
  onSubmit,
  onCancel,
}: PackageFormProps) {
  const activeSports = sports.filter((s) => s.active);
  const activeTypes = packageTypes.filter((t) => t.active);
  const [featureDraft, setFeatureDraft] = useState("");

  const {
    control,
    handleSubmit,
    setValue,
    formState: { isSubmitting },
  } = useForm<PackageFormValues>({
    resolver: zodResolver(packageFormSchema),
    defaultValues: {
      title: initialPackage?.title || "",
      sportName: initialPackage?.sportName || activeSports[0]?.name || "بدنسازی",
      packageType: initialPackage?.packageType || activeTypes[0]?.name || "VIP",
      durationValue: initialPackage?.durationValue ?? 1,
      durationUnit: initialPackage?.durationUnit || "ماه",
      priceAmount: initialPackage?.priceAmount ?? 2000000,
      features: initialPackage?.features || [],
      active: initialPackage?.active ?? true,
    },
  });

  const features = useWatch({ control, name: "features" }) || [];

  const handleAddFeature = () => {
    const trimmed = featureDraft.trim();
    if (!trimmed) return;
    if (!features.includes(trimmed)) {
      setValue("features", [...features, trimmed]);
    }
    setFeatureDraft("");
  };

  const handleRemoveFeature = (idx: number) => {
    setValue(
      "features",
      features.filter((_, i) => i !== idx)
    );
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        title={mode === "create" ? "افزودن پکیج تمرینی جدید" : "ویرایش پکیج تمرینی"}
        description="تنظیم رشته، نوع ارائه، مدت اعتبار، شهریه و امکانات پکیج"
        actions={
          <Button variant="secondary" onClick={onCancel} leftIcon={<ArrowRight className="w-4 h-4" />}>
            بازگشت به لیست
          </Button>
        }
      />

      <Card padding="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <FormInput
            control={control}
            name="title"
            label="عنوان نمایشی پکیج (اختیاری)"
            placeholder="مثلاً: پکیج طلایی تابستانه"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormSelect
              control={control}
              name="sportName"
              label="رشته ورزشی"
              options={activeSports.map((s) => ({ value: s.name, label: s.name }))}
              required
            />
            <FormSelect
              control={control}
              name="packageType"
              label="نوع ارائه"
              options={activeTypes.map((t) => ({ value: t.name, label: t.name }))}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormInput
              control={control}
              name="durationValue"
              label="مدت زمان"
              digitsOnly
              maxDigits={3}
              required
            />
            <FormSelect
              control={control}
              name="durationUnit"
              label="واحد مدت"
              options={DURATION_UNITS.map((u) => ({ value: u, label: u === "روز" ? "روزه" : u === "ماه" ? "ماهه" : "ساله" }))}
              required
            />
            <CurrencyInput control={control} name="priceAmount" label="شهریه پکیج" required />
          </div>

          <div className="space-y-3 p-4 rounded-2xl bg-background border border-border/70">
            <span className="text-xs font-bold text-text-subtle block">ویژگی‌ها و امکانات پکیج</span>
            <div className="flex gap-2">
              <Input
                value={featureDraft}
                onChange={(e) => setFeatureDraft(e.target.value)}
                placeholder="مثلاً: برنامه غذایی اختصاصی"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddFeature();
                  }
                }}
              />
              <Button variant="outline" onClick={handleAddFeature} leftIcon={<Plus className="w-4 h-4" />}>
                افزودن
              </Button>
            </div>
            {features.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {features.map((feat, idx) => (
                  <span
                    key={`${feat}-${idx}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 border border-primary/25 text-primary text-xs font-bold"
                  >
                    {feat}
                    <button
                      type="button"
                      onClick={() => handleRemoveFeature(idx)}
                      className="text-danger hover:opacity-80 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-background border border-border/70">
            <FormSwitch
              control={control}
              name="active"
              label="وضعیت پکیج"
              description="پکیج‌های غیرفعال در فرم ثبت‌نام جدید نمایش داده نمی‌شوند."
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/60">
            <Button variant="secondary" onClick={onCancel}>
              انصراف
            </Button>
            <Button type="submit" isLoading={isSubmitting} leftIcon={<Save className="w-4 h-4" />}>
              {mode === "create" ? "ایجاد پکیج" : "ذخیره تغییرات"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
