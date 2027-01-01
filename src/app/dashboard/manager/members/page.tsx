"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  Search,
  Eye,
  Edit3,
  Trash2,
  RefreshCw,
  Phone,
  Calendar,
  UserCheck,
} from "lucide-react";
import { useApiQuery, useDebounce, usePagination } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { APP_ROUTES, PAYMENT_METHODS, SUBSCRIPTION_STATUS_META } from "@/lib/constants";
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
import type { Member, PaymentMethod, WorkoutPackage } from "@/types";

export default function MembersPage() {
  const router = useRouter();
  const toast = useToast();
  const membersQuery = useApiQuery<Member[]>("/api/members");
  const packagesQuery = useApiQuery<WorkoutPackage[]>("/api/packages");

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 200);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [packageFilter, setPackageFilter] = useState("ALL");
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [renewMethod, setRenewMethod] = useState<PaymentMethod>("کارت‌خوان");
  const [renewMarkPaid, setRenewMarkPaid] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Member | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const members = useMemo(() => membersQuery.data || [], [membersQuery.data]);
  const packages = useMemo(() => packagesQuery.data || [], [packagesQuery.data]);

  const filtered = useMemo(() => {
    const q = normalizeForSearch(debouncedSearch);
    return members.filter((m) => {
      const matchesQ =
        !q ||
        normalizeForSearch(m.fullName).includes(q) ||
        normalizeForSearch(m.phoneNumber).includes(q);
      const matchesStatus = statusFilter === "ALL" || m.status === statusFilter;
      const matchesPkg = packageFilter === "ALL" || m.packageId === packageFilter;
      return matchesQ && matchesStatus && matchesPkg;
    });
  }, [members, debouncedSearch, statusFilter, packageFilter]);

  const pagination = usePagination(filtered, 6);

  const handleRenew = async (member: Member) => {
    const pkg = packages.find((p) => p.id === member.packageId);
    if (!pkg) {
      toast.error("پکیج فعلی ورزشکار یافت نشد؛ ابتدا از صفحه ویرایش یک پکیج انتخاب کنید.");
      return;
    }

    setIsBusy(true);
    try {
      await apiClient.post(`/api/members/${member.id}/renew`, {
        packageId: pkg.id,
        method: renewMethod,
        markPaid: renewMarkPaid,
      });
      toast.success(
        renewMarkPaid
          ? `اشتراک ${member.fullName} تمدید و فاکتور تسویه‌شده ثبت شد.`
          : `فاکتور تمدید ${member.fullName} به‌صورت معلق صادر شد.`
      );
      setSelectedMember(null);
      await membersQuery.refetch();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در تمدید اشتراک.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsBusy(true);
    try {
      await apiClient.delete(`/api/members/${deleteTarget.id}`);
      toast.success("ورزشکار با موفقیت حذف شد.");
      setDeleteTarget(null);
      await membersQuery.refetch();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در حذف ورزشکار.");
    } finally {
      setIsBusy(false);
    }
  };

  if (membersQuery.isLoading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="مدیریت ورزشکاران باشگاه"
        description="جستجو، فیلتر، تمدید اشتراک، تخصیص مربی و مدیریت پروفایل اعضا"
        actions={
          <Link href={APP_ROUTES.manager.memberCreate}>
            <Button leftIcon={<UserPlus className="w-4 h-4" />}>افزودن ورزشکار جدید</Button>
          </Link>
        }
      />

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
          <div className="relative">
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                pagination.resetPage();
              }}
              placeholder="جستجوی نام یا شماره همراه..."
              className="w-full bg-background border border-border rounded-2xl px-4 py-2.5 pl-10 text-sm text-text-body placeholder:text-text-subtle/50 outline-none focus:border-primary"
            />
            <Search className="w-4 h-4 text-text-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              pagination.resetPage();
            }}
            className="bg-background border border-border rounded-2xl px-3 py-2.5 text-xs font-bold text-primary outline-none cursor-pointer"
          >
            <option value="ALL">همه وضعیت‌ها</option>
            <option value="ACTIVE">فقط فعال</option>
            <option value="WARNING">رو به اتمام</option>
            <option value="EXPIRED">منقضی شده</option>
          </select>

          <select
            value={packageFilter}
            onChange={(e) => {
              setPackageFilter(e.target.value);
              pagination.resetPage();
            }}
            className="bg-background border border-border rounded-2xl px-3 py-2.5 text-xs font-bold text-primary outline-none cursor-pointer"
          >
            <option value="ALL">همه پکیج‌ها</option>
            {packages.map((pkg) => (
              <option key={pkg.id} value={pkg.id}>
                {pkg.sportName} ({pkg.packageType}) — {pkg.duration}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-border/60">
          <table className="w-full text-right border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-background/70 border-b border-border text-xs text-text-subtle">
                <th className="py-3.5 px-4 font-bold">ورزشکار</th>
                <th className="py-3.5 px-4 font-bold">شماره همراه</th>
                <th className="py-3.5 px-4 font-bold">پکیج</th>
                <th className="py-3.5 px-4 font-bold">مربی</th>
                <th className="py-3.5 px-4 font-bold">اعتبار</th>
                <th className="py-3.5 px-4 font-bold">وضعیت</th>
                <th className="py-3.5 px-4 font-bold">بدهی</th>
                <th className="py-3.5 px-4 font-bold text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50 text-xs sm:text-sm">
              {pagination.paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-text-subtle">
                    ورزشکاری با این مشخصات یافت نشد.
                  </td>
                </tr>
              ) : (
                pagination.paginatedItems.map((m) => {
                  const meta = SUBSCRIPTION_STATUS_META[m.status];
                  return (
                    <tr key={m.id} className="hover:bg-background/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={m.fullName} size="sm" />
                          <span className="font-bold text-accent-cyan">{m.fullName}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-text-muted" dir="ltr">{m.phoneNumber}</td>
                      <td className="py-3.5 px-4 text-text-body text-xs">{m.packageName}</td>
                      <td className="py-3.5 px-4 text-text-subtle text-xs">{m.trainerName || "تمرین آزاد"}</td>
                      <td className="py-3.5 px-4 text-xs text-text-muted whitespace-nowrap">
                        {m.daysRemaining > 0 ? `${formatNumberFa(m.daysRemaining)} روز` : "پایان یافته"}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant={meta.variant} dot>{meta.label}</Badge>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {m.debtAmount > 0 ? (
                          <span className="text-warning font-bold text-xs">{formatCurrency(m.debtAmount)}</span>
                        ) : (
                          <span className="text-success text-xs font-bold">تسویه</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <Button size="icon" variant="secondary" title="مشاهده و تمدید" onClick={() => setSelectedMember(m)}>
                            <Eye className="w-4 h-4 text-accent-cyan" />
                          </Button>
                          <Button
                            size="icon"
                            variant="secondary"
                            title="ویرایش"
                            onClick={() => router.push(APP_ROUTES.manager.memberEdit(m.id))}
                          >
                            <Edit3 className="w-4 h-4 text-primary" />
                          </Button>
                          <Button size="icon" variant="danger" title="حذف" onClick={() => setDeleteTarget(m)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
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
          unitLabel="نفر"
        />
      </Card>

      <Modal
        isOpen={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        title={selectedMember?.fullName}
        subtitle="جزئیات اشتراک و تمدید سریع"
        size="md"
        footer={
          selectedMember && (
            <>
              <Button variant="secondary" onClick={() => setSelectedMember(null)}>بستن</Button>
              <Button isLoading={isBusy} onClick={() => handleRenew(selectedMember)} leftIcon={<RefreshCw className="w-4 h-4" />}>
                {renewMarkPaid ? "تمدید و ثبت تسویه" : "صدور فاکتور تمدید"}
              </Button>
            </>
          )
        }
      >
        {selectedMember && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-background border border-border/70 space-y-1">
                <span className="text-text-subtle flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> شماره همراه</span>
                <span className="font-mono font-bold text-text-body" dir="ltr">{selectedMember.phoneNumber}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-background border border-border/70 space-y-1">
                <span className="text-text-subtle flex items-center gap-1"><UserCheck className="w-3.5 h-3.5" /> مربی</span>
                <span className="font-bold text-primary">{selectedMember.trainerName || "تمرین آزاد"}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-background border border-border/70 space-y-1 col-span-2">
                <span className="text-text-subtle block">پکیج فعال</span>
                <span className="font-bold text-text-body">{selectedMember.packageName}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-background border border-border/70 space-y-1">
                <span className="text-text-subtle flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> تاریخ انقضا</span>
                <span className="font-bold text-text-body">{formatJalaliDate(selectedMember.endDate)}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-background border border-border/70 space-y-1">
                <span className="text-text-subtle block">پرداختی / بدهی</span>
                <span className="font-bold text-success">{formatCurrency(selectedMember.paidAmount)}</span>
                {selectedMember.debtAmount > 0 && (
                  <span className="block text-warning font-bold">بدهی: {formatCurrency(selectedMember.debtAmount)}</span>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-border/70 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-text-subtle block">روش پرداخت تمدید</label>
                <select
                  value={renewMethod}
                  onChange={(e) => setRenewMethod(e.target.value as PaymentMethod)}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-text-body outline-none focus:border-primary"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-text-subtle block">وضعیت پرداخت</label>
                <select
                  value={renewMarkPaid ? "PAID" : "PENDING"}
                  onChange={(e) => setRenewMarkPaid(e.target.value === "PAID")}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-text-body outline-none focus:border-primary"
                >
                  <option value="PAID">دریافت‌شده (تسویه فوری)</option>
                  <option value="PENDING">صدور فاکتور در انتظار پرداخت</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        isLoading={isBusy}
        description={`آیا از حذف ورزشکار «${deleteTarget?.fullName}» مطمئن هستید؟ (سوابق فاکتورهای مالی حفظ می‌شوند)`}
      />
    </div>
  );
}
