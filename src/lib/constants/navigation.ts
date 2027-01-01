import type { UserRole } from "@/types";
import { APP_ROUTES } from "./routes";

export type NavIconName =
  | "LayoutDashboard"
  | "Users"
  | "UserCheck"
  | "Layers"
  | "Package"
  | "CreditCard"
  | "Settings"
  | "ClipboardList"
  | "CalendarDays"
  | "Wallet"
  | "UserCircle"
  | "Dumbbell"
  | "TrendingUp"
  | "ShieldCheck";

export interface NavItem {
  href: string;
  label: string;
  icon: NavIconName;
  exact?: boolean;
}

export const SIDEBAR_NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  manager: [
    { href: APP_ROUTES.manager.home, label: "داشبورد اصلی", icon: "LayoutDashboard", exact: true },
    { href: APP_ROUTES.manager.members, label: "مدیریت ورزشکاران", icon: "Users" },
    { href: APP_ROUTES.manager.trainers, label: "مدیریت مربیان", icon: "UserCheck" },
    { href: APP_ROUTES.manager.sportsTypes, label: "رشته‌ها و نوع ارائه", icon: "Layers" },
    { href: APP_ROUTES.manager.packages, label: "پکیج‌های تمرینی", icon: "Package" },
    { href: APP_ROUTES.manager.finance, label: "امور مالی و شهریه‌ها", icon: "CreditCard" },
    { href: APP_ROUTES.manager.settings, label: "تنظیمات باشگاه", icon: "Settings" },
  ],
  trainer: [
    { href: APP_ROUTES.trainer.home, label: "داشبورد مربی", icon: "LayoutDashboard", exact: true },
    { href: APP_ROUTES.trainer.athletes, label: "شاگردان من", icon: "Users" },
    { href: APP_ROUTES.trainer.plans, label: "برنامه‌های تمرینی", icon: "ClipboardList" },
    { href: APP_ROUTES.trainer.schedule, label: "برنامه جلسات", icon: "CalendarDays" },
    { href: APP_ROUTES.trainer.earnings, label: "درآمد و تسویه‌ها", icon: "Wallet" },
    { href: APP_ROUTES.trainer.profile, label: "پروفایل من", icon: "UserCircle" },
  ],
  athlete: [
    { href: APP_ROUTES.athlete.home, label: "داشبورد ورزشکار", icon: "LayoutDashboard", exact: true },
    { href: APP_ROUTES.athlete.subscription, label: "اشتراک من", icon: "ShieldCheck" },
    { href: APP_ROUTES.athlete.workouts, label: "برنامه تمرینی", icon: "Dumbbell" },
    { href: APP_ROUTES.athlete.schedule, label: "جلسات من", icon: "CalendarDays" },
    { href: APP_ROUTES.athlete.payments, label: "پرداخت‌ها و فاکتورها", icon: "CreditCard" },
    { href: APP_ROUTES.athlete.progress, label: "پیشرفت بدنی", icon: "TrendingUp" },
    { href: APP_ROUTES.athlete.profile, label: "پروفایل من", icon: "UserCircle" },
  ],
};
