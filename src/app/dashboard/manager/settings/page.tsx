"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save, Building2, Sliders } from "lucide-react";
import { useApiQuery, useAuth } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { clubSettingsSchema, type ClubSettingsFormValues } from "@/lib/validators";
import { Button, Card, PageHeader, PageSkeleton, useToast } from "@/components/ui";
import { FormInput, FormSwitch, FormTextarea } from "@/components/forms";
import { ProfileSettingsForm } from "@/components/features/shared/ProfileSettingsForm";
import type { ClubSettings } from "@/types";

export default function ManagerSettingsPage() {
  const toast = useToast();
  const { user, refreshUser } = useAuth();
  const { data: settings, isLoading, refetch } = useApiQuery<ClubSettings>("/api/settings");

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<ClubSettingsFormValues>({
    resolver: zodResolver(clubSettingsSchema),
    defaultValues: {
      name: "",
      branchName: "",
      phone: "",
      address: "",
      instagram: "",
      workingHours: "",
      currencyLabel: "تومان",
      autoReminderDays: 7,
      features: {
        buffet: true,
        lockers: true,
        smsReminders: true,
        privateCoach: true,
        onlinePayment: true,
      },
    },
  });

  useEffect(() => {
    if (settings) {
      reset({
        name: settings.name,
        branchName: settings.branchName,
        phone: settings.phone,
        address: settings.address,
        instagram: settings.instagram || "",
        workingHours: settings.workingHours,
        currencyLabel: settings.currencyLabel,
        autoReminderDays: settings.autoReminderDays,
        features: settings.features,
      });
    }
  }, [settings, reset]);

  const onSubmit = async (values: ClubSettingsFormValues) => {
    try {
      await apiClient.put("/api/settings", values);
      toast.success("تنظیمات باشگاه با موفقیت ذخیره شد.");
      await refetch();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ذخیره تنظیمات.");
    }
  };

  if (isLoading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="تنظیمات باشگاه و حساب مدیریت"
        description="ویرایش مشخصات شعبه، فعال/غیرفعال‌سازی ماژول‌ها و امنیت حساب کاربری"
      />

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-7 space-y-4">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <Building2 className="w-5 h-5 text-primary" />
            <h3 className="text-base font-black text-primary">اطلاعات پایه باشگاه</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput control={control} name="name" label="نام باشگاه" required />
            <FormInput control={control} name="branchName" label="نام شعبه" required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput control={control} name="phone" label="تلفن تماس" dir="ltr" className="text-left font-mono" required />
            <FormInput control={control} name="instagram" label="اینستاگرام" dir="ltr" className="text-left" />
          </div>
          <FormInput control={control} name="workingHours" label="ساعات کاری" required />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput control={control} name="currencyLabel" label="واحد پول" required />
            <FormInput
              control={control}
              name="autoReminderDays"
              label="آستانه هشدار انقضای اشتراک (روز)"
              digitsOnly
              maxDigits={2}
              required
            />
          </div>
          <FormTextarea control={control} name="address" label="نشانی کامل" rows={2} required />
        </Card>

        <Card className="xl:col-span-5 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <Sliders className="w-5 h-5 text-primary" />
              <h3 className="text-base font-black text-primary">ماژول‌ها و امکانات فعال</h3>
            </div>

            <div className="space-y-4">
              <FormSwitch
                control={control}
                name="features.buffet"
                label="مدیریت بوفه و فروشگاه"
                description="ثبت فروش مکمل، نوشیدنی و تجهیزات"
              />
              <FormSwitch
                control={control}
                name="features.lockers"
                label="مدیریت کمدهای اختصاصی"
                description="تخصیص و اجاره ماهانه کمد"
              />
              <FormSwitch
                control={control}
                name="features.smsReminders"
                label="یادآور خودکار پیامکی"
                description="هشدار پیش از پایان اعتبار اشتراک"
              />
              <FormSwitch
                control={control}
                name="features.privateCoach"
                label="سیستم مربی خصوصی"
                description="امکان تخصیص مربی و محاسبه پورسانت"
              />
              <FormSwitch
                control={control}
                name="features.onlinePayment"
                label="پرداخت آنلاین شهریه"
                description="نمایش گزینه تمدید آنلاین در پنل ورزشکار"
              />
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting} leftIcon={<Save className="w-4 h-4" />}>
            ذخیره تنظیمات باشگاه
          </Button>
        </Card>
      </form>

      {user && <ProfileSettingsForm user={user} onUpdated={() => void refreshUser()} />}
    </div>
  );
}
