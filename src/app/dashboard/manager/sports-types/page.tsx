"use client";

import React, { useState, useEffect } from "react";
import { Dumbbell, Tag, Plus, Trash2, GripVertical } from "lucide-react";

interface ItemObj {
  name: string;
  active: boolean;
}

export default function SportsAndTypesPage() {
  const [activeTab, setActiveTab] = useState<"sports" | "types">("sports");

  // لیست رشته‌های ورزشی با وضعیت فعال/غیرفعال
  const [sportsList, setSportsList] = useState<ItemObj[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mana_sports_list_obj");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error(e);
        }
      }
      // انتقال از ساختار قدیمی رشته‌های متنی (در صورت وجود)
      const oldSaved = localStorage.getItem("mana_sports_list");
      if (oldSaved) {
        try {
          const parsed = JSON.parse(oldSaved);
          if (Array.isArray(parsed)) {
            return parsed.map((s: string) => ({ name: s, active: true }));
          }
        } catch (e) {}
      }
    }
    return [
      { name: "بدنسازی", active: true },
      { name: "فیتنس", active: true },
      { name: "کراس‌فیت", active: true },
      { name: "یوگا", active: true },
      { name: "پیلاتس", active: true },
    ];
  });

  // لیست انواع ارائه با وضعیت فعال/غیرفعال
  const [typesList, setTypesList] = useState<ItemObj[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mana_package_types_list_obj");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error(e);
        }
      }
      const oldSaved = localStorage.getItem("mana_package_types_list");
      if (oldSaved) {
        try {
          const parsed = JSON.parse(oldSaved);
          if (Array.isArray(parsed)) {
            return parsed.map((t: string) => ({ name: t, active: true }));
          }
        } catch (e) {}
      }
    }
    return [
      { name: "VIP", active: true },
      { name: "CIP", active: true },
      { name: "استاندارد", active: true },
      { name: "پلاتینوم", active: true },
    ];
  });

  const [inputValue, setInputValue] = useState("");
  const [error, setError] = useState("");
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  // ذخیره‌سازی در localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("mana_sports_list_obj", JSON.stringify(sportsList));
    }
  }, [sportsList]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(
        "mana_package_types_list_obj",
        JSON.stringify(typesList),
      );
    }
  }, [typesList]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) {
      setError("لطفاً عنوان را وارد کنید.");
      return;
    }

    if (activeTab === "sports") {
      if (sportsList.some((s) => s.name === trimmed)) {
        setError("این رشته ورزشی از قبل وجود دارد.");
        return;
      }
      setSportsList([...sportsList, { name: trimmed, active: true }]);
    } else {
      if (typesList.some((t) => t.name === trimmed)) {
        setError("این نوع ارائه از قبل وجود دارد.");
        return;
      }
      setTypesList([...typesList, { name: trimmed, active: true }]);
    }

    setInputValue("");
    setError("");
  };

  const handleDelete = (name: string) => {
    if (activeTab === "sports") {
      if (sportsList.length <= 1) {
        alert("حداقل باید یک رشته ورزشی وجود داشته باشد.");
        return;
      }
      setSportsList(sportsList.filter((s) => s.name !== name));
    } else {
      if (typesList.length <= 1) {
        alert("حداقل باید یک نوع ارائه وجود داشته باشد.");
        return;
      }
      setTypesList(typesList.filter((t) => t.name !== name));
    }
  };

  // تغییر وضعیت فعال / غیرفعال
  const handleToggleActive = (index: number) => {
    if (activeTab === "sports") {
      const updated = [...sportsList];
      updated[index].active = !updated[index].active;
      setSportsList(updated);
    } else {
      const updated = [...typesList];
      updated[index].active = !updated[index].active;
      setTypesList(updated);
    }
  };

  // Drag & Drop
  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const list = activeTab === "sports" ? [...sportsList] : [...typesList];
    const draggedItem = list[draggedIndex];

    list.splice(draggedIndex, 1);
    list.splice(index, 0, draggedItem);

    setDraggedIndex(index);

    if (activeTab === "sports") {
      setSportsList(list);
    } else {
      setTypesList(list);
    }
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const currentList = activeTab === "sports" ? sportsList : typesList;

  return (
    <div className="space-y-6 max-w-4xl mx-auto" dir="rtl">
      <div className="bg-[#1d2028] p-6 rounded-3xl border border-[#3f4454] shadow-xl">
        <h3 className="text-xl font-black text-[#b4fe6e]">
          مدیریت رشته‌های ورزشی و نوع ارائه
        </h3>
        <p className="text-xs text-[#8da963] mt-1">
          می‌توانید وضعیت فعال/غیرفعال بودن هر گزینه را تغییر دهید و ترتیب آن‌ها
          را با کشیدن و رها کردن (Drag & Drop) مرتب کنید.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 bg-[#1d2028] p-2 rounded-2xl border border-[#3f4454]">
        <button
          onClick={() => {
            setActiveTab("sports");
            setInputValue("");
            setError("");
          }}
          className={`flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${
            activeTab === "sports"
              ? "bg-[#b4fe6e] text-[#23262f] shadow-lg"
              : "text-[#8da963] hover:text-white"
          }`}
        >
          <Dumbbell className="w-4 h-4" />
          رشته‌های ورزشی ({sportsList.length.toLocaleString("fa-IR")})
        </button>
        <button
          onClick={() => {
            setActiveTab("types");
            setInputValue("");
            setError("");
          }}
          className={`flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${
            activeTab === "types"
              ? "bg-[#b4fe6e] text-[#23262f] shadow-lg"
              : "text-[#8da963] hover:text-white"
          }`}
        >
          <Tag className="w-4 h-4" />
          نوع ارائه ({typesList.length.toLocaleString("fa-IR")})
        </button>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-[#1d2028] p-6 rounded-3xl border border-[#3f4454] shadow-xl space-y-4"
        noValidate
      >
        <h4 className="text-sm font-bold text-white flex items-center gap-2">
          {activeTab === "sports" ? (
            <Dumbbell className="w-4 h-4 text-[#b4fe6e]" />
          ) : (
            <Tag className="w-4 h-4 text-[#b4fe6e]" />
          )}
          {activeTab === "sports"
            ? "افزودن رشته ورزشی جدید"
            : "افزودن نوع ارائه جدید"}
        </h4>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 space-y-1">
            <input
              type="text"
              placeholder={
                activeTab === "sports"
                  ? "مثل: بوکس، ایروبیک..."
                  : "مثل: نیم‌بها، طلایی..."
              }
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                if (error) setError("");
              }}
              className={`w-full bg-[#23262f] border rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] placeholder:text-[#8da963]/50 focus:outline-none transition-all ${
                error
                  ? "border-red-500"
                  : "border-[#3f4454] focus:border-[#b4fe6e]"
              }`}
            />
            {error && (
              <span className="text-[11px] text-red-400 block font-bold">
                {error}
              </span>
            )}
          </div>

          <button
            type="submit"
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-black text-sm bg-[#b4fe6e] text-[#23262f] cursor-pointer hover:opacity-95 shrink-0"
          >
            <Plus className="w-4 h-4" />
            افزودن به لیست
          </button>
        </div>
      </form>

      <div className="bg-[#1d2028] p-6 rounded-3xl border border-[#3f4454] shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-white">
            {activeTab === "sports"
              ? "لیست رشته‌های ورزشی"
              : "لیست انواع ارائه"}
          </h4>
          <span className="text-[11px] text-[#8da963] bg-[#23262f] px-3 py-1 rounded-xl border border-[#3f4454]">
            موارد غیرفعال در فرم‌های ثبت پکیج نمایش داده نخواهند شد
          </span>
        </div>

        <div className="space-y-2.5">
          {currentList.map((item, index) => (
            <div
              key={item.name}
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragEnd={handleDragEnd}
              className={`flex items-center justify-between p-4 rounded-2xl bg-[#23262f] border transition-all cursor-grab active:cursor-grabbing ${
                draggedIndex === index
                  ? "border-[#b4fe6e] opacity-50 scale-[0.99]"
                  : "border-[#3f4454] hover:border-[#b4fe6e]/40"
              }`}
            >
              <div className="flex items-center gap-3">
                <GripVertical className="w-5 h-5 text-[#8da963] shrink-0" />
                <span className="text-xs font-mono text-[#8da963] w-6">
                  #{index + 1}
                </span>
                <span
                  className={`text-sm font-bold ${item.active ? "text-[#b4fe6e]" : "text-gray-500 line-through"}`}
                >
                  {item.name}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {/* دکمه وضعیت فعال / غیرفعال */}
                <button
                  type="button"
                  onClick={() => handleToggleActive(index)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    item.active
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20"
                      : "bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20"
                  }`}
                >
                  {item.active ? "فعال" : "غیرفعال"}
                </button>

                {/* دکمه حذف */}
                <button
                  type="button"
                  onClick={() => handleDelete(item.name)}
                  className="p-2 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all cursor-pointer"
                  title="حذف"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
