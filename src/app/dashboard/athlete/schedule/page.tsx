"use client";

import React from "react";
import { CalendarDays, Clock, MapPin, UserCheck } from "lucide-react";
import { useApiQuery } from "@/hooks";
import { SESSION_STATUS_META } from "@/lib/constants";
import { formatJalaliDate, formatNumberFa } from "@/lib/utils";
import { Badge, Card, EmptyState, PageHeader, PageSkeleton } from "@/components/ui";
import type { TrainingSession } from "@/types";

export default function AthleteSchedulePage() {
  const { data, isLoading } = useApiQuery<TrainingSession[]>("/api/sessions");

  if (isLoading) return <PageSkeleton />;
  const sessions = data || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="برنامه جلسات و تمرینات من"
        description="زمان‌بندی جلسات خصوصی و گروهی ثبت‌شده توسط مربی"
      />

      {sessions.length === 0 ? (
        <EmptyState
          title="هنوز جلسه‌ای برای شما ثبت نشده است"
          description="زمان‌بندی جلسات تمرینی توسط مربی در این بخش نمایش داده می‌شود."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sessions.map((ses) => {
            const meta = SESSION_STATUS_META[ses.status];
            return (
              <Card key={ses.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-black text-base text-text-body">{ses.title}</h3>
                    <span className="text-xs text-accent-cyan flex items-center gap-1 mt-1">
                      <UserCheck className="w-3.5 h-3.5" /> {ses.trainerName}
                    </span>
                  </div>
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                </div>

                <div className="flex flex-wrap gap-3 text-xs text-text-subtle pt-2 border-t border-border/60">
                  <span className="flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5 text-primary" />{formatJalaliDate(ses.date)}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-primary" />{ses.startTime} ({formatNumberFa(ses.durationMinutes)} دقیقه)</span>
                  {ses.room && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-primary" />{ses.room}</span>}
                </div>

                {ses.notes && <p className="text-xs text-text-muted bg-background p-3 rounded-xl">{ses.notes}</p>}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
