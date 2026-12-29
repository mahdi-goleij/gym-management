"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Search, CheckCircle2, Clock, ShieldAlert, Eye, Edit3, Trash2 } from "lucide-react";
import { Member, WorkoutPackage } from "@/types/manager";
import ManageMemberModal from "./ManageMemberModal";
import DeleteConfirmModal from "./DeleteConfirmModal";
import styles from "@/app/dashboard/manager/Pagination.module.css";

interface MembersSectionProps {
  members: Member[];
  packagesList: WorkoutPackage[];
  onRenewSubscription: (memberId: string, addedDays: number) => void;
  onDeleteMember: (memberId: string) => void;
}

export default function MembersSection({ 
  members, 
  packagesList, 
  onRenewSubscription, 
  onDeleteMember 
}: MembersSectionProps) {
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [packageFilter, setPackageFilter] = useState<string>("ALL");

  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);

  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);

  const [memberToDelete, setMemberToDelete] = useState<Member | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
      setPage(1);
    }, 200);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const uniquePackages = Array.from(new Set(packagesList.map(p => `${p.sportName} (${p.packageType}) — ${p.duration}`)));

  // تبدیل تمام اعداد فارسی و عربی به اعداد انگلیسی استاندارد جهت جستجوی دوطرفه
  const normalizeDigitsAndText = (text?: string) => {
    if (!text) return "";
    return text
      .toLowerCase()
      .trim()
      .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  };

  // منطق فیلتر فقط بر اساس نام و شماره همراه (دو زبانه)
  const filteredMembers = members.filter((member) => {
    const query = normalizeDigitsAndText(debouncedSearchQuery);

    const normalizedName = normalizeDigitsAndText(member.fullName);
    const normalizedPhone = normalizeDigitsAndText(member.phoneNumber || member.mobile);

    // جستجو دقیقاً و فقط روی نام و شماره همراه
    const matchesSearch = !query || normalizedName.includes(query) || normalizedPhone.includes(query);
    
    const matchesStatus = statusFilter === "ALL" || member.status === statusFilter;
    const matchesPackage = packageFilter === "ALL" || (member.packageName && member.packageName.includes(packageFilter));
    
    return matchesSearch && matchesStatus && matchesPackage;
  });

  const totalPages = Math.ceil(filteredMembers.length / itemsPerPage) || 1;
  const startIndex = (page - 1) * itemsPerPage;
  const currentMembers = filteredMembers.slice(startIndex, startIndex + itemsPerPage);

  const handleOpenDetails = (member: Member) => {
    setSelectedMember(member);
    setIsManageModalOpen(true);
  };

  const handleOpenDeleteModal = (member: Member) => {
    setMemberToDelete(member);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (memberToDelete) {
      onDeleteMember(memberToDelete.id);
      setIsDeleteModalOpen(false);
      setMemberToDelete(null);
    }
  };

  const renderStatusBadge = (days: number) => {
    if (days <= 0) {
      return (
        <span className="px-3 py-1 rounded-full bg-red-500/10 text-red-400 border border-red-500/20 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap">
          <ShieldAlert className="w-3.5 h-3.5"/> منقضی شده
        </span>
      );
    } else if (days <= 5) {
      return (
        <span className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5"/> رو به اتمام
        </span>
      );
    } else {
      return (
        <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5"/> فعال
        </span>
      );
    }
  };

  return (
    <div className="p-5 sm:p-6 lg:p-8 rounded-3xl bg-[#1d2028] border border-[#3f4454] shadow-xl space-y-6" dir="rtl">
      
      <ManageMemberModal
        isOpen={isManageModalOpen}
        member={selectedMember}
        onClose={() => setIsManageModalOpen(false)}
        onRenewSubscription={onRenewSubscription}
      />

      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        memberName={memberToDelete?.fullName || ""}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />

      <div className="flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-black text-[#b4fe6e]">مدیریت اعضای باشگاه</h3>
            <p className="text-xs text-[#8da963] mt-1">مشاهده و فیلتر اطلاعات کامل ورزشکاران</p>
          </div>

          <button 
            type="button"
            onClick={() => router.push("/dashboard/manager/members/create")}
            style={{ backgroundColor: "#b4fe6e", color: "#23262f" }} 
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl font-black text-sm shadow-lg hover:opacity-95 transition-all cursor-pointer border-0 shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            افزودن عضو جدید
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
          <div className="relative w-full">
            <input
              type="text"
              placeholder="جستجو بر اساس نام یا شماره همراه..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-2.5 text-sm text-[#b4fe6e] placeholder:text-[#8da963]/50 focus:outline-none focus:border-[#b4fe6e] transition-all shadow-inner"
            />
            <Search className="w-4 h-4 text-[#8da963] absolute left-3 top-1/2 -translate-y-1/2" />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-3 py-2.5 text-xs font-bold text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e]"
          >
            <option value="ALL">همه وضعیت‌ها</option>
            <option value="ACTIVE">فقط فعال</option>
            <option value="WARNING">رو به اتمام</option>
            <option value="EXPIRED">منقضی شده</option>
          </select>

          <select
            value={packageFilter}
            onChange={(e) => { setPackageFilter(e.target.value); setPage(1); }}
            className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-3 py-2.5 text-xs font-bold text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e]"
          >
            <option value="ALL">همه پکیج‌ها</option>
            {uniquePackages.map((pkg, idx) => (
              <option key={idx} value={pkg}>{pkg}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="w-full overflow-x-auto rounded-2xl border border-[#3f4454]/50">
        <table className="w-full text-right border-collapse min-w-[750px]">
          <thead>
            <tr className="border-b border-[#3f4454] bg-[#23262f]/60 text-xs text-[#8da963]">
              <th className="py-4 px-4 font-bold">نام ورزشکار</th>
              <th className="py-4 px-4 font-bold">شماره همراه</th>
              <th className="py-4 px-4 font-bold">پکیج تمرینی</th>
              <th className="py-4 px-4 font-bold">اعتبارسنجی اشتراک</th>
              <th className="py-4 px-4 font-bold">وضعیت</th>
              <th className="py-4 px-4 font-bold">مبلغ پرداختی</th>
              <th className="py-4 px-4 font-bold text-center">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#3f4454]/50 text-sm">
            {currentMembers.length > 0 ? (
              currentMembers.map((member) => (
                <tr key={member.id} className="hover:bg-[#23262f]/40 transition-colors">
                  <td className="py-4 px-4 font-bold text-[#8dfee0]">{member.fullName}</td>
                  <td className="py-4 px-4 font-mono text-[#d4ff9c]" dir="ltr">{member.phoneNumber || member.mobile}</td>
                  <td className="py-4 px-4 text-[#d4ff9c] font-semibold">{member.packageName}</td>
                  
                  <td className="py-4 px-4 font-mono text-xs text-[#8da963]">
                    {member.daysRemaining > 0 ? `${member.daysRemaining.toLocaleString('fa-IR')} روز باقی‌مانده` : "پایان یافته"}
                  </td>

                  <td className="py-4 px-4">
                    {renderStatusBadge(member.daysRemaining)}
                  </td>
                  
                  <td className="py-4 px-4 font-mono font-bold whitespace-nowrap">
                    {member.paidAmountFormatted === "پرداخت نشده" ? (
                      <span className="px-3 py-1 rounded-full bg-red-500/10 text-red-400 border border-red-500/20 text-xs inline-block">
                        پرداخت نشده
                      </span>
                    ) : (
                      <span className="text-[#b4fe6e]">{member.paidAmountFormatted || "پرداخت شده"}</span>
                    )}
                  </td>

                  <td className="py-4 px-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button 
                        type="button"
                        onClick={() => handleOpenDetails(member)}
                        className="p-2 rounded-xl bg-[#23262f] border border-[#3f4454] text-[#8dfee0] hover:border-[#8dfee0] transition-all cursor-pointer"
                        title="مشاهده جزئیات کامل"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      <button 
                        type="button"
                        onClick={() => router.push(`/dashboard/manager/members/${member.id}/edit`)}
                        className="p-2 rounded-xl bg-[#23262f] border border-[#3f4454] text-[#b4fe6e] hover:border-[#b4fe6e] transition-all cursor-pointer"
                        title="ویرایش ورزشکار"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button 
                        type="button"
                        onClick={() => handleOpenDeleteModal(member)}
                        className="p-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all cursor-pointer"
                        title="حذف عضو"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#8da963] text-sm">موردی یافت نشد.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className={styles.paginationContainer}>
        <div className={styles.perPageSelector}>
          <span>تعداد در صفحه:</span>
          <select value={itemsPerPage} onChange={(e) => { setItemsPerPage(Number(e.target.value)); setPage(1); }} className={styles.perPageSelect}>
            <option value={5}>۵ نفر</option>
            <option value={10}>۱۰ نفر</option>
            <option value={20}>۲۰ نفر</option>
          </select>
          <span className="text-xs text-[#8dfee0]/70 mr-2">(مجموع: {filteredMembers.length})</span>
        </div>

        <div className={styles.pagination}>
          <button type="button" onClick={() => setPage(p => Math.max(p - 1, 1))} className={page === 1 ? styles.disabled : ""} disabled={page === 1}>قبلی</button>
          {Array.from({ length: totalPages }, (_, index) => {
            const pageNum = index + 1;
            return (
              <p key={pageNum} onClick={() => setPage(pageNum)} className={page === pageNum ? styles.selected : ""}>
                {pageNum.toLocaleString('fa-IR')}
              </p>
            );
          })}
          <button type="button" onClick={() => setPage(p => Math.min(p + 1, totalPages))} className={page === totalPages ? styles.disabled : ""} disabled={page === totalPages}>بعدی</button>
        </div>
      </div>

    </div>
  );
}