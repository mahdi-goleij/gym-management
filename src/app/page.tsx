import Link from "next/link";
import {
  Dumbbell,
  Shield,
  Users,
  TrendingUp,
  CreditCard,
  ArrowLeft,
  CheckCircle2,
  CalendarDays,
} from "lucide-react";
import { APP_ROUTES } from "@/lib/constants";

export default function HomePage() {
  const panels = [
    {
      title: "پنل مدیر باشگاه",
      icon: Shield,
      desc: "کنترل کامل ورزشکاران، مربیان، پکیج‌ها، امور مالی، فاکتورها و تنظیمات باشگاه در یک داشبورد زنده.",
      features: ["مدیریت مالی و تسویه مربیان", "تمدید خودکار و هشدار انقضا", "گزارش و خروجی CSV"],
    },
    {
      title: "پنل مربی تخصصی",
      icon: Users,
      desc: "مدیریت شاگردان، طراحی برنامه تمرینی و تغذیه، تقویم جلسات هفتگی و گزارش پورسانت شخصی.",
      features: ["طراحی برنامه تمرینی پویا", "پایش وضعیت شاگردان", "مدیریت جلسات و درآمد"],
    },
    {
      title: "پنل ورزشکار",
      icon: Dumbbell,
      desc: "مشاهده اعتبار اشتراک، دریافت برنامه تمرینی و غذایی، ثبت وزن و سایز بدن و پیگیری فاکتورها.",
      features: ["نمودار پیشرفت بدنی", "چک‌لیست تمرینات روزانه", "تمدید و چاپ رسید پرداخت"],
    },
  ];

  return (
    <div className="min-h-screen bg-background text-text-body flex flex-col" dir="rtl">
      <header className="sticky top-0 z-30 bg-surface/85 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary text-text-inverse flex items-center justify-center shadow-lg shadow-primary/20">
              <Dumbbell className="w-6 h-6" />
            </div>
            <div>
              <span className="block text-lg font-black text-primary leading-tight">باشگاه مانا</span>
              <span className="block text-[11px] text-text-subtle">سامانه هوشمند مدیریت باشگاه</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href={APP_ROUTES.login}
              className="px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-primary border border-primary/40 hover:bg-primary/10 transition-all"
            >
              ورود
            </Link>
            <Link
              href={APP_ROUTES.register}
              className="px-4 sm:px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black bg-primary text-text-inverse hover:bg-primary-hover shadow-lg shadow-primary/20 transition-all"
            >
              ثبت‌نام ورزشکار
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/30 text-primary text-xs font-extrabold">
              <TrendingUp className="w-4 h-4" />
              نسل جدید مدیریت حرفه‌ای باشگاه‌های ورزشی
            </span>
            <h1 className="text-3xl sm:text-5xl font-black leading-[1.3] text-text-body">
              همه چیز برای مدیریت{" "}
              <span className="text-primary">هوشمند باشگاه مانا</span> در یک پلتفرم یکپارچه
            </h1>
            <p className="text-sm sm:text-base text-text-subtle leading-relaxed max-w-2xl">
              سه پنل کاملاً اختصاصی برای مدیر، مربی و ورزشکار همراه با بخش مالی پیشرفته، طراحی برنامه
              تمرینی، مدیریت جلسات و پایش پیشرفت بدنی.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href={APP_ROUTES.login}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-primary text-text-inverse font-black text-sm shadow-lg shadow-primary/25 hover:bg-primary-hover transition-all"
              >
                ورود به پنل کاربری
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <Link
                href={APP_ROUTES.register}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-surface border border-border text-text-muted font-bold text-sm hover:border-primary/50 transition-all"
              >
                ساخت حساب جدید
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="card-gradient rounded-3xl p-6 sm:p-8 space-y-5 neon-glow">
              <div className="flex items-center justify-between border-b border-border/70 pb-4">
                <span className="text-xs font-bold text-text-subtle">وضعیت زنده سامانه</span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success/10 text-success text-xs font-bold border border-success/25">
                  <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                  آماده تست با اکانت دمو
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3.5">
                <div className="p-4 rounded-2xl bg-surface-muted border border-border/70 space-y-1">
                  <CreditCard className="w-5 h-5 text-primary" />
                  <span className="block text-xs text-text-subtle pt-1">امور مالی</span>
                  <span className="block text-sm font-black text-text-body">فاکتور، پورسانت، CSV</span>
                </div>
                <div className="p-4 rounded-2xl bg-surface-muted border border-border/70 space-y-1">
                  <CalendarDays className="w-5 h-5 text-accent-cyan" />
                  <span className="block text-xs text-text-subtle pt-1">برنامه‌ریزی</span>
                  <span className="block text-sm font-black text-text-body">جلسات و تمرینات</span>
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-primary/10 border border-primary/25 space-y-1.5">
                <span className="text-xs font-black text-primary block">دسترسی سریع به ۳ پنل</span>
                <p className="text-xs text-text-muted leading-relaxed">
                  در صفحه ورود می‌توانید با دکمه‌های «ورود سریع دمو» مستقیماً وارد پنل مدیر، مربی یا ورزشکار شوید.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {panels.map((panel) => {
              const Icon = panel.icon;
              return (
                <div key={panel.title} className="card-gradient rounded-3xl p-6 sm:p-7 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-primary/15 border border-primary/30 text-primary flex items-center justify-center">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h2 className="text-lg font-black text-primary">{panel.title}</h2>
                  <p className="text-xs sm:text-sm text-text-subtle leading-relaxed">{panel.desc}</p>
                  <ul className="space-y-2 pt-2 border-t border-border/60">
                    {panel.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2 text-xs font-semibold text-text-muted">
                        <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-6 bg-surface/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-text-subtle">
          <span>© ۱۴۰۵ سامانه مدیریت باشگاه مانا</span>
          <span>طراحی‌شده با Next.js 16، React 19، TypeScript و Tailwind CSS</span>
        </div>
      </footer>
    </div>
  );
}
