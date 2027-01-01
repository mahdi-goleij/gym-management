"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useApiQuery } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { APP_ROUTES } from "@/lib/constants";
import type { TrainerFormValues } from "@/lib/validators";
import { PageSkeleton, useToast } from "@/components/ui";
import { TrainerForm } from "@/components/features/manager/TrainerForm";
import type { SportOrTypeItem } from "@/types";

export default function CreateTrainerPage() {
  const router = useRouter();
  const toast = useToast();
  const sportsQuery = useApiQuery<{ sports: SportOrTypeItem[] }>("/api/sports-types");

  if (sportsQuery.isLoading) return <PageSkeleton />;

  const handleSubmit = async (values: TrainerFormValues) => {
    try {
      await apiClient.post("/api/trainers", values);
      toast.success("مربی جدید با موفقیت ثبت شد.");
      router.push(APP_ROUTES.manager.trainers);
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ثبت مربی.");
    }
  };

  return (
    <TrainerForm
      mode="create"
      sports={sportsQuery.data?.sports || []}
      onSubmit={handleSubmit}
      onCancel={() => router.push(APP_ROUTES.manager.trainers)}
    />
  );
}
