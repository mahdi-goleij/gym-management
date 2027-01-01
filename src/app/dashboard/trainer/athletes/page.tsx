"use client";

import React, { useMemo, useState } from "react";
import { Search, Phone, Eye, Calendar, TrendingDown } from "lucide-react";
import { useApiQuery, useDebounce } from "@/hooks";
import { apiClient } from "@/lib/api/client";
import { SUBSCRIPTION_STATUS_META } from "@/lib/constants";
import { formatJalaliDate, formatNumberFa, normalizeForSearch } from "@/lib/utils";
import { Avatar, Badge, Button, Card, EmptyState, Modal, PageHeader, PageSkeleton } from "@/components/ui";
import type { BodyProgress, Member } from "@/types";

export default function TrainerAthletesPage() {
  const { data, isLoading } = useApiQuery<Member[]>("/api/members");
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 200);
  const [selected, setSelected] = useState<Member | null>(null);
  const [progress, setProgress] = useState<BodyProgress[]>([]);
  const [loadingProgress, setLoadingProgress] = useState(false);

  const athletes = useMemo(() => {
    const list = data || [];
    const q = normalizeForSearch(debounced);
    if (!q) return list;
    return list.filter(
      (m) =>
        normalizeForSearch(m.fullName).includes(q) ||
        normalizeForSearch(m.phoneNumber).includes(q)
    );
  }, [data, debounced]);

  const openDetails = async (member: Member) => {
    setSelected(member);
    setLoadingProgress(true);
    try {
      const records = await apiClient.get<BodyProgress[]>(`/api/progress?memberId=${member.id}`);
      setProgress(records);
    } finally {
      setLoadingProgress(false);
    }
  };

  if (isLoading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="شاگردان تحت نظارت من"
        description="پایش وضعیت اشتراک، مشخصات تمرینی و روند پیشرفت بدنی شاگردان"
      />

      <Card>
        <div className="relative max-w-md mb-5">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجوی نام یا شماره همراه شاگرد..."
            className="w-full bg-background border border-border rounded-2xl px-4 py-2.5 pl-10 text-sm text-text-body outline-none focus:border-primary"
          />
          <Search className="w-4 h-4 text-text-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
        </div>

        {athletes.length === 0 ? (
          <EmptyState title="شاگردی یافت نشد" description="هنوز ورزشکاری به شما تخصیص داده نشده است." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {athletes.map((a) => {
              const meta = SUBSCRIPTION_STATUS_META[a.status];
              return (
                <div key={a.id} className="p-5 rounded-2xl bg-background border border-border hover:border-primary/40 transition-all space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={a.fullName} size="md" />
                      <div>
                        <h4 className="font-black text-text-body">{a.fullName}</h4>
                        <span className="text-xs font-mono text-text-subtle flex items-center gap-1" dir="ltr">
                          <Phone className="w-3 h-3" /> {a.phoneNumber}
                        </span>
                      </div>
                    </div>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </div>

                  <div className="text-xs space-y-1.5 text-text-subtle">
                    <p><strong className="text-text-muted">پکیج:</strong> {a.packageName}</p>
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-primary" />
                      اعتبار باقی‌مانده: <strong className="text-primary">{formatNumberFa(a.daysRemaining)} روز</strong>
                    </p>
                  </div>

                  <Button size="sm" variant="outline" className="w-full" onClick={() => openDetails(a)} leftIcon={<Eye className="w-4 h-4" />}>
                    مشاهده جزئیات و پیشرفت
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.fullName}
        subtitle="سوابق پیشرفت بدنی و یادداشت‌ها"
        size="lg"
      >
        {selected && (
          <div className="space-y-5">
            <div className="p-4 rounded-2xl bg-background border border-border/70 text-xs space-y-1">
              <span className="text-text-subtle block">هدف و یادداشت:</span>
              <p className="text-text-body font-semibold">{selected.notes || "یادداشتی ثبت نشده است."}</p>
            </div>

            <div className="space-y-2.5">
              <h4 className="text-sm font-black text-primary flex items-center gap-2">
                <TrendingDown className="w-4 h-4" />
                آخرین رکوردهای اندازه‌گیری
              </h4>
              {loadingProgress ? (
                <p className="text-xs text-text-subtle">در حال دریافت رکوردها...</p>
              ) : progress.length === 0 ? (
                <EmptyState title="هنوز رکورد بدنی ثبت نشده" className="py-6" />
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-border/60">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="bg-background border-b border-border text-text-subtle">
                        <th className="py-3 px-3">تاریخ</th>
                        <th className="py-3 px-3">وزن (kg)</th>
                        <th className="py-3 px-3">چربی (٪)</th>
                        <th className="py-3 px-3">کمر (cm)</th>
                        <th className="py-3 px-3">بازو (cm)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {progress.map((r) => (
                        <tr key={r.id}>
                          <td className="py-2.5 px-3">{formatJalaliDate(r.date)}</td>
                          <td className="py-2.5 px-3 font-bold text-primary">{formatNumberFa(r.weightKg)}</td>
                          <td className="py-2.5 px-3">{r.bodyFatPercent ?? "-"}</td>
                          <td className="py-2.5 px-3">{r.waistCm ?? "-"}</td>
                          <td className="py-2.5 px-3">{r.armCm ?? "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
