"use client";

import React, { useState } from "react";
import { CheckCircle2, Circle, Dumbbell, ClipboardList } from "lucide-react";
import { useApiQuery } from "@/hooks";
import { formatJalaliDate, formatNumberFa } from "@/lib/utils";
import { Badge, Card, EmptyState, PageHeader, PageSkeleton, ProgressBar } from "@/components/ui";
import type { WorkoutPlan } from "@/types";

export default function AthleteWorkoutsPage() {
  const { data, isLoading } = useApiQuery<WorkoutPlan[]>("/api/plans");
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  if (isLoading) return <PageSkeleton />;
  const plans = data || [];

  const toggleExercise = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="برنامه تمرینی و تغذیه من"
        description="حرکات تخصیص‌یافته توسط مربی را مشاهده کرده و تمرینات انجام‌شده امروز را تیک بزنید."
      />

      {plans.length === 0 ? (
        <EmptyState
          title="هنوز برنامه تمرینی برایتان ثبت نشده"
          description="پس از طراحی برنامه توسط مربی، جزئیات کامل آن در این بخش نمایش داده می‌شود."
        />
      ) : (
        <div className="space-y-6">
          {plans.map((plan) => {
            const doneCount = plan.exercises.filter((e) => checkedIds.includes(e.id)).length;
            return (
              <Card key={plan.id} className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/70 pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="primary">{plan.level}</Badge>
                      <Badge variant={plan.active ? "success" : "neutral"}>
                        {plan.active ? "برنامه فعال" : "بایگانی"}
                      </Badge>
                    </div>
                    <h3 className="text-lg font-black text-text-body pt-1">{plan.title}</h3>
                    <p className="text-xs text-text-subtle">
                      مربی: <strong className="text-accent-cyan">{plan.trainerName}</strong> • هدف: {plan.goal} • مدت: {formatNumberFa(plan.durationWeeks)} هفته • آخرین بروزرسانی: {formatJalaliDate(plan.updatedAt)}
                    </p>
                  </div>
                </div>

                <ProgressBar
                  value={doneCount}
                  max={Math.max(plan.exercises.length, 1)}
                  label={`پیشرفت تمرین امروز: ${formatNumberFa(doneCount)} از ${formatNumberFa(plan.exercises.length)} حرکت`}
                  showPercent
                  variant="success"
                />

                <div className="space-y-2.5">
                  {plan.exercises.map((ex) => {
                    const checked = checkedIds.includes(ex.id);
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => toggleExercise(ex.id)}
                        className={`w-full flex items-center justify-between gap-3 p-4 rounded-2xl border text-right transition-all cursor-pointer ${
                          checked
                            ? "bg-success/10 border-success/35"
                            : "bg-background border-border hover:border-primary/40"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {checked ? (
                            <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
                          ) : (
                            <Circle className="w-5 h-5 text-text-subtle shrink-0" />
                          )}
                          <div className="min-w-0">
                            <span className={`block text-sm font-bold ${checked ? "text-success line-through" : "text-text-body"}`}>
                              {ex.name}
                            </span>
                            {ex.notes && <span className="block text-[11px] text-text-subtle">{ex.notes}</span>}
                          </div>
                        </div>
                        <div className="text-left shrink-0 text-xs">
                          <span className="block font-black text-primary flex items-center gap-1">
                            <Dumbbell className="w-3.5 h-3.5" /> {ex.sets} × {ex.reps}
                          </span>
                          <span className="block text-[11px] text-text-subtle">استراحت: {ex.rest}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {plan.nutritionNotes && (
                  <div className="p-4 rounded-2xl bg-primary/5 border border-primary/25 text-xs sm:text-sm text-text-muted leading-relaxed">
                    <strong className="text-primary flex items-center gap-1.5 mb-1.5">
                      <ClipboardList className="w-4 h-4" /> برنامه و توصیه‌های تغذیه‌ای مربی
                    </strong>
                    {plan.nutritionNotes}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
