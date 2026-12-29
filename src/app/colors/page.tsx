import React from "react";
import { Sparkles, ArrowLeft, CheckCircle2 } from "lucide-react";

export default function ColorsPreviewPage() {
  const colorPalettes = [
    {
      id: 1,
      title: "ترکیب ۱: بنفش الکتریکی + هلویی گرم",
      bg: "#2356ff",
      text: "#ddf6fd",
      description: "حس مدرن، هوشمند و لوکس برای ابزارهای پیشرفته SaaS",
    },
    {
      id: 2,
      title: "ترکیب ۲: سرمه‌ای عمیق + سبز نئونی (اصلاح‌شده)",
      bg: "#0b132b",
      text: "#39ff88",
      description: "پس‌زمینه سرمه‌ای تیره با متن و هایلایت درخشان سبز نئونی",
    },
    {
      id: 3,
      title: "ترکیب ۳: کربنی تیره + لیمویی نئونی",
      bg: "#23262f",
      text: "#b4fe6e",
      description:
        "استایل کاملاً اسپرت و حرفه‌ای (مشابه اپلیکیشن‌های فیتنس جهانی)",
    },
    {
      id: 4,
      title: "ترکیب ۴: زیتونی عمیق + سبز فسفری",
      bg: "#18231d",
      text: "#b7ff72",
      description: "حس ارگانیک، تندرستی و انرژی مداوم باشگاهی",
    },
    {
      id: 5,
      title: "ترکیب ۵: نارنجی نئونی + کرم شنی",
      bg: "#ff6115",
      text: "#fffcf4",
      description:
        "فوق‌العاده پرانرژی، گرم و جلب‌توجه‌کننده برای دکمه‌های اصلی",
    },
    {
      id: 6,
      title: "ترکیب 6: نارنجی نئونی + کرم شنی",
      bg: "#02313b",
      text: "#8dfee0",
      description:
        "فوق‌العاده پرانرژی، گرم و جلب‌توجه‌کننده برای دکمه‌های اصلی",
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-12" dir="rtl">
      {/* هدر صفحه */}
      <div className="space-y-4 border-b border-border pb-8">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-semibold">
          <Sparkles className="w-4 h-4" />
          <span>مقایسه بصری ترکیب‌های رنگی برتر</span>
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight">
          انتخاب هویت بصری باشکوه برای نرم‌افزار
        </h1>
        <p className="text-muted text-base max-w-3xl leading-relaxed">
          در این صفحه، تمام ۵ ترکیب رنگی درخواستی شما با سایز فونت بزرگ‌تر و
          خواناتر پیاده شده‌اند تا بتوانید زیباترین پالت رنگی را انتخاب کنید.
        </p>
      </div>

      {/* نمایش تک‌تک پالت‌های رنگی با فونت‌های بزرگ‌تر */}
      <div className="space-y-10">
        {colorPalettes.map((palette) => (
          <div
            key={palette.id}
            className="p-8 rounded-3xl border border-border shadow-xl transition-all space-y-6"
            style={{ backgroundColor: palette.bg, color: palette.text }}
          >
            {/* هدر هر پالت */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/15 pb-5">
              <div>
                <h3 className="text-2xl font-black tracking-tight">
                  {palette.title}
                </h3>
                <p className="text-sm md:text-base opacity-90 mt-1.5 leading-relaxed">
                  {palette.description}
                </p>
              </div>
              <span className="text-sm font-mono font-bold px-4 py-2 rounded-xl bg-black/30 self-start md:self-auto border border-white/10">
                {palette.bg} / {palette.text}
              </span>
            </div>

            {/* نمونه کارت و المان‌ها با سایز بزرگ‌تر */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              {/* باکس دکمه‌ها */}
              <div className="p-6 rounded-2xl bg-black/25 border border-white/10 space-y-4">
                <span className="text-xs md:text-sm font-bold uppercase tracking-wider opacity-80 block">
                  نمونه دکمه و تعامل
                </span>
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    style={{ backgroundColor: palette.text, color: palette.bg }}
                    className="px-6 py-3.5 rounded-2xl font-black text-base shadow-lg hover:opacity-90 transition-all cursor-pointer border-0"
                  >
                    ثبت‌نام ورزشکار جدید
                  </button>
                  <span className="text-sm font-bold flex items-center gap-1.5 cursor-pointer hover:underline">
                    مشاهده لیست <ArrowLeft className="w-4 h-4" />
                  </span>
                </div>
              </div>

              {/* باکس اطلاعات و متن‌ها */}
              <div className="p-6 rounded-2xl bg-black/25 border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold opacity-80">
                    وضعیت اشتراک:
                  </span>
                  <span className="text-sm font-extrabold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> فعال (۲۸ روز
                    باقی‌مانده)
                  </span>
                </div>
                <p className="text-lg font-black mt-1">
                  باشگاه بدنسازی اکسیژن (شعبه مرکزی)
                </p>
                <p className="text-xs md:text-sm opacity-75">
                  کد عضویت اختصاصی: #gym-8842
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
