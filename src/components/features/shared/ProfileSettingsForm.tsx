"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save, KeyRound } from "lucide-react";
import {
  profileUpdateSchema,
  changePasswordSchema,
  type ProfileUpdateInput,
  type ChangePasswordInput,
} from "@/lib/validators";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { Button, Card, useToast } from "@/components/ui";
import { FormInput } from "@/components/forms";
import type { User } from "@/types";

export function ProfileSettingsForm({
  user,
  onUpdated,
}: {
  user: User;
  onUpdated?: (updated: User) => void;
}) {
  const toast = useToast();

  const profileForm = useForm<ProfileUpdateInput>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: { fullName: user.fullName, phone: user.phone },
  });

  const passForm = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmNewPassword: "" },
  });

  useEffect(() => {
    profileForm.reset({ fullName: user.fullName, phone: user.phone });
  }, [user, profileForm]);

  const handleSaveProfile = async (values: ProfileUpdateInput) => {
    try {
      const updated = await apiClient.patch<User>("/api/auth/me", values);
      toast.success("اطلاعات پروفایل با موفقیت ذخیره شد.");
      onUpdated?.(updated);
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ذخیره پروفایل.");
    }
  };

  const handleChangePassword = async (values: ChangePasswordInput) => {
    try {
      await apiClient.post("/api/auth/password", values);
      toast.success("رمز عبور با موفقیت تغییر کرد.");
      passForm.reset();
    } catch (err) {
      if (err instanceof ApiClientError && err.fieldErrors?.currentPassword) {
        passForm.setError("currentPassword", { message: err.fieldErrors.currentPassword });
      }
      toast.error(err instanceof ApiClientError ? err.message : "خطا در تغییر رمز عبور.");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <h3 className="text-base font-black text-primary mb-4">اطلاعات حساب کاربری</h3>
        <form onSubmit={profileForm.handleSubmit(handleSaveProfile)} className="space-y-4">
          <FormInput control={profileForm.control} name="fullName" label="نام و نام خانوادگی" required />
          <FormInput
            control={profileForm.control}
            name="phone"
            label="شماره همراه"
            dir="ltr"
            className="text-left font-mono"
            digitsOnly
            maxDigits={11}
            required
          />
          <Button
            type="submit"
            isLoading={profileForm.formState.isSubmitting}
            leftIcon={<Save className="w-4 h-4" />}
          >
            ذخیره مشخصات
          </Button>
        </form>
      </Card>

      <Card>
        <h3 className="text-base font-black text-primary mb-4">تغییر رمز عبور</h3>
        <form onSubmit={passForm.handleSubmit(handleChangePassword)} className="space-y-4">
          <FormInput
            control={passForm.control}
            name="currentPassword"
            label="رمز عبور فعلی"
            type="password"
            dir="ltr"
            className="text-left"
            required
          />
          <FormInput
            control={passForm.control}
            name="newPassword"
            label="رمز عبور جدید"
            type="password"
            dir="ltr"
            className="text-left"
            required
          />
          <FormInput
            control={passForm.control}
            name="confirmNewPassword"
            label="تکرار رمز عبور جدید"
            type="password"
            dir="ltr"
            className="text-left"
            required
          />
          <Button
            type="submit"
            variant="outline"
            isLoading={passForm.formState.isSubmitting}
            leftIcon={<KeyRound className="w-4 h-4" />}
          >
            به‌روزرسانی رمز عبور
          </Button>
        </form>
      </Card>
    </div>
  );
}
