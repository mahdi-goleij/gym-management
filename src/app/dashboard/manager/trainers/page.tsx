"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserCheck, Search, Trash2, Edit3, ShieldCheck, ShieldAlert, Eye } from "lucide-react";
import { useApiQuery, useDebounce, usePagination } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { APP_ROUTES } from "@/lib/constants";
import { formatCurrency, formatJalaliDate, formatNumberFa, normalizeForSearch } from "@/lib/utils";
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Modal,
  PageHeader,
  PageSkeleton,
  Pagination,
  useToast,
} from "@/components/ui";
import type { SportOrTypeItem, Trainer } from "@/types";

export default function TrainersPage() {
  const router = useRouter();
  const toast = useToast();
  const trainersQuery = useApiQuery<Trainer[]>("/api/trainers");
  const sportsQuery = useApiQuery<{ sports: SportOrTypeItem[] }>("/api/sports-types");

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 200);
  const [specialtyFilter, setSpecialtyFilter] = useState("ALL");
  const [contractFilter, setContractFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selected, setSelected] = useState<Trainer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Trainer | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const trainers = useMemo(() => trainersQuery.data || [], [trainersQuery.data]);
  const sports = useMemo(
    () => (sportsQuery.data?.sports || []).filter((s) => s.active).map((s) => s.name),
    [sportsQuery.data]
  );

  const filtered = useMemo(() => {
    const q = normalizeForSearch(debouncedSearch);
    return trainers.filter((t) => {
      const matchesQ =
        !q ||
        normalizeForSearch(t.fullName).includes(q) ||
        normalizeForSearch(t.mobile).includes(q);
      const matchesSpec = specialtyFilter === "ALL" || t.specialty === specialtyFilter;
      const matchesContract = contractFilter === "ALL" || t.contractType === contractFilter;
      const matchesStatus = statusFilter === "ALL" || t.status === statusFilter;
      return matchesQ && matchesSpec && matchesContract && matchesStatus;
    });
  }, [trainers, debouncedSearch, specialtyFilter, contractFilter, statusFilter]);

  const pagination = usePagination(filtered, 6);

  const handleToggleStatus = async (trainer: Trainer) => {
    const nextStatus = trainer.status === "active" ? "inactive" : "active";
    try {
      await apiClient.patch(`/api/trainers/${trainer.id}`, { status: nextStatus });
      toast.success("وضعیت مربی تغییر یافت.");
      await trainersQuery.refetch();
      if (selected?.id === trainer.id) setSelected({ ...trainer, status: nextStatus });
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در تغییر وضعیت.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsBusy(true);
    try {
      await apiClient.delete(`/api/trainers/${deleteTarget.id}`);
      toast.success("مربی حذف شد.");
      setDeleteTarget(null);
      await trainersQuery.refetch();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در حذف مربی.");
    } finally {
      setIsBusy(false);
    }
  };

  if (trainersQuery.isLoading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="مدیریت مربیان باشگاه"
        description="مشاهده اساتید، نوع قرارداد، درصد پورسانت و تعداد شاگردان فعال"
        actions={
          <Link href={APP_ROUTES.manager.trainerCreate}>
            <Button leftIcon={<UserCheck className="w-4 h-4" />}>افزودن مربی جدید</Button>
          </Link>
        }
      />

      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
          <div className="relative">
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                pagination.resetPage();
              }}
              placeholder="جستجوی نام یا موبایل..."
              className="w-full bg-background border border-border rounded-2xl px-4 py-2.5 pl-10 text-sm text-text-body placeholder:text-text-subtle/50 outline-none focus:border-primary"
            />
            <Search className="w-4 h-4 text-text-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
          </div>
          <select value={specialtyFilter} onChange={(e) => { setSpecialtyFilter(e.target.value); pagination.resetPage(); }} className="bg-background border border-border rounded-2xl px-3 py-2.5 text-xs font-bold text-primary outline-none cursor-pointer">
            <option value="ALL">همه رشته‌های تخصصی</option>
            {sports.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={contractFilter} onChange={(e) => { setContractFilter(e.target.value); pagination.resetPage(); }} className="bg-background border border-border rounded-2xl px-3 py-2.5 text-xs font-bold text-primary outline-none cursor-pointer">
            <option value="ALL">همه انواع قرارداد</option>
            <option value="درصدی">درصدی</option>
            <option value="حقوق ثابت">حقوق ثابت</option>
            <option value="جلسه‌ای">جلسه‌ای</option>
          </select>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); pagination.resetPage(); }} className="bg-background border border-border rounded-2xl px-3 py-2.5 text-xs font-bold text-primary outline-none cursor-pointer">
            <option value="ALL">همه وضعیت‌ها</option>
            <option value="active">فقط فعال</option>
            <option value="inactive">فقط غیرفعال</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-border/60">
          <table className="w-full text-right border-collapse min-w-[780px]">
            <thead>
              <tr className="bg-background/70 border-b border-border text-xs text-text-subtle">
                <th className="py-3.5 px-4 font-bold">مربی</th>
                <th className="py-3.5 px-4 font-bold">شماره همراه</th>
                <th className="py-3.5 px-4 font-bold">تخصص</th>
                <th className="py-3.5 px-4 font-bold">قرارداد</th>
                <th className="py-3.5 px-4 font-bold">شاگردان</th>
                <th className="py-3.5 px-4 font-bold">وضعیت</th>
                <th className="py-3.5 px-4 font-bold text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50 text-xs sm:text-sm">
              {pagination.paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-text-subtle">مربی یافت نشد.</td>
                </tr>
              ) : (
                pagination.paginatedItems.map((t) => (
                  <tr key={t.id} className="hover:bg-background/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={t.fullName} size="sm" />
                        <span className="font-bold text-accent-cyan">{t.fullName}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-text-muted" dir="ltr">{t.mobile}</td>
                    <td className="py-3.5 px-4 text-text-body">{t.specialty}</td>
                    <td className="py-3.5 px-4 text-xs text-text-subtle">
                      {t.contractType}
                      {t.commissionPercent > 0 ? ` (${formatNumberFa(t.commissionPercent)}٪)` : ""}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-primary">
                      {formatNumberFa(t.activeAthletesCount ?? 0)} نفر
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge variant={t.status === "active" ? "success" : "neutral"} dot>
                        {t.status === "active" ? "فعال" : "غیرفعال"}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-center gap-1.5">
                        <Button size="icon" variant="secondary" onClick={() => setSelected(t)} title="مشاهده جزئیات">
                          <Eye className="w-4 h-4 text-accent-cyan" />
                        </Button>
                        <Button
                          size="icon"
                          variant={t.status === "active" ? "secondary" : "success"}
                          onClick={() => handleToggleStatus(t)}
                          title={t.status === "active" ? "غیرفعال‌سازی" : "فعال‌سازی"}
                        >
                          {t.status === "active" ? <ShieldAlert className="w-4 h-4 text-warning" /> : <ShieldCheck className="w-4 h-4" />}
                        </Button>
                        <Button
                          size="icon"
                          variant="secondary"
                          onClick={() => router.push(APP_ROUTES.manager.trainerEdit(t.id))}
                          title="ویرایش"
                        >
                          <Edit3 className="w-4 h-4 text-primary" />
                        </Button>
                        <Button size="icon" variant="danger" onClick={() => setDeleteTarget(t)} title="حذف">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          pageSize={pagination.pageSize}
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
          unitLabel="مربی"
        />
      </Card>

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.fullName}
        subtitle="پروفایل کامل مربی"
        size="md"
        footer={
          selected && (
            <>
              <Button variant="secondary" onClick={() => handleToggleStatus(selected)}>
                {selected.status === "active" ? "غیرفعال‌سازی" : "فعال‌سازی"}
              </Button>
              <Button onClick={() => router.push(APP_ROUTES.manager.trainerEdit(selected.id))}>
                ویرایش مربی
              </Button>
            </>
          )
        }
      >
        {selected && (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-background border border-border/70">
              <span className="text-text-subtle block mb-1">شماره همراه</span>
              <span className="font-mono font-bold text-text-body" dir="ltr">{selected.mobile}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-background border border-border/70">
              <span className="text-text-subtle block mb-1">کد ملی</span>
              <span className="font-mono font-bold text-text-body" dir="ltr">{selected.nationalId}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-background border border-border/70">
              <span className="text-text-subtle block mb-1">تخصص</span>
              <span className="font-bold text-primary">{selected.specialty}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-background border border-border/70">
              <span className="text-text-subtle block mb-1">تاریخ همکاری</span>
              <span className="font-bold text-text-body">{formatJalaliDate(selected.joinDate)}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-background border border-border/70">
              <span className="text-text-subtle block mb-1">پورسانت</span>
              <span className="font-bold text-success">{formatNumberFa(selected.commissionPercent)}٪</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-background border border-border/70">
              <span className="text-text-subtle block mb-1">حقوق پایه</span>
              <span className="font-bold text-text-body">{formatCurrency(selected.baseSalary)}</span>
            </div>
            {selected.bio && (
              <div className="p-3.5 rounded-2xl bg-background border border-border/70 col-span-2">
                <span className="text-text-subtle block mb-1">درباره مربی</span>
                <p className="text-text-body leading-relaxed">{selected.bio}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        isLoading={isBusy}
        description={`آیا از حذف مربی «${deleteTarget?.fullName}» مطمئن هستید؟`}
      />
    </div>
  );
}
