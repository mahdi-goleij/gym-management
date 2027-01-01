"use client";

import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  TrendingUp,
  Clock,
  Wallet,
  CheckCircle2,
  Plus,
  Download,
  Printer,
  Search,
  Trash2,
  Receipt,
  AlertTriangle,
  Users,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useApiQuery, useDebounce, useDisclosure, usePagination } from "@/hooks";
import { apiClient, ApiClientError } from "@/lib/api/client";
import {
  PAYMENT_CATEGORIES,
  PAYMENT_METHODS,
  PAYMENT_STATUS_META,
} from "@/lib/constants";
import {
  paymentFormSchema,
  payoutFormSchema,
  type PaymentFormValues,
  type PayoutFormValues,
} from "@/lib/validators";
import {
  downloadCsv,
  formatCompactCurrency,
  formatCurrency,
  formatJalaliDate,
  formatNumberFa,
  formatPercent,
  getRelativeJalaliMonthLabel,
  normalizeForSearch,
  todayIso,
} from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Modal,
  PageHeader,
  PageSkeleton,
  Pagination,
  StatCard,
  Tabs,
  useToast,
} from "@/components/ui";
import { CurrencyInput, FormInput, FormSelect, FormTextarea } from "@/components/forms";
import { ReceiptModal } from "@/components/features/finance/ReceiptModal";
import type {
  FinanceSummary,
  Member,
  Payment,
  PaymentStatus,
  Trainer,
  TrainerPayout,
} from "@/types";

const PIE_COLORS = ["#b4fe6e", "#39ff88", "#38bdf8", "#ffd166", "#ff6b6b", "#a78bfa"];

export default function ManagerFinancePage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<"transactions" | "debtors" | "payouts">("transactions");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 200);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");

  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Payment | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const paymentModal = useDisclosure();
  const payoutModal = useDisclosure();

  const summaryQuery = useApiQuery<FinanceSummary>("/api/finance/summary");
  const paymentsQuery = useApiQuery<Payment[]>("/api/finance/payments");
  const payoutsQuery = useApiQuery<TrainerPayout[]>("/api/finance/payouts");
  const membersQuery = useApiQuery<Member[]>("/api/members");
  const trainersQuery = useApiQuery<Trainer[]>("/api/trainers");

  const refetchAll = async () => {
    await Promise.all([
      summaryQuery.refetch(),
      paymentsQuery.refetch(),
      payoutsQuery.refetch(),
      membersQuery.refetch(),
    ]);
  };

  const paymentForm = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: {
      memberId: "",
      memberName: "",
      memberPhone: "",
      category: "شهریه اشتراک",
      amount: 1500000,
      discount: 0,
      method: "کارت‌خوان",
      status: "PAID",
      dueDate: todayIso(),
      description: "",
    },
  });

  const payoutForm = useForm<PayoutFormValues>({
    resolver: zodResolver(payoutFormSchema),
    defaultValues: {
      trainerId: "",
      periodLabel: getRelativeJalaliMonthLabel(0),
      sessionsCount: 20,
      baseAmount: 0,
      commissionAmount: 3000000,
      bonus: 0,
      status: "PENDING",
      note: "",
    },
  });

  const payments = useMemo(() => paymentsQuery.data || [], [paymentsQuery.data]);
  const payouts = useMemo(() => payoutsQuery.data || [], [payoutsQuery.data]);
  const members = useMemo(() => membersQuery.data || [], [membersQuery.data]);
  const trainers = useMemo(() => trainersQuery.data || [], [trainersQuery.data]);

  const filteredPayments = useMemo(() => {
    const q = normalizeForSearch(debouncedSearch);
    return payments.filter((p) => {
      const matchesQ =
        !q ||
        normalizeForSearch(p.memberName).includes(q) ||
        normalizeForSearch(p.invoiceNumber).includes(q) ||
        normalizeForSearch(p.description).includes(q);
      const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
      const matchesCat = categoryFilter === "ALL" || p.category === categoryFilter;
      return matchesQ && matchesStatus && matchesCat;
    });
  }, [payments, debouncedSearch, statusFilter, categoryFilter]);

  const debtorPayments = useMemo(
    () => payments.filter((p) => p.status === "PENDING" || p.status === "OVERDUE"),
    [payments]
  );

  const pagination = usePagination(filteredPayments, 8);

  const handleCreatePayment = async (values: PaymentFormValues) => {
    try {
      await apiClient.post("/api/finance/payments", values);
      toast.success("فاکتور جدید با موفقیت ثبت شد.");
      paymentForm.reset({ ...paymentForm.getValues(), memberId: "", memberName: "", description: "", discount: 0 });
      paymentModal.close();
      await refetchAll();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ثبت فاکتور.");
    }
  };

  const handleCreatePayout = async (values: PayoutFormValues) => {
    try {
      await apiClient.post("/api/finance/payouts", values);
      toast.success("تسویه‌حساب مربی ثبت شد.");
      payoutForm.reset();
      payoutModal.close();
      await refetchAll();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ثبت تسویه.");
    }
  };

  const handleChangePaymentStatus = async (payment: Payment, status: PaymentStatus) => {
    try {
      await apiClient.patch(`/api/finance/payments/${payment.id}`, { status });
      toast.success(`وضعیت فاکتور ${payment.invoiceNumber} به‌روزرسانی شد.`);
      await refetchAll();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در تغییر وضعیت.");
    }
  };

  const handleMarkPayoutPaid = async (payout: TrainerPayout) => {
    try {
      await apiClient.patch(`/api/finance/payouts/${payout.id}`, {
        status: payout.status === "PAID" ? "PENDING" : "PAID",
      });
      toast.success("وضعیت تسویه مربی به‌روزرسانی شد.");
      await refetchAll();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در تغییر وضعیت تسویه.");
    }
  };

  const handleDeletePayment = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await apiClient.delete(`/api/finance/payments/${deleteTarget.id}`);
      toast.success("فاکتور حذف شد.");
      setDeleteTarget(null);
      await refetchAll();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در حذف فاکتور.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `mana-finance-${todayIso()}.csv`,
      ["شماره فاکتور", "پرداخت‌کننده", "دسته‌بندی", "مبلغ کل", "تخفیف", "مبلغ نهایی", "روش", "وضعیت", "تاریخ"],
      filteredPayments.map((p) => [
        p.invoiceNumber,
        p.memberName,
        p.category,
        p.amount,
        p.discount,
        p.finalAmount,
        p.method,
        PAYMENT_STATUS_META[p.status].label,
        formatJalaliDate(p.createdAt),
      ])
    );
    toast.success("خروجی CSV آماده و دانلود شد.");
  };

  if (summaryQuery.isLoading || paymentsQuery.isLoading) return <PageSkeleton />;
  const summary = summaryQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="امور مالی، شهریه‌ها و تسویه مربیان"
        description="مدیریت کامل فاکتورها، مطالبات معوق، پورسانت مربیان و گزارش‌گیری درآمد"
        actions={
          <>
            <Button variant="secondary" onClick={handleExportCsv} leftIcon={<Download className="w-4 h-4" />}>
              خروجی CSV
            </Button>
            <Button variant="outline" onClick={payoutModal.open} leftIcon={<Users className="w-4 h-4" />}>
              ثبت تسویه مربی
            </Button>
            <Button onClick={paymentModal.open} leftIcon={<Plus className="w-4 h-4" />}>
              ثبت فاکتور جدید
            </Button>
          </>
        }
      />

      {summary && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              label="درآمد ماه جاری"
              value={formatCurrency(summary.monthRevenue)}
              subtext={`درآمد کل ثبت‌شده: ${formatCompactCurrency(summary.totalRevenue)}`}
              trend={{
                value: formatPercent(summary.revenueGrowthPercent),
                positive: summary.revenueGrowthPercent >= 0,
              }}
              icon={<TrendingUp className="w-6 h-6" />}
              accent="primary"
            />
            <StatCard
              label="سود خالص ماه"
              value={formatCurrency(summary.netProfit)}
              subtext={`هزینه / تسویه مربیان: ${formatCompactCurrency(summary.monthExpenses)}`}
              icon={<CheckCircle2 className="w-6 h-6" />}
              accent="success"
            />
            <StatCard
              label="مطالبات و پرداخت‌نشده"
              value={formatCurrency(summary.pendingAmount)}
              subtext={`${formatNumberFa(summary.overdueCount)} فاکتور سررسید گذشته`}
              icon={<Clock className="w-6 h-6" />}
              accent="warning"
            />
            <StatCard
              label="تسویه‌حساب معوق مربیان"
              value={formatCurrency(summary.pendingPayoutsTotal)}
              subtext={`${formatNumberFa(summary.paidInvoicesCount)} فاکتور تسویه‌شده`}
              icon={<Wallet className="w-6 h-6" />}
              accent="info"
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <Card className="xl:col-span-8">
              <h3 className="text-base font-black text-primary mb-1">نمودار درآمد و سود خالص ۶ ماه اخیر</h3>
              <p className="text-xs text-text-subtle mb-4">بر اساس تراکنش‌های تاییدشده و تسویه‌های مربیان</p>
              <div className="h-72 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={summary.monthlySeries}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#b4fe6e" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#b4fe6e" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#3f4454" vertical={false} />
                    <XAxis dataKey="month" stroke="#8da963" fontSize={12} />
                    <YAxis
                      stroke="#8da963"
                      fontSize={11}
                      tickFormatter={(v) => formatCompactCurrency(Number(v))}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1d2028",
                        borderColor: "#3f4454",
                        borderRadius: "14px",
                        direction: "rtl",
                      }}
                      formatter={(val) => formatCurrency(Number(val ?? 0))}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      name="درآمد"
                      stroke="#b4fe6e"
                      strokeWidth={2.5}
                      fill="url(#revGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="net"
                      name="سود خالص"
                      stroke="#39ff88"
                      strokeWidth={2}
                      fillOpacity={0}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="xl:col-span-4 flex flex-col">
              <h3 className="text-base font-black text-primary mb-1">سهم دسته‌بندی‌های درآمد</h3>
              <p className="text-xs text-text-subtle mb-3">توزیع فروش باشگاه</p>
              <div className="h-52 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary.categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {summary.categoryBreakdown.map((entry, idx) => (
                        <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1d2028",
                        borderColor: "#3f4454",
                        borderRadius: "12px",
                        direction: "rtl",
                      }}
                      formatter={(val) => formatCurrency(Number(val ?? 0))}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 mt-2">
                {summary.categoryBreakdown.map((cat, idx) => (
                  <div key={cat.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-text-muted">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                      />
                      {cat.name}
                    </span>
                    <span className="font-bold text-text-body">{formatCompactCurrency(cat.value)}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        items={[
          { id: "transactions", label: "همه تراکنش‌ها و فاکتورها", icon: <Receipt className="w-4 h-4" />, badge: formatNumberFa(payments.length) },
          { id: "debtors", label: "بدهکاران و معوقه‌ها", icon: <AlertTriangle className="w-4 h-4" />, badge: formatNumberFa(debtorPayments.length) },
          { id: "payouts", label: "تسویه‌حساب مربیان", icon: <Wallet className="w-4 h-4" />, badge: formatNumberFa(payouts.length) },
        ]}
      />

      {activeTab === "transactions" && (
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
                placeholder="جستجوی نام، شماره فاکتور یا توضیحات..."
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
              <option value="PAID">پرداخت‌شده</option>
              <option value="PENDING">در انتظار پرداخت</option>
              <option value="OVERDUE">معوق</option>
              <option value="REFUNDED">بازگشت‌داده‌شده</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                pagination.resetPage();
              }}
              className="bg-background border border-border rounded-2xl px-3 py-2.5 text-xs font-bold text-primary outline-none cursor-pointer"
            >
              <option value="ALL">همه دسته‌بندی‌ها</option>
              {PAYMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border/60">
            <table className="w-full text-right border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-background/70 border-b border-border text-xs text-text-subtle">
                  <th className="py-3.5 px-4 font-bold">فاکتور</th>
                  <th className="py-3.5 px-4 font-bold">پرداخت‌کننده</th>
                  <th className="py-3.5 px-4 font-bold">دسته</th>
                  <th className="py-3.5 px-4 font-bold">روش</th>
                  <th className="py-3.5 px-4 font-bold">مبلغ نهایی</th>
                  <th className="py-3.5 px-4 font-bold">تاریخ</th>
                  <th className="py-3.5 px-4 font-bold">وضعیت</th>
                  <th className="py-3.5 px-4 font-bold text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50 text-xs sm:text-sm">
                {pagination.paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-text-subtle">
                      فاکتوری یافت نشد.
                    </td>
                  </tr>
                ) : (
                  pagination.paginatedItems.map((p) => {
                    const meta = PAYMENT_STATUS_META[p.status];
                    return (
                      <tr key={p.id} className="hover:bg-background/40 transition-colors">
                        <td className="py-3.5 px-4 font-mono text-accent-cyan text-xs">{p.invoiceNumber}</td>
                        <td className="py-3.5 px-4 font-bold text-text-body">{p.memberName}</td>
                        <td className="py-3.5 px-4 text-text-subtle">{p.category}</td>
                        <td className="py-3.5 px-4 text-text-subtle">{p.method}</td>
                        <td className="py-3.5 px-4 font-bold text-primary whitespace-nowrap">
                          {formatCurrency(p.finalAmount)}
                        </td>
                        <td className="py-3.5 px-4 text-text-subtle whitespace-nowrap">
                          {formatJalaliDate(p.createdAt)}
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            {p.status !== "PAID" && (
                              <Button
                                size="sm"
                                variant="success"
                                onClick={() => handleChangePaymentStatus(p, "PAID")}
                              >
                                تسویه
                              </Button>
                            )}
                            <Button
                              size="icon"
                              variant="secondary"
                              title="مشاهده و چاپ رسید"
                              onClick={() => setReceiptPayment(p)}
                            >
                              <Printer className="w-4 h-4 text-accent-cyan" />
                            </Button>
                            <Button
                              size="icon"
                              variant="danger"
                              title="حذف فاکتور"
                              onClick={() => setDeleteTarget(p)}
                            >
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
            pageSizeOptions={[8, 15, 30]}
            unitLabel="فاکتور"
          />
        </Card>
      )}

      {activeTab === "debtors" && (
        <Card>
          {debtorPayments.length === 0 ? (
            <EmptyState
              title="هیچ بدهی معوقی وجود ندارد"
              description="تمام فاکتورهای باشگاه تسویه شده‌اند."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {debtorPayments.map((p) => {
                const meta = PAYMENT_STATUS_META[p.status];
                return (
                  <div
                    key={p.id}
                    className="p-5 rounded-2xl bg-background border border-border flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-black text-text-body">{p.memberName}</h4>
                        <span className="text-xs text-text-subtle font-mono">{p.invoiceNumber}</span>
                      </div>
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </div>
                    <p className="text-xs text-text-subtle">{p.description || p.category}</p>
                    <div className="flex items-center justify-between pt-3 border-t border-border/60">
                      <span className="text-base font-black text-warning">
                        {formatCurrency(p.finalAmount)}
                      </span>
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="secondary" onClick={() => setReceiptPayment(p)}>
                          رسید
                        </Button>
                        <Button size="sm" onClick={() => handleChangePaymentStatus(p, "PAID")}>
                          ثبت پرداخت
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {activeTab === "payouts" && (
        <Card>
          <div className="overflow-x-auto rounded-2xl border border-border/60">
            <table className="w-full text-right border-collapse min-w-[720px]">
              <thead>
                <tr className="bg-background/70 border-b border-border text-xs text-text-subtle">
                  <th className="py-3.5 px-4 font-bold">مربی</th>
                  <th className="py-3.5 px-4 font-bold">دوره</th>
                  <th className="py-3.5 px-4 font-bold">تعداد جلسات</th>
                  <th className="py-3.5 px-4 font-bold">پورسانت / پایه</th>
                  <th className="py-3.5 px-4 font-bold">پاداش</th>
                  <th className="py-3.5 px-4 font-bold">جمع کل</th>
                  <th className="py-3.5 px-4 font-bold">وضعیت</th>
                  <th className="py-3.5 px-4 font-bold text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50 text-xs sm:text-sm">
                {payouts.map((po) => (
                  <tr key={po.id} className="hover:bg-background/40 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-accent-cyan">{po.trainerName}</td>
                    <td className="py-3.5 px-4 text-text-body">{po.periodLabel}</td>
                    <td className="py-3.5 px-4">{formatNumberFa(po.sessionsCount)} جلسه</td>
                    <td className="py-3.5 px-4 text-text-subtle">
                      {formatCurrency(po.baseAmount + po.commissionAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-text-subtle">{formatCurrency(po.bonus)}</td>
                    <td className="py-3.5 px-4 font-black text-primary">
                      {formatCurrency(po.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge variant={po.status === "PAID" ? "success" : "warning"}>
                        {po.status === "PAID" ? "پرداخت‌شده" : "در انتظار"}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <Button
                        size="sm"
                        variant={po.status === "PAID" ? "secondary" : "success"}
                        onClick={() => handleMarkPayoutPaid(po)}
                      >
                        {po.status === "PAID" ? "بازگشت به معلق" : "پرداخت شد"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* مودال ثبت فاکتور جدید */}
      <Modal
        isOpen={paymentModal.isOpen}
        onClose={paymentModal.close}
        title="ثبت فاکتور / پرداخت جدید"
        subtitle="ثبت شهریه، تمدید، بوفه، کمد یا سایر دریافتی‌ها"
        size="lg"
      >
        <form onSubmit={paymentForm.handleSubmit(handleCreatePayment)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormSelect
              control={paymentForm.control}
              name="memberId"
              label="انتخاب عضو (اختیاری)"
              placeholder="مشتری متفرقه / انتخاب دستی"
              options={members.map((m) => ({ value: m.id, label: `${m.fullName} (${m.phoneNumber})` }))}
              onValueChange={(id) => {
                const found = members.find((m) => m.id === id);
                if (found) {
                  paymentForm.setValue("memberName", found.fullName);
                  paymentForm.setValue("memberPhone", found.phoneNumber);
                }
              }}
            />
            <FormInput
              control={paymentForm.control}
              name="memberName"
              label="نام پرداخت‌کننده"
              placeholder="مثلاً: رضا محمدی"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormSelect
              control={paymentForm.control}
              name="category"
              label="دسته‌بندی"
              options={PAYMENT_CATEGORIES.map((c) => ({ value: c, label: c }))}
              required
            />
            <FormSelect
              control={paymentForm.control}
              name="method"
              label="روش پرداخت"
              options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CurrencyInput control={paymentForm.control} name="amount" label="مبلغ اصلی" required />
            <CurrencyInput control={paymentForm.control} name="discount" label="تخفیف" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormSelect
              control={paymentForm.control}
              name="status"
              label="وضعیت پرداخت"
              options={[
                { value: "PAID", label: "پرداخت‌شده" },
                { value: "PENDING", label: "در انتظار پرداخت" },
                { value: "OVERDUE", label: "معوق" },
              ]}
            />
            <FormInput control={paymentForm.control} name="dueDate" label="تاریخ سررسید" type="date" dir="ltr" required />
          </div>

          <FormTextarea control={paymentForm.control} name="description" label="توضیحات" placeholder="جزئیات فاکتور..." rows={2} />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={paymentModal.close}>انصراف</Button>
            <Button type="submit" isLoading={paymentForm.formState.isSubmitting}>ثبت فاکتور</Button>
          </div>
        </form>
      </Modal>

      {/* مودال ثبت تسویه مربی */}
      <Modal
        isOpen={payoutModal.isOpen}
        onClose={payoutModal.close}
        title="ثبت تسویه‌حساب مربی"
        subtitle="محاسبه حقوق ثابت، پورسانت و پاداش ماهانه"
        size="md"
      >
        <form onSubmit={payoutForm.handleSubmit(handleCreatePayout)} className="space-y-4">
          <FormSelect
            control={payoutForm.control}
            name="trainerId"
            label="انتخاب مربی"
            placeholder="انتخاب کنید..."
            options={trainers.map((t) => ({ value: t.id, label: `${t.fullName} (${t.contractType})` }))}
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <FormInput control={payoutForm.control} name="periodLabel" label="عنوان دوره" required />
            <FormInput control={payoutForm.control} name="sessionsCount" label="تعداد جلسات" digitsOnly />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <CurrencyInput control={payoutForm.control} name="baseAmount" label="حقوق پایه" />
            <CurrencyInput control={payoutForm.control} name="commissionAmount" label="پورسانت" />
            <CurrencyInput control={payoutForm.control} name="bonus" label="پاداش" />
          </div>
          <FormSelect
            control={payoutForm.control}
            name="status"
            label="وضعیت پرداخت"
            options={[
              { value: "PENDING", label: "در انتظار پرداخت" },
              { value: "PAID", label: "پرداخت‌شده" },
            ]}
          />
          <FormTextarea control={payoutForm.control} name="note" label="یادداشت" rows={2} />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={payoutModal.close}>انصراف</Button>
            <Button type="submit" isLoading={payoutForm.formState.isSubmitting}>ذخیره تسویه‌حساب</Button>
          </div>
        </form>
      </Modal>

      <ReceiptModal payment={receiptPayment} onClose={() => setReceiptPayment(null)} />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeletePayment}
        isLoading={isDeleting}
        title="حذف فاکتور"
        description={`آیا از حذف فاکتور «${deleteTarget?.invoiceNumber}» مطمئن هستید؟`}
      />
    </div>
  );
}
