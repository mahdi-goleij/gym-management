"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2, TrendingDown } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { useApiQuery } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { bodyProgressSchema, type BodyProgressFormValues } from "@/lib/validators";
import { formatJalaliDate, formatNumberFa, todayIso } from "@/lib/utils";
import { Button, Card, EmptyState, PageHeader, PageSkeleton, useToast } from "@/components/ui";
import { FormInput } from "@/components/forms";
import type { BodyProgress } from "@/types";

export default function AthleteProgressPage() {
  const toast = useToast();
  const progressQuery = useApiQuery<BodyProgress[]>("/api/progress");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<BodyProgressFormValues>({
    resolver: zodResolver(bodyProgressSchema),
    defaultValues: {
      date: todayIso(),
      weightKg: 80,
      bodyFatPercent: undefined,
      chestCm: undefined,
      waistCm: undefined,
      armCm: undefined,
      notes: "",
    },
  });

  const handleAdd = async (values: BodyProgressFormValues) => {
    try {
      await apiClient.post("/api/progress", values);
      toast.success("رکورد پیشرفت بدنی با موفقیت ثبت شد.");
      reset({ ...values, notes: "" });
      await progressQuery.refetch();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ثبت رکورد.");
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await apiClient.delete(`/api/progress/${id}`);
      toast.success("رکورد حذف شد.");
      await progressQuery.refetch();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در حذف رکورد.");
    } finally {
      setDeletingId(null);
    }
  };

  if (progressQuery.isLoading) return <PageSkeleton />;
  const records = progressQuery.data || [];
  const chartData = records.map((r) => ({
    label: formatJalaliDate(r.date),
    weight: r.weightKg,
    fat: r.bodyFatPercent ?? null,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="روند پیشرفت و اندازه‌گیری بدن"
        description="وزن، درصد چربی و سایز اندام‌ها را ثبت کنید و نمودار پیشرفت خود را ببینید."
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-5">
          <h3 className="text-base font-black text-primary mb-4">ثبت اندازه‌گیری جدید</h3>
          <form onSubmit={handleSubmit(handleAdd)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <FormInput control={control} name="date" label="تاریخ" type="date" dir="ltr" required />
              <FormInput control={control} name="weightKg" label="وزن (kg)" type="number" step="0.1" dir="ltr" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormInput control={control} name="bodyFatPercent" label="درصد چربی (٪)" type="number" step="0.1" dir="ltr" />
              <FormInput control={control} name="waistCm" label="دور کمر (cm)" type="number" step="0.5" dir="ltr" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormInput control={control} name="chestCm" label="دور سینه (cm)" type="number" step="0.5" dir="ltr" />
              <FormInput control={control} name="armCm" label="دور بازو (cm)" type="number" step="0.5" dir="ltr" />
            </div>
            <FormInput control={control} name="notes" label="یادداشت" placeholder="حس تمرین و تغذیه این هفته..." />
            <Button type="submit" className="w-full" isLoading={isSubmitting} leftIcon={<Plus className="w-4 h-4" />}>
              ثبت رکورد جدید
            </Button>
          </form>
        </Card>

        <Card className="xl:col-span-7 flex flex-col gap-4">
          <h3 className="text-base font-black text-primary flex items-center gap-2">
            <TrendingDown className="w-5 h-5" /> نمودار تغییر وزن
          </h3>
          {chartData.length < 2 ? (
            <EmptyState
              title="برای رسم نمودار حداقل ۲ رکورد ثبت کنید"
              className="py-12"
            />
          ) : (
            <div className="h-72 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#3f4454" vertical={false} />
                  <XAxis dataKey="label" stroke="#8da963" fontSize={11} />
                  <YAxis stroke="#8da963" fontSize={11} domain={["dataMin - 2", "dataMax + 2"]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1d2028",
                      borderColor: "#3f4454",
                      borderRadius: "12px",
                      direction: "rtl",
                    }}
                  />
                  <Line type="monotone" dataKey="weight" name="وزن (kg)" stroke="#b4fe6e" strokeWidth={3} dot={{ r: 5, fill: "#b4fe6e" }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <Card>
        <h3 className="text-base font-black text-primary mb-4">تاریخچه اندازه‌گیری‌ها</h3>
        {records.length === 0 ? (
          <EmptyState title="هنوز رکوردی ثبت نشده است" />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border/60">
            <table className="w-full text-right border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-background/70 border-b border-border text-xs text-text-subtle">
                  <th className="py-3 px-4">تاریخ</th>
                  <th className="py-3 px-4">وزن (kg)</th>
                  <th className="py-3 px-4">چربی (٪)</th>
                  <th className="py-3 px-4">سینه (cm)</th>
                  <th className="py-3 px-4">کمر (cm)</th>
                  <th className="py-3 px-4">بازو (cm)</th>
                  <th className="py-3 px-4 text-center">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50 text-xs sm:text-sm">
                {[...records].reverse().map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-4">{formatJalaliDate(r.date)}</td>
                    <td className="py-3 px-4 font-black text-primary">{formatNumberFa(r.weightKg)}</td>
                    <td className="py-3 px-4">{r.bodyFatPercent ?? "-"}</td>
                    <td className="py-3 px-4">{r.chestCm ?? "-"}</td>
                    <td className="py-3 px-4">{r.waistCm ?? "-"}</td>
                    <td className="py-3 px-4">{r.armCm ?? "-"}</td>
                    <td className="py-3 px-4 text-center">
                      <Button
                        size="icon"
                        variant="danger"
                        isLoading={deletingId === r.id}
                        onClick={() => handleDelete(r.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
