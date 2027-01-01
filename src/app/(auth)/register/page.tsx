"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { User, Phone, Lock, UserPlus } from "lucide-react";
import { registerSchema, type RegisterInput } from "@/lib/validators";
import { APP_ROUTES } from "@/lib/constants";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { Button, useToast } from "@/components/ui";
import { FormInput } from "@/components/forms";
import type { User as UserType } from "@/types";

export default function RegisterPage() {
  const router = useRouter();
  const toast = useToast();

  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: RegisterInput) => {
    try {
      const data = await apiClient.post<{ user: UserType; redirectTo: string }>(
        "/api/auth/register",
        values
      );
      toast.success("حساب کاربری شما با موفقیت ساخته شد!");
      router.replace(data.redirectTo);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.fieldErrors) {
          Object.entries(err.fieldErrors).forEach(([key, msg]) => {
            if (key === "fullName" || key === "phone" || key === "password" || key === "confirmPassword") {
              setError(key, { message: msg });
            }
          });
        }
        toast.error(err.message);
      } else {
        toast.error("خطایی در ثبت‌نام رخ داد.");
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center sm:text-right">
        <h1 className="text-2xl font-black text-primary">ثبت‌نام ورزشکار جدید</h1>
        <p className="text-xs sm:text-sm text-text-subtle">
          با ایجاد حساب کاربری، یک اشتراک آزمایشی ۷ روزه فعال می‌شود.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormInput
          control={control}
          name="fullName"
          label="نام و نام خانوادگی"
          placeholder="مثال: سارا محمدی"
          startIcon={<User className="w-4 h-4" />}
          required
        />
        <FormInput
          control={control}
          name="phone"
          label="شماره همراه"
          placeholder="09123456789"
          dir="ltr"
          className="text-left font-mono"
          digitsOnly
          maxDigits={11}
          startIcon={<Phone className="w-4 h-4" />}
          required
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormInput
            control={control}
            name="password"
            label="رمز عبور"
            type="password"
            placeholder="حداقل ۶ کاراکتر"
            dir="ltr"
            className="text-left"
            startIcon={<Lock className="w-4 h-4" />}
            required
          />
          <FormInput
            control={control}
            name="confirmPassword"
            label="تکرار رمز عبور"
            type="password"
            placeholder="تکرار رمز"
            dir="ltr"
            className="text-left"
            startIcon={<Lock className="w-4 h-4" />}
            required
          />
        </div>

        <Button
          type="submit"
          size="lg"
          className="w-full mt-2"
          isLoading={isSubmitting}
          leftIcon={<UserPlus className="w-4 h-4" />}
        >
          تکمیل ثبت‌نام و ورود
        </Button>
      </form>

      <p className="text-center text-xs text-text-subtle">
        قبلاً ثبت‌نام کرده‌اید؟{" "}
        <Link href={APP_ROUTES.login} className="text-primary font-black hover:underline">
          ورود به حساب کاربری
        </Link>
      </p>
    </div>
  );
}
