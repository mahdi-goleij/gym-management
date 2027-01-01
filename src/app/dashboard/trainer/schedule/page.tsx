"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, CalendarDays, Clock, MapPin, Trash2, CheckCircle2, XCircle } from "lucide-react";
import { useApiQuery, useDisclosure } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { SESSION_STATUS_META } from "@/lib/constants";
import { trainingSessionSchema, type TrainingSessionFormValues } from "@/lib/validators";
import { formatJalaliDate, formatNumberFa, todayIso } from "@/lib/utils";
import { Badge, Button, Card, EmptyState, Modal, PageHeader, PageSkeleton, useToast } from "@/components/ui";
import { FormInput, FormSelect, FormTextarea } from "@/components/forms";
import type { Member, SessionStatus, TrainingSession } from "@/types";

export default function TrainerSchedulePage() {
  const toast = useToast();
  const sessionsQuery = useApiQuery<TrainingSession[]>("/api/sessions");
  const athletesQuery = useApiQuery<Member[]>("/api/members");
  const modal = useDisclosure();
  const [busyId, setBusyId] = useState<string | null>(null);

  const form = useForm<TrainingSessionFormValues>({
    resolver: zodResolver(trainingSessionSchema),
    defaultValues: {
      title: "",
      memberId: "",
      date: todayIso(),
      startTime: "18:00",
      durationMinutes: 60,
      room: "سالن اصلی بدنسازی",
      status: "SCHEDULED",
      notes: "",
    },
  });

  const handleCreate = async (values: TrainingSessionFormValues) => {
    try {
      await apiClient.post("/api/sessions", values);
      toast.success("جلسه جدید ثبت شد.");
      form.reset({ ...form.getValues(), title: "", notes: "" });
      modal.close();
      await sessionsQuery.refetch();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ثبت جلسه.");
    }
  };

  const handleStatus = async (id: string, status: SessionStatus) => {
    setBusyId(id);
    try {
      await apiClient.patch(`/api/sessions/${id}`, { status });
      toast.success("وضعیت جلسه به‌روزرسانی شد.");
      await sessionsQuery.refetch();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در تغییر وضعیت.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await apiClient.delete(`/api/sessions/${id}`);
      toast.success("جلسه حذف شد.");
      await sessionsQuery.refetch();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در حذف جلسه.");
    } finally {
      setBusyId(null);
    }
  };

  if (sessionsQuery.isLoading) return <PageSkeleton />;
  const sessions = sessionsQuery.data || [];
  const athletes = athletesQuery.data || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="برنامه جلسات و کلاس‌ها"
        description="زمان‌بندی تمرینات خصوصی و مدیریت وضعیت برگزاری"
        actions={
          <Button onClick={modal.open} leftIcon={<Plus className="w-4 h-4" />}>
            ثبت جلسه جدید
          </Button>
        }
      />

      {sessions.length === 0 ? (
        <EmptyState title="جلسه‌ای ثبت نشده است" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sessions.map((ses) => {
            const meta = SESSION_STATUS_META[ses.status];
            return (
              <Card key={ses.id} className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-black text-text-body text-base">{ses.title}</h3>
                    {ses.memberName && (
                      <span className="text-xs text-accent-cyan font-semibold">شاگرد: {ses.memberName}</span>
                    )}
                  </div>
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                </div>

                <div className="flex flex-wrap gap-3 text-xs text-text-subtle">
                  <span className="flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5 text-primary" />{formatJalaliDate(ses.date)}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-primary" />{ses.startTime} ({formatNumberFa(ses.durationMinutes)} دقیقه)</span>
                  {ses.room && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-primary" />{ses.room}</span>}
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-border/60">
                  {ses.status === "SCHEDULED" && (
                    <>
                      <Button
                        size="sm"
                        variant="success"
                        isLoading={busyId === ses.id}
                        onClick={() => handleStatus(ses.id, "COMPLETED")}
                        leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      >
                        برگزار شد
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        isLoading={busyId === ses.id}
                        onClick={() => handleStatus(ses.id, "CANCELLED")}
                        leftIcon={<XCircle className="w-3.5 h-3.5" />}
                      >
                        لغو
                      </Button>
                    </>
                  )}
                  <Button
                    size="icon"
                    variant="danger"
                    className="mr-auto"
                    isLoading={busyId === ses.id}
                    onClick={() => handleDelete(ses.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal isOpen={modal.isOpen} onClose={modal.close} title="ثبت جلسه تمرینی جدید" size="md">
        <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-4">
          <FormInput control={form.control} name="title" label="عنوان جلسه" placeholder="مثلاً: تمرین خصوصی بالاتنه" required />
          <FormSelect
            control={form.control}
            name="memberId"
            label="شاگرد (اختیاری)"
            placeholder="جلسه گروهی / آزاد"
            options={athletes.map((a) => ({ value: a.id, label: a.fullName }))}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormInput control={form.control} name="date" label="تاریخ" type="date" dir="ltr" required />
            <FormInput control={form.control} name="startTime" label="ساعت شروع" type="time" dir="ltr" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormInput control={form.control} name="durationMinutes" label="مدت (دقیقه)" digitsOnly maxDigits={3} />
            <FormInput control={form.control} name="room" label="سالن / محل" />
          </div>
          <FormTextarea control={form.control} name="notes" label="یادداشت" rows={2} />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={modal.close}>انصراف</Button>
            <Button type="submit" isLoading={form.formState.isSubmitting}>ثبت جلسه</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
