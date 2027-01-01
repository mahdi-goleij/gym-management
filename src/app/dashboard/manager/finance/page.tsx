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
  Receipt,
  AlertTriangle,
  Users,
  ShieldCheck,
  XCircle,
  Banknote,
  RotateCcw,
  Ban,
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
  PaymentMethod,
  Trainer,
  TrainerPayout,
} from "@/types";

const PIE_COLORS = ["#b4fe6e", "#39ff88", "#38bdf8", "#ffd166", "#ff6b6b", "#a78bfa"];

export default function ManagerFinancePage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<"approvals" | "transactions" | "debtors" | "payouts">("transactions");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 200);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");

  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // Action modals
  const [rejectTarget, setRejectTarget] = useState<Payment | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const [recordTarget, setRecordTarget] = useState<Payment | null>(null);
  const [recordAmount, setRecordAmount] = useState("");
  const [recordMethod, setRecordMethod] = useState<PaymentMethod>("کارت‌خوان");
  const [recordTracking, setRecordTracking] = useState("");
  const [recordNote, setRecordNote] = useState("");

  const [refundTarget, setRefundTarget] = useState<Payment | null>(null);
  const [refundReason, setRefundReason] = useState("");

  const [cancelTarget, setCancelTarget] = useState<Payment | null>(null);
  const [cancelReason, setCancelReason] = useState("");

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

  const awaitingApprovalPayments = useMemo(
    () => payments.filter((p) => p.status === "AWAITING_APPROVAL"),
    [payments]
  );

  const filteredPayments = useMemo(() => {
    const q = normalizeForSearch(debouncedSearch);
    return payments.filter((p) => {
      const matchesQ =
        !q ||
        normalizeForSearch(p.memberName).includes(q) ||
        normalizeForSearch(p.invoiceNumber).includes(q) ||
        normalizeForSearch(p.submittedTrackingCode).includes(q) ||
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
      paymentForm.reset({
        ...paymentForm.getValues(),
        memberId: "",
        memberName: "",
        memberPhone: "",
        description: "",
        discount: 0,
        initialPaidAmount: undefined,
      });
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

  const handleApprovePayment = async (payment: Payment) => {
    setIsBusy(true);
    try {
      await apiClient.post(`/api/finance/payments/${payment.id}/approve`, {});
      toast.success(`فاکتور ${payment.invoiceNumber} تایید و تسویه شد.`);
      await refetchAll();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در تایید فاکتور.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleRejectPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget || rejectReason.trim().length < 3) {
      toast.error("لطفاً دلیل رد درخواست را بنویسید.");
      return;
    }
    setIsBusy(true);
    try {
      await apiClient.post(`/api/finance/payments/${rejectTarget.id}/reject`, {
        reason: rejectReason.trim(),
      });
      toast.success(`درخواست پرداخت ${rejectTarget.invoiceNumber} رد شد.`);
      setRejectTarget(null);
      setRejectReason("");
      await refetchAll();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در رد درخواست.");
    } finally {
      setIsBusy(false);
    }
  };

  const openRecordModal = (payment: Payment) => {
    setRecordTarget(payment);
    setRecordAmount(String(payment.remainingAmount));
    setRecordMethod(payment.submittedMethod || payment.method || "کارت‌خوان");
    setRecordTracking(payment.submittedTrackingCode || "");
    setRecordNote("");
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recordTarget) return;
    const numericAmount = Number(recordAmount);
    if (!Number.isInteger(numericAmount) || numericAmount < 1000) {
      toast.error("مبلغ دریافتی باید عدد صحیح و حداقل ۱,۰۰۰ تومان باشد.");
      return;
    }
    setIsBusy(true);
    try {
      await apiClient.post(`/api/finance/payments/${recordTarget.id}/record-payment`, {
        amount: numericAmount,
        method: recordMethod,
        trackingCode: recordTracking.trim() || undefined,
        note: recordNote.trim() || undefined,
      });
      toast.success("پرداخت با موفقیت در دفتر کل ثبت شد.");
      setRecordTarget(null);
      await refetchAll();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در ثبت پرداخت.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleRefundPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget || refundReason.trim().length < 3) {
      toast.error("دلیل استرداد وجه الزامی است.");
      return;
    }
    setIsBusy(true);
    try {
      await apiClient.post(`/api/finance/payments/${refundTarget.id}/refund`, {
        reason: refundReason.trim(),
      });
      toast.success(`فاکتور ${refundTarget.invoiceNumber} استرداد شد.`);
      setRefundTarget(null);
      setRefundReason("");
      await refetchAll();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در استرداد وجه.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleCancelPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget) return;
    setIsBusy(true);
    try {
      await apiClient.post(`/api/finance/payments/${cancelTarget.id}/cancel`, {
        reason: cancelReason.trim() || undefined,
      });
      toast.success(`فاکتور ${cancelTarget.invoiceNumber} لغو شد.`);
      setCancelTarget(null);
      setCancelReason("");
      await refetchAll();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "خطا در لغو فاکتور.");
    } finally {
      setIsBusy(false);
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

  const handleExportCsv = () => {
    downloadCsv(
      `mana-finance-${todayIso()}.csv`,
      ["شماره فاکتور", "پرداخت‌کننده", "دسته‌بندی", "مبلغ کل", "تخفیف", "مبلغ نهایی", "پرداخت‌شده", "مانده", "روش", "کد پیگیری", "وضعیت", "تاریخ"],
      filteredPayments.map((p) => [
        p.invoiceNumber,
        p.memberName,
        p.category,
        p.amount,
        p.discount,
        p.finalAmount,
        p.paidAmount,
        p.remainingAmount,
        p.method,
        p.submittedTrackingCode || "",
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
        description="دفتر کل تراکنش‌ها (Ledger)، تایید پرداخت‌های دستی ورزشکاران، ثبت پرداخت جزئی و مدیریت تسویه مربیان"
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
              subtext={`${formatNumberFa(summary.overdueCount)} معوق • ${formatNumberFa(summary.awaitingApprovalCount)} در انتظار تایید`}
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
          {
            id: "approvals",
            label: "در انتظار تایید",
            icon: <ShieldCheck className="w-4 h-4" />,
            badge: formatNumberFa(awaitingApprovalPayments.length),
          },
          {
            id: "transactions",
            label: "همه فاکتورها",
            icon: <Receipt className="w-4 h-4" />,
            badge: formatNumberFa(payments.length),
          },
          {
            id: "debtors",
            label: "بدهکاران و معوقه‌ها",
            icon: <AlertTriangle className="w-4 h-4" />,
            badge: formatNumberFa(debtorPayments.length),
          },
          {
            id: "payouts",
            label: "تسویه‌حساب مربیان",
            icon: <Wallet className="w-4 h-4" />,
            badge: formatNumberFa(payouts.length),
          },
        ]}
      />

      {activeTab === "approvals" && (
        <Card>
          {awaitingApprovalPayments.length === 0 ? (
            <EmptyState
              title="درخواست پرداختی در انتظار تایید نیست"
              description="تمام رسیدها و کدهای پیگیری ارسالی ورزشکاران بررسی شده‌اند."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {awaitingApprovalPayments.map((p) => (
                <div
                  key={p.id}
                  className="p-5 rounded-2xl bg-background border border-info/40 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-black text-text-body">{p.memberName}</h4>
                      <span className="text-xs text-text-subtle font-mono">{p.invoiceNumber}</span>
                    </div>
                    <Badge variant="info">در انتظار تایید</Badge>
                  </div>
                  <p className="text-xs text-text-subtle">{p.description || p.category}</p>
                  <div className="p-3 rounded-xl bg-surface border border-border/60 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-text-subtle">کد پیگیری:</span>
                      <span className="font-mono font-bold text-accent-cyan">{p.submittedTrackingCode || "-"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-subtle">روش اعلام‌شده:</span>
                      <span className="font-bold text-text-body">{p.submittedMethod || p.method}</span>
                    </div>
                    {p.submittedPaidAt && (
                      <div className="flex justify-between">
                        <span className="text-text-subtle">تاریخ اعلام‌شده:</span>
                        <span className="font-bold text-text-body">{formatJalaliDate(p.submittedPaidAt)}</span>
                      </div>
                    )}
                    {p.submittedNote && <p className="text-text-muted pt-1 border-t border-border/50">{p.submittedNote}</p>}
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-border/60">
                    <span className="text-base font-black text-primary">
                      {formatCurrency(p.remainingAmount)}
                    </span>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="secondary" onClick={() => setReceiptPayment(p)}>
                        جزئیات
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={isBusy}
                        onClick={() => {
                          setRejectTarget(p);
                          setRejectReason("");
                        }}
                        leftIcon={<XCircle className="w-3.5 h-3.5" />}
                      >
                        رد
                      </Button>
                      <Button
                        size="sm"
                        variant="success"
                        isLoading={isBusy}
                        onClick={() => handleApprovePayment(p)}
                        leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      >
                        تایید نهایی
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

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
                placeholder="جستجوی نام، شماره فاکتور یا کد پیگیری..."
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
              <option value="AWAITING_APPROVAL">در انتظار تایید مدیر</option>
              <option value="PAID">پرداخت‌شده</option>
              <option value="PENDING">در انتظار پرداخت</option>
              <option value="OVERDUE">معوق</option>
              <option value="REFUNDED">استردادشده</option>
              <option value="CANCELLED">لغوشده</option>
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
            <table className="w-full text-right border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-background/70 border-b border-border text-xs text-text-subtle">
                  <th className="py-3.5 px-4 font-bold">فاکتور</th>
                  <th className="py-3.5 px-4 font-bold">پرداخت‌کننده</th>
                  <th className="py-3.5 px-4 font-bold">دسته</th>
                  <th className="py-3.5 px-4 font-bold">مبلغ نهایی</th>
                  <th className="py-3.5 px-4 font-bold">پرداختی / مانده</th>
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
                    const isOpen =
                      p.status === "PENDING" ||
                      p.status === "OVERDUE" ||
                      p.status === "AWAITING_APPROVAL";
                    return (
                      <tr key={p.id} className="hover:bg-background/40 transition-colors">
                        <td className="py-3.5 px-4 font-mono text-accent-cyan text-xs">
                          {p.invoiceNumber}
                          {p.submittedTrackingCode && (
                            <span className="block text-[10px] text-text-subtle mt-0.5">
                              {p.submittedTrackingCode}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-text-body">{p.memberName}</td>
                        <td className="py-3.5 px-4 text-text-subtle">{p.category}</td>
                        <td className="py-3.5 px-4 font-bold text-primary whitespace-nowrap">
                          {formatCurrency(p.finalAmount)}
                        </td>
                        <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                          <span className="text-success block font-bold">{formatCurrency(p.paidAmount)}</span>
                          {p.remainingAmount > 0 && (
                            <span className="text-warning block">مانده: {formatCurrency(p.remainingAmount)}</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-text-subtle whitespace-nowrap">
                          {formatJalaliDate(p.createdAt)}
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            {isOpen && (
                              <>
                                <Button
                                  size="sm"
                                  variant="success"
                                  disabled={isBusy}
                                  onClick={() => handleApprovePayment(p)}
                                >
                                  تایید
                                </Button>
                                <Button
                                  size="icon"
                                  variant="secondary"
                                  title="ثبت پرداخت جزئی"
                                  onClick={() => openRecordModal(p)}
                                >
                                  <Banknote className="w-4 h-4 text-success" />
                                </Button>
                                {p.paidAmount === 0 && (
                                  <Button
                                    size="icon"
                                    variant="danger"
                                    title="لغو فاکتور"
                                    onClick={() => {
                                      setCancelTarget(p);
                                      setCancelReason("");
                                    }}
                                  >
                                    <Ban className="w-4 h-4" />
                                  </Button>
                                )}
                              </>
                            )}
                            {p.status === "PAID" && (
                              <Button
                                size="icon"
                                variant="secondary"
                                title="استرداد وجه"
                                onClick={() => {
                                  setRefundTarget(p);
                                  setRefundReason("");
                                }}
                              >
                                <RotateCcw className="w-4 h-4 text-warning" />
                              </Button>
                            )}
                            <Button
                              size="icon"
                              variant="secondary"
                              title="مشاهده رسید و دفتر کل"
                              onClick={() => setReceiptPayment(p)}
                            >
                              <Printer className="w-4 h-4 text-accent-cyan" />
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
                        {formatCurrency(p.remainingAmount)}
                      </span>
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="secondary" onClick={() => openRecordModal(p)}>
                          پرداخت جزئی
                        </Button>
                        <Button size="sm" disabled={isBusy} onClick={() => handleApprovePayment(p)}>
                          تسویه کامل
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <CurrencyInput control={paymentForm.control} name="amount" label="مبلغ اصلی" required />
            <CurrencyInput control={paymentForm.control} name="discount" label="تخفیف" />
            <CurrencyInput control={paymentForm.control} name="initialPaidAmount" label="پرداختی اولیه (اختیاری)" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormSelect
              control={paymentForm.control}
              name="status"
              label="وضعیت فاکتور"
              options={[
                { value: "PAID", label: "پرداخت‌شده (تسویه کامل)" },
                { value: "PENDING", label: "در انتظار پرداخت / جزئی" },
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

      {/* مودال رد درخواست پرداخت */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`رد درخواست پرداخت ${rejectTarget?.invoiceNumber || ""}`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejectTarget(null)}>انصراف</Button>
            <Button type="submit" form="reject-payment-form" variant="danger" isLoading={isBusy}>
              ثبت رد درخواست
            </Button>
          </>
        }
      >
        <form id="reject-payment-form" onSubmit={handleRejectPayment} className="space-y-3">
          <p className="text-xs text-text-subtle">
            دلیل رد برای ورزشکار نمایش داده می‌شود و امکان ثبت مجدد کد پیگیری صحیح برای او باز خواهد شد.
          </p>
          <textarea
            rows={3}
            required
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="مثلاً کد پیگیری در گردش حساب یافت نشد..."
            className="w-full bg-background border border-border rounded-2xl px-4 py-2.5 text-sm text-text-body outline-none focus:border-primary"
          />
        </form>
      </Modal>

      {/* مودال ثبت پرداخت جزئی */}
      <Modal
        isOpen={Boolean(recordTarget)}
        onClose={() => setRecordTarget(null)}
        title={`ثبت پرداخت — ${recordTarget?.invoiceNumber || ""}`}
        subtitle={recordTarget ? `مانده فعلی: ${formatCurrency(recordTarget.remainingAmount)}` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRecordTarget(null)}>انصراف</Button>
            <Button type="submit" form="record-payment-form" variant="success" isLoading={isBusy}>
              ثبت در دفتر کل
            </Button>
          </>
        }
      >
        <form id="record-payment-form" onSubmit={handleRecordPayment} className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-bold text-text-subtle block">مبلغ دریافتی (تومان)</label>
            <input
              type="number"
              dir="ltr"
              required
              min={1000}
              max={recordTarget?.remainingAmount}
              step={1}
              value={recordAmount}
              onChange={(e) => setRecordAmount(e.target.value)}
              className="w-full bg-background border border-border rounded-2xl px-4 py-2.5 text-sm font-mono text-left text-text-body outline-none focus:border-primary"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-text-subtle block">روش پرداخت</label>
            <select
              value={recordMethod}
              onChange={(e) => setRecordMethod(e.target.value as PaymentMethod)}
              className="w-full bg-background border border-border rounded-2xl px-4 py-2.5 text-sm text-text-body outline-none focus:border-primary"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-text-subtle block">کد پیگیری (اختیاری)</label>
            <input
              type="text"
              dir="ltr"
              value={recordTracking}
              onChange={(e) => setRecordTracking(e.target.value)}
              className="w-full bg-background border border-border rounded-2xl px-4 py-2.5 text-sm font-mono text-left text-text-body outline-none focus:border-primary"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-text-subtle block">یادداشت (اختیاری)</label>
            <input
              type="text"
              value={recordNote}
              onChange={(e) => setRecordNote(e.target.value)}
              className="w-full bg-background border border-border rounded-2xl px-4 py-2.5 text-sm text-text-body outline-none focus:border-primary"
            />
          </div>
        </form>
      </Modal>

      {/* مودال استرداد وجه */}
      <Modal
        isOpen={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        title={`استرداد وجه فاکتور ${refundTarget?.invoiceNumber || ""}`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRefundTarget(null)}>انصراف</Button>
            <Button type="submit" form="refund-payment-form" variant="danger" isLoading={isBusy}>
              ثبت استرداد
            </Button>
          </>
        }
      >
        <form id="refund-payment-form" onSubmit={handleRefundPayment} className="space-y-3">
          <p className="text-xs text-text-subtle">
            با استرداد وجه، یک تراکنش معکوس (`REFUND`) در دفتر کل ثبت شده و درآمد/تراز مالی ورزشکار اصلاح می‌شود.
          </p>
          <textarea
            rows={3}
            required
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            placeholder="دلیل استرداد وجه..."
            className="w-full bg-background border border-border rounded-2xl px-4 py-2.5 text-sm text-text-body outline-none focus:border-primary"
          />
        </form>
      </Modal>

      {/* مودال لغو فاکتور */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={`لغو فاکتور ${cancelTarget?.invoiceNumber || ""}`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelTarget(null)}>انصراف</Button>
            <Button type="submit" form="cancel-payment-form" variant="danger" isLoading={isBusy}>
              تایید لغو
            </Button>
          </>
        }
      >
        <form id="cancel-payment-form" onSubmit={handleCancelPayment} className="space-y-3">
          <p className="text-xs text-text-subtle">
            برای حفظ تاریخچه حسابرسی، فاکتور لغو می‌شود و بدهی آن از حساب ورزشکار کسر خواهد شد.
          </p>
          <input
            type="text"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="دلیل لغو (اختیاری)..."
            className="w-full bg-background border border-border rounded-2xl px-4 py-2.5 text-sm text-text-body outline-none focus:border-primary"
          />
        </form>
      </Modal>

      <ReceiptModal payment={receiptPayment} onClose={() => setReceiptPayment(null)} />
    </div>
  );
}
