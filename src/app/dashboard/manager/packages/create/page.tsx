"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useApiQuery } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { APP_ROUTES } from "@/lib/constants";
import type { PackageFormValues } from "@/lib/validators";
import { PageSkeleton, useToast } from "@/components/ui";
import { PackageForm } from "@/components/features/manager/PackageForm";
import type { SportOrTypeItem } from "@/types";

export default function CreatePackagePage() {
  const router = useRouter();
  const toast = useToast();
  const typesQuery = useApiQuery<{ sports: SportOrTypeItem[]; packageTypes: SportOrTypeItem[] }>("/api/sports-types");

  if (typesQuery.isLoading) return <PageSkeleton />;

  const handleSubmit = async (values: PackageFormValues) => {
    try {
      await apiClient.post("/api/packages", values);
      toast.success("پکیج تمرینی جدید ایجاد شد.");
      router.push(APP_ROUTES.manager.packages);
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ایجاد پکیج.");
    }
  };

  return (
    <PackageForm
      mode="create"
      sports={typesQuery.data?.sports || []}
      packageTypes={typesQuery.data?.packageTypes || []}
      onSubmit={handleSubmit}
      onCancel={() => router.push(APP_ROUTES.manager.packages)}
    />
  );
}
