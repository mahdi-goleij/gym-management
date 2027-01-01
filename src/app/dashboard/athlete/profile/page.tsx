"use client";

import React from "react";
import { useAuth } from "@/hooks";
import { PageHeader, PageSkeleton } from "@/components/ui";
import { ProfileSettingsForm } from "@/components/features/shared/ProfileSettingsForm";

export default function AthleteProfilePage() {
  const { user, isLoading, refreshUser } = useAuth();

  if (isLoading || !user) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="پروفایل کاربری ورزشکار"
        description="ویرایش نام، شماره همراه و رمز عبور ورود به سامانه"
      />
      <ProfileSettingsForm user={user} onUpdated={() => void refreshUser()} />
    </div>
  );
}
