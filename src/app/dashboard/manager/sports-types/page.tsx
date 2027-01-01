"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dumbbell, Tag, Plus, Trash2, GripVertical } from "lucide-react";
import { useApiQuery } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { sportOrTypeSchema } from "@/lib/validators";
import { formatNumberFa } from "@/lib/utils";
import { Button, Card, PageHeader, PageSkeleton, Tabs, useToast } from "@/components/ui";
import { FormInput } from "@/components/forms";
import type { SportOrTypeItem } from "@/types";

export default function SportsAndTypesPage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<"sports" | "types">("sports");
  const [sportsOverride, setSportsOverride] = useState<SportOrTypeItem[] | null>(null);
  const [typesOverride, setTypesOverride] = useState<SportOrTypeItem[] | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const { data, isLoading } = useApiQuery<{
    sports: SportOrTypeItem[];
    packageTypes: SportOrTypeItem[];
  }>("/api/sports-types");

  const sports = sportsOverride ?? data?.sports ?? [];
  const packageTypes = typesOverride ?? data?.packageTypes ?? [];

  const { control, handleSubmit, reset, setError } = useForm<{ name: string }>({
    resolver: zodResolver(sportOrTypeSchema),
    defaultValues: { name: "" },
  });

  const persist = async (nextSports: SportOrTypeItem[], nextTypes: SportOrTypeItem[]) => {
    setIsSaving(true);
    try {
      await apiClient.put("/api/sports-types", {
        sports: nextSports,
        packageTypes: nextTypes,
      });
      toast.success("تغییرات با موفقیت ذخیره شد.");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ذخیره تغییرات.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAdd = async (values: { name: string }) => {
    const trimmed = values.name.trim();
    const list = activeTab === "sports" ? sports : packageTypes;
    if (list.some((item) => item.name === trimmed)) {
      setError("name", { message: "این عنوان از قبل در لیست وجود دارد." });
      return;
    }

    const suffix = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : trimmed.length;
    const newItem: SportOrTypeItem = {
      id: `${activeTab === "sports" ? "sp" : "pt"}-${suffix}`,
      name: trimmed,
      active: true,
    };

    const nextSports = activeTab === "sports" ? [...sports, newItem] : sports;
    const nextTypes = activeTab === "types" ? [...packageTypes, newItem] : packageTypes;
    setSportsOverride(nextSports);
    setTypesOverride(nextTypes);
    reset({ name: "" });
    await persist(nextSports, nextTypes);
  };

  const handleToggle = async (id: string) => {
    const nextSports =
      activeTab === "sports"
        ? sports.map((item) => (item.id === id ? { ...item, active: !item.active } : item))
        : sports;
    const nextTypes =
      activeTab === "types"
        ? packageTypes.map((item) => (item.id === id ? { ...item, active: !item.active } : item))
        : packageTypes;
    setSportsOverride(nextSports);
    setTypesOverride(nextTypes);
    await persist(nextSports, nextTypes);
  };

  const handleDelete = async (id: string) => {
    const list = activeTab === "sports" ? sports : packageTypes;
    if (list.length <= 1) {
      toast.error("حداقل یک مورد باید باقی بماند.");
      return;
    }
    const nextSports = activeTab === "sports" ? sports.filter((i) => i.id !== id) : sports;
    const nextTypes = activeTab === "types" ? packageTypes.filter((i) => i.id !== id) : packageTypes;
    setSportsOverride(nextSports);
    setTypesOverride(nextTypes);
    await persist(nextSports, nextTypes);
  };

  const handleDragOver = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) return;
    const list = [...(activeTab === "sports" ? sports : packageTypes)];
    const [moved] = list.splice(draggedIndex, 1);
    list.splice(targetIndex, 0, moved);
    setDraggedIndex(targetIndex);
    if (activeTab === "sports") setSportsOverride(list);
    else setTypesOverride(list);
  };

  const handleDragEnd = async () => {
    setDraggedIndex(null);
    await persist(sports, packageTypes);
  };

  if (isLoading) return <PageSkeleton />;
  const currentList = activeTab === "sports" ? sports : packageTypes;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        title="مدیریت رشته‌های ورزشی و نوع ارائه"
        description="گزینه‌های فعال در فرم‌های ایجاد پکیج، مربی و ثبت‌نام ورزشکار نمایش داده می‌شوند."
      />

      <Tabs
        activeTab={activeTab}
        onChange={(tab) => {
          setActiveTab(tab);
          reset({ name: "" });
        }}
        items={[
          { id: "sports", label: "رشته‌های ورزشی", icon: <Dumbbell className="w-4 h-4" />, badge: formatNumberFa(sports.length) },
          { id: "types", label: "نوع ارائه", icon: <Tag className="w-4 h-4" />, badge: formatNumberFa(packageTypes.length) },
        ]}
      />

      <Card>
        <form onSubmit={handleSubmit(handleAdd)} className="flex flex-col sm:flex-row gap-3 items-start">
          <div className="flex-1 w-full">
            <FormInput
              control={control}
              name="name"
              placeholder={activeTab === "sports" ? "مثلاً: بوکس، پیلاتس، شنا..." : "مثلاً: VIP، طلایی، نیم‌بها..."}
            />
          </div>
          <Button type="submit" isLoading={isSaving} leftIcon={<Plus className="w-4 h-4" />}>
            افزودن به لیست
          </Button>
        </form>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center justify-between text-xs text-text-subtle pb-2 border-b border-border/60">
          <span className="font-bold text-text-body">
            {activeTab === "sports" ? "لیست رشته‌های ورزشی" : "لیست انواع ارائه"}
          </span>
          <span>با کشیدن و رها کردن (Drag & Drop) ترتیب را تغییر دهید</span>
        </div>

        <div className="space-y-2.5">
          {currentList.map((item, idx) => (
            <div
              key={item.id}
              draggable
              onDragStart={() => setDraggedIndex(idx)}
              onDragOver={(e) => handleDragOver(e, idx)}
              onDragEnd={handleDragEnd}
              className={`flex items-center justify-between p-4 rounded-2xl bg-background border transition-all cursor-grab active:cursor-grabbing ${
                draggedIndex === idx ? "border-primary opacity-60 scale-[0.99]" : "border-border hover:border-primary/40"
              }`}
            >
              <div className="flex items-center gap-3">
                <GripVertical className="w-5 h-5 text-text-subtle shrink-0" />
                <span className="text-xs font-mono text-text-subtle w-6">#{formatNumberFa(idx + 1)}</span>
                <span className={`text-sm font-bold ${item.active ? "text-primary" : "text-text-subtle line-through"}`}>
                  {item.name}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant={item.active ? "success" : "danger"}
                  onClick={() => handleToggle(item.id)}
                >
                  {item.active ? "فعال" : "غیرفعال"}
                </Button>
                <Button size="icon" variant="danger" onClick={() => handleDelete(item.id)} title="حذف">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
