"use client";

import React from "react";
import { useParams, useRouter } from "next/navigation";
import { useApiQuery } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { APP_ROUTES } from "@/lib/constants";
import type { PackageFormValues } from "@/lib/validators";
import { Button, EmptyState, PageSkeleton, useToast } from "@/components/ui";
import { PackageForm } from "@/components/features/manager/PackageForm";
import type { SportOrTypeItem, WorkoutPackage } from "@/types";

export default function EditPackagePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const toast = useToast();
  const id = params?.id ? decodeURIComponent(params.id) : "";

  const pkgQuery = useApiQuery<WorkoutPackage>(id ? `/api/packages/${id}` : null);
  const typesQuery = useApiQuery<{ sports: SportOrTypeItem[]; packageTypes: SportOrTypeItem[] }>("/api/sports-types");

  if (pkgQuery.isLoading || typesQuery.isLoading) return <PageSkeleton />;

  if (!pkgQuery.data) {
    return (
      <EmptyState
        title="پکیج مورد نظر یافت نشد"
        action={<Button onClick={() => router.push(APP_ROUTES.manager.packages)}>بازگشت به لیست پکیج‌ها</Button>}
      />
    );
  }

  const handleSubmit = async (values: PackageFormValues) => {
    try {
      await apiClient.patch(`/api/packages/${id}`, values);
      toast.success("پکیج تمرینی به‌روزرسانی شد.");
      router.push(APP_ROUTES.manager.packages);
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ویرایش پکیج.");
    }
  };

  return (
    <PackageForm
      mode="edit"
      initialPackage={pkgQuery.data}
      sports={typesQuery.data?.sports || []}
      packageTypes={typesQuery.data?.packageTypes || []}
      onSubmit={handleSubmit}
      onCancel={() => router.push(APP_ROUTES.manager.packages)}
    />
  );
}
