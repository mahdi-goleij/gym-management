"use client";

import React, { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2, Dumbbell, ClipboardList, Edit3 } from "lucide-react";
import { useApiQuery, useDisclosure } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { PLAN_LEVELS } from "@/lib/constants";
import { workoutPlanFormSchema, type WorkoutPlanFormValues } from "@/lib/validators";
import { formatNumberFa } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Modal,
  PageHeader,
  PageSkeleton,
  useToast,
} from "@/components/ui";
import { FormInput, FormSelect, FormSwitch, FormTextarea } from "@/components/forms";
import type { Member, WorkoutPlan } from "@/types";

export default function TrainerPlansPage() {
  const toast = useToast();
  const plansQuery = useApiQuery<WorkoutPlan[]>("/api/plans");
  const athletesQuery = useApiQuery<Member[]>("/api/members");
  const modal = useDisclosure();

  const [editingPlan, setEditingPlan] = useState<WorkoutPlan | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkoutPlan | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const form = useForm<WorkoutPlanFormValues>({
    resolver: zodResolver(workoutPlanFormSchema),
    defaultValues: {
      title: "",
      goal: "",
      memberId: "",
      level: "متوسط",
      durationWeeks: 4,
      exercises: [{ name: "", sets: "۳", reps: "۱۲", rest: "۶۰ ثانیه", notes: "" }],
      nutritionNotes: "",
      active: true,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "exercises",
  });

  const openCreate = () => {
    setEditingPlan(null);
    form.reset({
      title: "",
      goal: "",
      memberId: athletesQuery.data?.[0]?.id || "",
      level: "متوسط",
      durationWeeks: 4,
      exercises: [{ name: "", sets: "۳", reps: "۱۲", rest: "۶۰ ثانیه", notes: "" }],
      nutritionNotes: "",
      active: true,
    });
    modal.open();
  };

  const openEdit = (plan: WorkoutPlan) => {
    setEditingPlan(plan);
    form.reset({
      title: plan.title,
      goal: plan.goal,
      memberId: plan.memberId,
      level: plan.level,
      durationWeeks: plan.durationWeeks,
      exercises: plan.exercises.map((e) => ({
        id: e.id,
        name: e.name,
        sets: e.sets,
        reps: e.reps,
        rest: e.rest,
        notes: e.notes || "",
      })),
      nutritionNotes: plan.nutritionNotes || "",
      active: plan.active,
    });
    modal.open();
  };

  const handleSave = async (values: WorkoutPlanFormValues) => {
    try {
      if (editingPlan) {
        await apiClient.patch(`/api/plans/${editingPlan.id}`, values);
        toast.success("برنامه تمرینی ویرایش شد.");
      } else {
        await apiClient.post("/api/plans", values);
        toast.success("برنامه تمرینی جدید ثبت و به شاگرد تخصیص داده شد.");
      }
      modal.close();
      await plansQuery.refetch();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ذخیره برنامه.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await apiClient.delete(`/api/plans/${deleteTarget.id}`);
      toast.success("برنامه تمرینی حذف شد.");
      setDeleteTarget(null);
      await plansQuery.refetch();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در حذف برنامه.");
    } finally {
      setIsDeleting(false);
    }
  };

  if (plansQuery.isLoading) return <PageSkeleton />;
  const plans = plansQuery.data || [];
  const athletes = athletesQuery.data || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="طراحی برنامه‌های تمرینی و تغذیه"
        description="ایجاد حرکات دینامیک و تخصیص برنامه اختصاصی به شاگردان"
        actions={
          <Button onClick={openCreate} leftIcon={<Plus className="w-4 h-4" />}>
            طراحی برنامه جدید
          </Button>
        }
      />

      {plans.length === 0 ? (
        <EmptyState
          title="هنوز برنامه تمرینی ثبت نکرده‌اید"
          description="با کلیک روی دکمه بالا اولین برنامه را طراحی کنید."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {plans.map((plan) => (
            <Card key={plan.id} className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <Badge variant="primary">{plan.level}</Badge>
                    <Badge variant={plan.active ? "success" : "neutral"}>
                      {plan.active ? "فعال" : "بایگانی"}
                    </Badge>
                  </div>
                  <h3 className="text-base font-black text-text-body">{plan.title}</h3>
                  <span className="text-xs text-text-subtle">
                    شاگرد: <strong className="text-accent-cyan">{plan.memberName}</strong> • {formatNumberFa(plan.durationWeeks)} هفته • هدف: {plan.goal}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button size="icon" variant="secondary" onClick={() => openEdit(plan)} title="ویرایش">
                    <Edit3 className="w-4 h-4 text-primary" />
                  </Button>
                  <Button size="icon" variant="danger" onClick={() => setDeleteTarget(plan)} title="حذف">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-border/60">
                <span className="text-xs font-bold text-text-subtle flex items-center gap-1.5">
                  <Dumbbell className="w-3.5 h-3.5 text-primary" />
                  حرکات تمرینی ({formatNumberFa(plan.exercises.length)} حرکت)
                </span>
                <div className="space-y-1.5">
                  {plan.exercises.map((ex) => (
                    <div key={ex.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-background border border-border/60">
                      <span className="font-bold text-text-body">{ex.name}</span>
                      <span className="text-primary font-semibold">
                        {ex.sets} × {ex.reps} • استراحت {ex.rest}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {plan.nutritionNotes && (
                <div className="p-3 rounded-2xl bg-primary/5 border border-primary/20 text-xs text-text-muted leading-relaxed">
                  <strong className="text-primary flex items-center gap-1 mb-1">
                    <ClipboardList className="w-3.5 h-3.5" /> توصیه تغذیه‌ای:
                  </strong>
                  {plan.nutritionNotes}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={modal.isOpen}
        onClose={modal.close}
        title={editingPlan ? "ویرایش برنامه تمرینی" : "ساخت برنامه تمرینی جدید"}
        size="xl"
      >
        <form onSubmit={form.handleSubmit(handleSave)} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput control={form.control} name="title" label="عنوان برنامه" placeholder="مثلاً: فاز ۱ افزایش حجم" required />
            <FormSelect
              control={form.control}
              name="memberId"
              label="انتخاب شاگرد"
              placeholder="انتخاب کنید..."
              options={athletes.map((a) => ({ value: a.id, label: a.fullName }))}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormInput control={form.control} name="goal" label="هدف تمرینی" placeholder="چربی‌سوزی / حجم" required />
            <FormSelect
              control={form.control}
              name="level"
              label="سطح برنامه"
              options={PLAN_LEVELS.map((l) => ({ value: l, label: l }))}
            />
            <FormInput control={form.control} name="durationWeeks" label="مدت (هفته)" digitsOnly maxDigits={2} />
          </div>

          <div className="space-y-3 p-4 rounded-2xl bg-background border border-border/70">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-primary">لیست حرکات تمرینی</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => append({ name: "", sets: "۳", reps: "۱۲", rest: "۶۰ ثانیه", notes: "" })}
                leftIcon={<Plus className="w-3.5 h-3.5" />}
              >
                افزودن حرکت
              </Button>
            </div>

            {fields.map((field, index) => (
              <div key={field.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 rounded-xl bg-surface border border-border/60 items-start">
                <div className="sm:col-span-4">
                  <FormInput control={form.control} name={`exercises.${index}.name`} placeholder="نام حرکت (مثلاً پرس سینه)" />
                </div>
                <div className="sm:col-span-2">
                  <FormInput control={form.control} name={`exercises.${index}.sets`} placeholder="ست" />
                </div>
                <div className="sm:col-span-2">
                  <FormInput control={form.control} name={`exercises.${index}.reps`} placeholder="تکرار" />
                </div>
                <div className="sm:col-span-3">
                  <FormInput control={form.control} name={`exercises.${index}.rest`} placeholder="استراحت" />
                </div>
                <div className="sm:col-span-1 flex justify-end pt-1">
                  <Button
                    size="icon"
                    variant="danger"
                    disabled={fields.length <= 1}
                    onClick={() => remove(index)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <FormTextarea control={form.control} name="nutritionNotes" label="توصیه‌های تغذیه‌ای و مکمل" rows={3} />
          <FormSwitch control={form.control} name="active" label="برنامه فعال باشد" />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={modal.close}>انصراف</Button>
            <Button type="submit" isLoading={form.formState.isSubmitting}>ذخیره برنامه</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        isLoading={isDeleting}
        description={`آیا از حذف برنامه «${deleteTarget?.title}» مطمئن هستید؟`}
      />
    </div>
  );
}
