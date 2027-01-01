"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useApiQuery } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { APP_ROUTES } from "@/lib/constants";
import type { MemberFormValues } from "@/lib/validators";
import { PageSkeleton, useToast } from "@/components/ui";
import { MemberForm } from "@/components/features/manager/MemberForm";
import type { SportOrTypeItem, Trainer, WorkoutPackage } from "@/types";

export default function CreateMemberPage() {
  const router = useRouter();
  const toast = useToast();
  const sportsQuery = useApiQuery<{ sports: SportOrTypeItem[] }>("/api/sports-types");
  const packagesQuery = useApiQuery<WorkoutPackage[]>("/api/packages");
  const trainersQuery = useApiQuery<Trainer[]>("/api/trainers");

  if (sportsQuery.isLoading || packagesQuery.isLoading || trainersQuery.isLoading) {
    return <PageSkeleton />;
  }

  const handleSubmit = async (values: MemberFormValues) => {
    try {
      await apiClient.post("/api/members", values);
      toast.success("ورزشکار جدید ثبت و فاکتور شهریه صادر شد.");
      router.push(APP_ROUTES.manager.members);
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ثبت ورزشکار.");
    }
  };

  return (
    <MemberForm
      mode="create"
      sports={sportsQuery.data?.sports || []}
      packages={packagesQuery.data || []}
      trainers={trainersQuery.data || []}
      onSubmit={handleSubmit}
      onCancel={() => router.push(APP_ROUTES.manager.members)}
    />
  );
}
