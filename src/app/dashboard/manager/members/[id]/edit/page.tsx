"use client";

import React from "react";
import { useParams, useRouter } from "next/navigation";
import { useApiQuery } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { APP_ROUTES } from "@/lib/constants";
import type { MemberFormValues } from "@/lib/validators";
import { Button, EmptyState, PageSkeleton, useToast } from "@/components/ui";
import { MemberForm } from "@/components/features/manager/MemberForm";
import type { Member, SportOrTypeItem, Trainer, WorkoutPackage } from "@/types";

export default function EditMemberPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const toast = useToast();
  const id = params?.id ? decodeURIComponent(params.id) : "";

  const memberQuery = useApiQuery<Member>(id ? `/api/members/${id}` : null);
  const sportsQuery = useApiQuery<{ sports: SportOrTypeItem[] }>("/api/sports-types");
  const packagesQuery = useApiQuery<WorkoutPackage[]>("/api/packages");
  const trainersQuery = useApiQuery<Trainer[]>("/api/trainers");

  if (memberQuery.isLoading || sportsQuery.isLoading || packagesQuery.isLoading || trainersQuery.isLoading) {
    return <PageSkeleton />;
  }

  if (!memberQuery.data) {
    return (
      <EmptyState
        title="ورزشکار مورد نظر یافت نشد"
        action={<Button onClick={() => router.push(APP_ROUTES.manager.members)}>بازگشت به لیست اعضا</Button>}
      />
    );
  }

  const handleSubmit = async (values: MemberFormValues) => {
    try {
      await apiClient.patch(`/api/members/${id}`, values);
      toast.success("اطلاعات ورزشکار به‌روزرسانی شد.");
      router.push(APP_ROUTES.manager.members);
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ویرایش ورزشکار.");
    }
  };

  return (
    <MemberForm
      mode="edit"
      initialMember={memberQuery.data}
      sports={sportsQuery.data?.sports || []}
      packages={packagesQuery.data || []}
      trainers={trainersQuery.data || []}
      onSubmit={handleSubmit}
      onCancel={() => router.push(APP_ROUTES.manager.members)}
    />
  );
}
