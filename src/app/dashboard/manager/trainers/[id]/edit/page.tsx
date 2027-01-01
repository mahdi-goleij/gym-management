"use client";

import React from "react";
import { useParams, useRouter } from "next/navigation";
import { useApiQuery } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { APP_ROUTES } from "@/lib/constants";
import type { TrainerFormValues } from "@/lib/validators";
import { Button, EmptyState, PageSkeleton, useToast } from "@/components/ui";
import { TrainerForm } from "@/components/features/manager/TrainerForm";
import type { SportOrTypeItem, Trainer } from "@/types";

export default function EditTrainerPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const toast = useToast();
  const id = params?.id ? decodeURIComponent(params.id) : "";

  const trainerQuery = useApiQuery<Trainer>(id ? `/api/trainers/${id}` : null);
  const sportsQuery = useApiQuery<{ sports: SportOrTypeItem[] }>("/api/sports-types");

  if (trainerQuery.isLoading || sportsQuery.isLoading) return <PageSkeleton />;

  if (!trainerQuery.data) {
    return (
      <EmptyState
        title="مربی مورد نظر یافت نشد"
        action={<Button onClick={() => router.push(APP_ROUTES.manager.trainers)}>بازگشت به لیست مربیان</Button>}
      />
    );
  }

  const handleSubmit = async (values: TrainerFormValues) => {
    try {
      await apiClient.patch(`/api/trainers/${id}`, values);
      toast.success("اطلاعات مربی با موفقیت ویرایش شد.");
      router.push(APP_ROUTES.manager.trainers);
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ویرایش مربی.");
    }
  };

  return (
    <TrainerForm
      mode="edit"
      initialTrainer={trainerQuery.data}
      sports={sportsQuery.data?.sports || []}
      onSubmit={handleSubmit}
      onCancel={() => router.push(APP_ROUTES.manager.trainers)}
    />
  );
}
