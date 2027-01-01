"use client";

import React from "react";
import { useAuth } from "@/hooks";
import { PageHeader, PageSkeleton } from "@/components/ui";
import { ProfileSettingsForm } from "@/components/features/shared/ProfileSettingsForm";

export default function TrainerProfilePage() {
  const { user, isLoading, refreshUser } = useAuth();

  if (isLoading || !user) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="پروفایل و امنیت حساب مربی"
        description="ویرایش مشخصات فردی و رمز عبور ورود به پنل"
      />
      <ProfileSettingsForm user={user} onUpdated={() => void refreshUser()} />
    </div>
  );
}
