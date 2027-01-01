"use client";

import React, { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Save } from "lucide-react";
import { memberFormSchema, type MemberFormValues } from "@/lib/validators";
import { PAYMENT_METHODS } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";
import { Button, Card, PageHeader } from "@/components/ui";
import { CurrencyInput, FormInput, FormSelect, FormTextarea } from "@/components/forms";
import type { Member, SportOrTypeItem, Trainer, WorkoutPackage } from "@/types";

interface MemberFormProps {
  mode: "create" | "edit";
  initialMember?: Member;
  sports: SportOrTypeItem[];
  packages: WorkoutPackage[];
  trainers: Trainer[];
  onSubmit: (values: MemberFormValues) => Promise<void>;
  onCancel: () => void;
}

export function MemberForm({
  mode,
  initialMember,
  sports,
  packages,
  trainers,
  onSubmit,
  onCancel,
}: MemberFormProps) {
  const activeSports = sports.filter((s) => s.active);
  const {
    control,
    handleSubmit,
    setValue,
    formState: { isSubmitting },
  } = useForm<MemberFormValues>({
    resolver: zodResolver(memberFormSchema),
    defaultValues: {
      fullName: initialMember?.fullName || "",
      phoneNumber: initialMember?.phoneNumber || "",
      nationalId: initialMember?.nationalId || "",
      sportName: initialMember?.sportName || activeSports[0]?.name || "",
      packageId: initialMember?.packageId || "",
      trainerId: initialMember?.trainerId || "",
      paidAmount: initialMember?.paidAmount ?? 0,
      paymentMethod: "کارت‌خوان",
      notes: initialMember?.notes || "",
    },
  });

  const selectedSport = useWatch({ control, name: "sportName" });
  const selectedPackageId = useWatch({ control, name: "packageId" });

  const filteredPackages = packages.filter(
    (p) => p.active && (!selectedSport || p.sportName === selectedSport)
  );
  const activeTrainers = trainers.filter((t) => t.status === "active");
  const selectedPkg = packages.find((p) => p.id === selectedPackageId);

  useEffect(() => {
    if (mode === "create" && selectedPkg) {
      setValue("paidAmount", selectedPkg.priceAmount);
    }
  }, [mode, selectedPkg, setValue]);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        title={mode === "create" ? "افزودن ورزشکار جدید" : `ویرایش اطلاعات ${initialMember?.fullName || ""}`}
        description={
          mode === "create"
            ? "با ثبت ورزشکار، فاکتور شهریه به‌صورت خودکار در امور مالی ایجاد می‌شود."
            : "ویرایش مشخصات فردی، پکیج و مربی اختصاصی ورزشکار"
        }
        actions={
          <Button variant="secondary" onClick={onCancel} leftIcon={<ArrowRight className="w-4 h-4" />}>
            بازگشت به لیست
          </Button>
        }
      />

      <Card padding="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput control={control} name="fullName" label="نام و نام خانوادگی" placeholder="مثلاً: سارا محمدی" required />
            <FormInput
              control={control}
              name="phoneNumber"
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
              label="کد ملی (اختیاری)"
              placeholder="0012345678"
              dir="ltr"
              className="text-left font-mono"
              digitsOnly
              maxDigits={10}
            />
            <FormSelect
              control={control}
              name="sportName"
              label="رشته ورزشی"
              placeholder="انتخاب رشته..."
              options={activeSports.map((s) => ({ value: s.name, label: s.name }))}
              onValueChange={() => setValue("packageId", "")}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormSelect
              control={control}
              name="packageId"
              label="پکیج تمرینی"
              placeholder={
                filteredPackages.length > 0
                  ? "انتخاب پکیج..."
                  : "برای این رشته پکیجی تعریف نشده"
              }
              options={filteredPackages.map((pkg) => ({
                value: pkg.id,
                label: `${pkg.sportName} (${pkg.packageType}) — ${pkg.duration} — ${formatCurrency(pkg.priceAmount)}`,
              }))}
              required
            />
            <FormSelect
              control={control}
              name="trainerId"
              label="مربی اختصاصی (اختیاری)"
              placeholder="بدون مربی (تمرین آزاد)"
              options={activeTrainers.map((tr) => ({
                value: tr.id,
                label: `${tr.fullName} (${tr.specialty})`,
              }))}
            />
          </div>

          {mode === "create" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CurrencyInput
                control={control}
                name="paidAmount"
                label="مبلغ پرداخت‌شده"
                hint={selectedPkg ? `شهریه کامل پکیج: ${formatCurrency(selectedPkg.priceAmount)}` : undefined}
              />
              <FormSelect
                control={control}
                name="paymentMethod"
                label="روش پرداخت"
                options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
              />
            </div>
          ) : (
            <div className="p-3.5 rounded-2xl bg-surface-muted border border-border/70 text-xs text-text-subtle">
              مانده مالی فعلی — پرداخت‌شده:{" "}
              <strong className="text-success">{formatCurrency(initialMember?.paidAmount ?? 0)}</strong>
              {" • "}
              بدهی:{" "}
              <strong className="text-warning">{formatCurrency(initialMember?.debtAmount ?? 0)}</strong>
              <span className="block mt-1">
                برای جلوگیری از خطای حسابرسی، تمام تغییرات مالی و ثبت پرداخت فقط از بخش «امور مالی» انجام می‌شود.
              </span>
            </div>
          )}

          <FormTextarea
            control={control}
            name="notes"
            label="یادداشت / هدف تمرینی (اختیاری)"
            placeholder="مثلاً: سابقه مصدومیت، هدف کاهش وزن..."
            rows={2}
          />

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/60">
            <Button variant="secondary" onClick={onCancel}>
              انصراف
            </Button>
            <Button type="submit" isLoading={isSubmitting} leftIcon={<Save className="w-4 h-4" />}>
              {mode === "create" ? "ثبت ورزشکار و صدور فاکتور" : "ذخیره تغییرات"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
