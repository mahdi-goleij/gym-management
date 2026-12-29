"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { UserCheck, Search, Trash2, Edit3, ShieldCheck, ShieldAlert, Eye } from "lucide-react";
import { Trainer } from "@/types/manager";
import DeleteConfirmModal from "@/components/dashboard/members/DeleteConfirmModal";
import ManageTrainerModal from "@/components/dashboard/trainers/ManageTrainerModal";
import styles from "@/app/dashboard/manager/Pagination.module.css";

export default function TrainersPage() {
  const router = useRouter();

  const [trainers, setTrainers] = useState<Trainer[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mana_trainers");
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return [
      {
        id: "tr-1",
        fullName: "استاد علی علوی",
        mobile: "09123333333",
        nationalId: "0011223344",
        specialty: "بدنسازی",
        contractType: "درصدی",
        status: "active",
        joinDate: "۱۴۰۲/۰۵/۱۰",
      },
    ];
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [specialtyFilter, setSpecialtyFilter] = useState("ALL");
  const [contractFilter, setContractFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);

  const [trainerToDelete, setTrainerToDelete] = useState<Trainer | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedTrainerForModal, setSelectedTrainerForModal] = useState<Trainer | null>(null);

  const sportsList = (() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mana_sports_list_obj");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            return parsed
              .filter((s: { active: boolean; name: string }) => s.active)
              .map((s: { name: string }) => s.name);
          }
        } catch (e) { console.error(e); }
      }
    }
    return ["بدنسازی", "فیتنس", "کراس‌فیت", "یوگا"];
  })();

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("mana_trainers", JSON.stringify(trainers));
    }
  }, [trainers]);

  const handleToggleStatus = (id: string) => {
    setTrainers(
      trainers.map((t) =>
        t.id === id ? { ...t, status: t.status === "active" ? "inactive" : "active" } : t
      )
    );
    if (selectedTrainerForModal && selectedTrainerForModal.id === id) {
      setSelectedTrainerForModal(prev => prev ? { ...prev, status: prev.status === "active" ? "inactive" : "active" } : null);
    }
  };

  const handleConfirmDelete = () => {
    if (trainerToDelete) {
      setTrainers(trainers.filter((t) => t.id !== trainerToDelete.id));
      setIsDeleteModalOpen(false);
      setTrainerToDelete(null);
    }
  };

  const normalizeDigitsAndText = (text?: string) => {
    if (!text) return "";
    return text
      .toLowerCase()
      .trim()
      .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  };

  const filteredTrainers = trainers.filter((t) => {
    const query = normalizeDigitsAndText(searchTerm);
    const normalizedName = normalizeDigitsAndText(t.fullName);
    const normalizedPhone = normalizeDigitsAndText(t.mobile);

    const matchesSearch = !query || normalizedName.includes(query) || normalizedPhone.includes(query);
    const matchesSpecialty = specialtyFilter === "ALL" || t.specialty === specialtyFilter;
    const matchesContract = contractFilter === "ALL" || t.contractType === contractFilter;
    const matchesStatus = statusFilter === "ALL" || t.status === statusFilter;

    return matchesSearch && matchesSpecialty && matchesContract && matchesStatus;
  });

  const totalPages = Math.ceil(filteredTrainers.length / itemsPerPage) || 1;
  const startIndex = (page - 1) * itemsPerPage;
  const currentTrainers = filteredTrainers.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="p-5 sm:p-6 lg:p-8 rounded-3xl bg-[#1d2028] border border-[#3f4454] shadow-xl space-y-6" dir="rtl">
      
      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        memberName={trainerToDelete?.fullName || ""}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />

      <ManageTrainerModal
        isOpen={Boolean(selectedTrainerForModal)}
        trainer={selectedTrainerForModal}
        onClose={() => setSelectedTrainerForModal(null)}
        onToggleStatus={handleToggleStatus}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-[#b4fe6e]">مدیریت مربیان باشگاه</h3>
          <p className="text-xs text-[#8da963] mt-1">مشاهده و مدیریت اساتید و مربیان مجموعه</p>
        </div>

        <button 
          type="button"
          onClick={() => router.push("/dashboard/manager/trainers/create")}
          style={{ backgroundColor: "#b4fe6e", color: "#23262f" }} 
          className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl font-black text-sm shadow-lg hover:opacity-95 transition-all cursor-pointer border-0 shrink-0"
        >
          <UserCheck className="w-4 h-4" />
          افزودن مربی جدید
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative w-full">
          <input
            type="text"
            placeholder="جستجو نام یا شماره همراه..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
            className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-2.5 text-sm text-[#b4fe6e] placeholder:text-[#8da963]/50 focus:outline-none focus:border-[#b4fe6e] shadow-inner"
          />
          <Search className="w-4 h-4 text-[#8da963] absolute left-3 top-1/2 -translate-y-1/2" />
        </div>

        <select
          value={specialtyFilter}
          onChange={(e) => { setSpecialtyFilter(e.target.value); setPage(1); }}
          className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-3 py-2.5 text-xs font-bold text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e]"
        >
          <option value="ALL">همه رشته‌های تخصصی</option>
          {sportsList.map((sport, idx) => (
            <option key={idx} value={sport} className="bg-[#1d2028] text-[#b4fe6e]">
              {sport}
            </option>
          ))}
        </select>

        <select
          value={contractFilter}
          onChange={(e) => { setContractFilter(e.target.value); setPage(1); }}
          className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-3 py-2.5 text-xs font-bold text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e]"
        >
          <option value="ALL">همه انواع قرارداد</option>
          <option value="درصدی" className="bg-[#1d2028] text-[#b4fe6e]">درصدی</option>
          <option value="حقوق ثابت" className="bg-[#1d2028] text-[#b4fe6e]">حقوق ثابت</option>
          <option value="جلسه‌ای" className="bg-[#1d2028] text-[#b4fe6e]">جلسه‌ای</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-3 py-2.5 text-xs font-bold text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e]"
        >
          <option value="ALL">همه وضعیت‌ها</option>
          <option value="active" className="bg-[#1d2028] text-[#b4fe6e]">فقط فعال</option>
          <option value="inactive" className="bg-[#1d2028] text-[#b4fe6e]">فقط غیرفعال</option>
        </select>
      </div>

      <div className="w-full overflow-x-auto rounded-2xl border border-[#3f4454]/50">
        <table className="w-full text-right border-collapse min-w-[750px]">
          <thead>
            <tr className="border-b border-[#3f4454] bg-[#23262f]/60 text-xs text-[#8da963]">
              <th className="py-4 px-4 font-bold">نام مربی</th>
              <th className="py-4 px-4 font-bold">شماره همراه</th>
              <th className="py-4 px-4 font-bold">رشته تخصصی</th>
              <th className="py-4 px-4 font-bold">نوع قرارداد</th>
              <th className="py-4 px-4 font-bold">تاریخ همکاری</th>
              <th className="py-4 px-4 font-bold">وضعیت</th>
              <th className="py-4 px-4 font-bold text-center">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#3f4454]/50 text-sm">
            {currentTrainers.length > 0 ? (
              currentTrainers.map((trainer) => (
                <tr key={trainer.id} className="hover:bg-[#23262f]/40 transition-colors">
                  <td className="py-4 px-4 font-bold text-[#8dfee0]">{trainer.fullName}</td>
                  <td className="py-4 px-4 font-mono text-[#d4ff9c]" dir="ltr">{trainer.mobile}</td>
                  <td className="py-4 px-4 text-[#d4ff9c] font-semibold">{trainer.specialty}</td>
                  <td className="py-4 px-4">{trainer.contractType}</td>
                  <td className="py-4 px-4 font-mono text-xs text-[#8da963]">{trainer.joinDate}</td>
                  <td className="py-4 px-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 ${
                      trainer.status === "active" 
                        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
                        : "bg-gray-500/10 text-gray-400 border border-gray-500/20"
                    }`}>
                      {trainer.status === "active" ? "فعال" : "غیرفعال"}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button 
                        type="button"
                        onClick={() => setSelectedTrainerForModal(trainer)}
                        className="p-2 rounded-xl bg-[#23262f] border border-[#3f4454] text-[#8dfee0] hover:border-[#8dfee0] transition-all cursor-pointer"
                        title="مشاهده جزئیات کامل"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      <button 
                        type="button"
                        onClick={() => handleToggleStatus(trainer.id)}
                        className={`p-2 rounded-xl transition-all cursor-pointer ${
                          trainer.status === "active" ? "bg-amber-500/10 text-amber-400 hover:bg-amber-500/20" : "bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                        }`}
                        title={trainer.status === "active" ? "غیرفعال‌سازی" : "فعال‌سازی"}
                      >
                        {trainer.status === "active" ? <ShieldAlert className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
                      </button>

                      <button 
                        type="button"
                        onClick={() => router.push(`/dashboard/manager/trainers/${trainer.id}/edit`)}
                        className="p-2 rounded-xl bg-[#23262f] border border-[#3f4454] text-[#b4fe6e] hover:border-[#b4fe6e] transition-all cursor-pointer"
                        title="ویرایش مربی"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button 
                        type="button"
                        onClick={() => {
                          setTrainerToDelete(trainer);
                          setIsDeleteModalOpen(true);
                        }}
                        className="p-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all cursor-pointer"
                        title="حذف مربی"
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
          <span className="text-xs text-[#8dfee0]/70 mr-2">(مجموع: {filteredTrainers.length})</span>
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