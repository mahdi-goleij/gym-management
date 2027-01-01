"use client";

import React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Save } from "lucide-react";
import { trainerFormSchema, type TrainerFormValues } from "@/lib/validators";
import { CONTRACT_TYPES } from "@/lib/constants";
import { Button, Card, PageHeader } from "@/components/ui";
import { CurrencyInput, FormInput, FormSelect, FormTextarea } from "@/components/forms";
import type { SportOrTypeItem, Trainer } from "@/types";

interface TrainerFormProps {
  mode: "create" | "edit";
  initialTrainer?: Trainer;
  sports: SportOrTypeItem[];
  onSubmit: (values: TrainerFormValues) => Promise<void>;
  onCancel: () => void;
}

export function TrainerForm({
  mode,
  initialTrainer,
  sports,
  onSubmit,
  onCancel,
}: TrainerFormProps) {
  const activeSports = sports.filter((s) => s.active);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<TrainerFormValues>({
    resolver: zodResolver(trainerFormSchema),
    defaultValues: {
      fullName: initialTrainer?.fullName || "",
      mobile: initialTrainer?.mobile || "",
      nationalId: initialTrainer?.nationalId || "",
      specialty: initialTrainer?.specialty || activeSports[0]?.name || "بدنسازی",
      contractType: initialTrainer?.contractType || "درصدی",
      commissionPercent: initialTrainer?.commissionPercent ?? 30,
      baseSalary: initialTrainer?.baseSalary ?? 0,
      experienceYears: initialTrainer?.experienceYears ?? 2,
      bio: initialTrainer?.bio || "",
      status: initialTrainer?.status || "active",
    },
  });

  const contractType = useWatch({ control, name: "contractType" });

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        title={mode === "create" ? "افزودن مربی جدید" : `ویرایش مربی: ${initialTrainer?.fullName || ""}`}
        description="ثبت مشخصات تخصصی، نوع قرارداد، درصد پورسانت و وضعیت همکاری"
        actions={
          <Button variant="secondary" onClick={onCancel} leftIcon={<ArrowRight className="w-4 h-4" />}>
            بازگشت به لیست
          </Button>
        }
      />

      <Card padding="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput control={control} name="fullName" label="نام و نام خانوادگی مربی" placeholder="مثلاً: استاد رضا اکبری" required />
            <FormInput
              control={control}
              name="mobile"
              label="شماره همراه"
              placeholder="09123456789"
              dir="ltr"
              className="text-left font-mono"
              digitsOnly
              maxDigits={11}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              control={control}
              name="nationalId"
              label="کد ملی (۱۰ رقم)"
              placeholder="0012345678"
              dir="ltr"
              className="text-left font-mono"
              digitsOnly
              maxDigits={10}
              required
            />
            <FormSelect
              control={control}
              name="specialty"
              label="رشته تخصصی"
              options={activeSports.map((s) => ({ value: s.name, label: s.name }))}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormSelect
              control={control}
              name="contractType"
              label="نوع قرارداد"
              options={CONTRACT_TYPES.map((c) => ({ value: c, label: c }))}
              required
            />
            <FormInput
              control={control}
              name="experienceYears"
              label="سابقه فعالیت (سال)"
              digitsOnly
              maxDigits={2}
            />
            <FormSelect
              control={control}
              name="status"
              label="وضعیت همکاری"
              options={[
                { value: "active", label: "فعال" },
                { value: "inactive", label: "غیرفعال" },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(contractType === "درصدی" || contractType === "جلسه‌ای") && (
              <FormInput
                control={control}
                name="commissionPercent"
                label="درصد پورسانت (۰ تا ۱۰۰)"
                digitsOnly
                maxDigits={3}
                hint="مبنای محاسبه تسویه‌حساب در بخش امور مالی"
              />
            )}
            {(contractType === "حقوق ثابت" || contractType === "جلسه‌ای") && (
              <CurrencyInput control={control} name="baseSalary" label="حقوق / مبلغ پایه" />
            )}
          </div>

          <FormTextarea
            control={control}
            name="bio"
            label="بیوگرافی و مدارک (اختیاری)"
            placeholder="توضیحات کوتاه درباره سوابق و تخصص مربی..."
            rows={3}
          />

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/60">
            <Button variant="secondary" onClick={onCancel}>
              انصراف
            </Button>
            <Button type="submit" isLoading={isSubmitting} leftIcon={<Save className="w-4 h-4" />}>
              {mode === "create" ? "ثبت مربی جدید" : "ذخیره تغییرات"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
