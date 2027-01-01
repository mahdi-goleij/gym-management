"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Filter, Edit3, Trash2, CheckCircle2 } from "lucide-react";
import { useApiQuery } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { APP_ROUTES } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  PageSkeleton,
  useToast,
} from "@/components/ui";
import type { SportOrTypeItem, WorkoutPackage } from "@/types";

export default function PackagesPage() {
  const router = useRouter();
  const toast = useToast();
  const packagesQuery = useApiQuery<WorkoutPackage[]>("/api/packages");
  const typesQuery = useApiQuery<{ packageTypes: SportOrTypeItem[] }>("/api/sports-types");

  const [typeFilter, setTypeFilter] = useState("ALL");
  const [unitFilter, setUnitFilter] = useState("ALL");
  const [deleteTarget, setDeleteTarget] = useState<WorkoutPackage | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const packages = useMemo(() => packagesQuery.data || [], [packagesQuery.data]);
  const packageTypes = useMemo(
    () => (typesQuery.data?.packageTypes || []).filter((t) => t.active).map((t) => t.name),
    [typesQuery.data]
  );

  const filtered = useMemo(
    () =>
      packages.filter((p) => {
        const matchesType = typeFilter === "ALL" || p.packageType === typeFilter;
        const matchesUnit = unitFilter === "ALL" || p.durationUnit === unitFilter;
        return matchesType && matchesUnit;
      }),
    [packages, typeFilter, unitFilter]
  );

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await apiClient.delete(`/api/packages/${deleteTarget.id}`);
      toast.success("پکیج حذف شد.");
      setDeleteTarget(null);
      await packagesQuery.refetch();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در حذف پکیج.");
    } finally {
      setIsDeleting(false);
    }
  };

  if (packagesQuery.isLoading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="مدیریت پکیج‌های تمرینی"
        description="انواع ارائه مستقیماً از بخش رشته‌ها و نوع ارائه خوانده می‌شوند."
        actions={
          <Link href={APP_ROUTES.manager.packageCreate}>
            <Button leftIcon={<Plus className="w-4 h-4" />}>افزودن پکیج جدید</Button>
          </Link>
        }
      />

      <Card padding="sm" className="flex flex-col sm:flex-row items-center gap-3">
        <div className="flex items-center gap-2 text-xs text-text-subtle font-bold shrink-0 px-2">
          <Filter className="w-4 h-4 text-accent-cyan" />
          <span>فیلتر پکیج‌ها:</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-background border border-border rounded-xl px-3 py-2 text-xs font-bold text-primary outline-none cursor-pointer"
          >
            <option value="ALL">همه انواع ارائه</option>
            {packageTypes.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="bg-background border border-border rounded-xl px-3 py-2 text-xs font-bold text-primary outline-none cursor-pointer"
          >
            <option value="ALL">همه مدت‌زمان‌ها</option>
            <option value="روز">روزانه / روزه</option>
            <option value="ماه">ماهه</option>
            <option value="سال">ساله</option>
          </select>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="هیچ پکیجی یافت نشد"
          description="یک پکیج تمرینی جدید ایجاد کنید یا فیلترها را تغییر دهید."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((pkg) => (
            <div key={pkg.id} className="card-gradient rounded-3xl p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge variant="primary" className="mb-2">{pkg.packageType}</Badge>
                    <h3 className="text-lg font-black text-text-body">
                      {pkg.title || `${pkg.sportName} (${pkg.packageType})`}
                    </h3>
                    <span className="text-xs text-text-subtle">{pkg.sportName} • {pkg.duration}</span>
                  </div>
                  <Badge variant={pkg.active ? "success" : "neutral"}>
                    {pkg.active ? "فعال" : "غیرفعال"}
                  </Badge>
                </div>

                <div className="p-4 rounded-2xl bg-background/80 border border-border/70">
                  <span className="block text-[11px] text-text-subtle mb-1">شهریه پکیج</span>
                  <span className="text-2xl font-black text-primary">
                    {formatCurrency(pkg.priceAmount)}
                  </span>
                </div>

                {pkg.features.length > 0 && (
                  <ul className="space-y-2">
                    {pkg.features.map((feat, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-xs text-text-muted">
                        <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex items-center gap-2 pt-4 border-t border-border/60">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => router.push(APP_ROUTES.manager.packageEdit(pkg.id))}
                  leftIcon={<Edit3 className="w-3.5 h-3.5 text-primary" />}
                >
                  ویرایش
                </Button>
                <Button
                  variant="danger"
                  size="icon"
                  onClick={() => setDeleteTarget(pkg)}
                  title="حذف پکیج"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        isLoading={isDeleting}
        description={`آیا از حذف پکیج «${deleteTarget?.title || deleteTarget?.sportName}» مطمئن هستید؟`}
      />
    </div>
  );
}
