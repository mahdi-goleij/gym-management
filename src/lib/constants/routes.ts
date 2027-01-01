import type { UserRole } from "@/types";

export const APP_ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  unauthorized: "/unauthorized",

  manager: {
    home: "/dashboard/manager",
    members: "/dashboard/manager/members",
    memberCreate: "/dashboard/manager/members/create",
    memberEdit: (id: string) => `/dashboard/manager/members/${encodeURIComponent(id)}/edit`,
    trainers: "/dashboard/manager/trainers",
    trainerCreate: "/dashboard/manager/trainers/create",
    trainerEdit: (id: string) => `/dashboard/manager/trainers/${encodeURIComponent(id)}/edit`,
    sportsTypes: "/dashboard/manager/sports-types",
    packages: "/dashboard/manager/packages",
    packageCreate: "/dashboard/manager/packages/create",
    packageEdit: (id: string) => `/dashboard/manager/packages/${encodeURIComponent(id)}/edit`,
    finance: "/dashboard/manager/finance",
    settings: "/dashboard/manager/settings",
  },

  trainer: {
    home: "/dashboard/trainer",
    athletes: "/dashboard/trainer/athletes",
    plans: "/dashboard/trainer/plans",
    schedule: "/dashboard/trainer/schedule",
    earnings: "/dashboard/trainer/earnings",
    profile: "/dashboard/trainer/profile",
  },

  athlete: {
    home: "/dashboard/athlete",
    subscription: "/dashboard/athlete/subscription",
    workouts: "/dashboard/athlete/workouts",
    schedule: "/dashboard/athlete/schedule",
    payments: "/dashboard/athlete/payments",
    progress: "/dashboard/athlete/progress",
    profile: "/dashboard/athlete/profile",
  },
} as const;

export const AUTH_ROUTES = [APP_ROUTES.login, APP_ROUTES.register] as const;

export const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  manager: APP_ROUTES.manager.home,
  trainer: APP_ROUTES.trainer.home,
  athlete: APP_ROUTES.athlete.home,
};

export const ROLE_LABELS: Record<UserRole, string> = {
  manager: "مدیر باشگاه",
  trainer: "مربی تخصصی",
  athlete: "ورزشکار / عضو",
};

export const ROUTE_TITLES: { prefix: string; title: string }[] = [
  // Manager
  { prefix: "/dashboard/manager/members/create", title: "افزودن ورزشکار جدید" },
  { prefix: "/dashboard/manager/members/", title: "ویرایش اطلاعات ورزشکار" },
  { prefix: "/dashboard/manager/members", title: "مدیریت ورزشکاران" },
  { prefix: "/dashboard/manager/trainers/create", title: "افزودن مربی جدید" },
  { prefix: "/dashboard/manager/trainers/", title: "ویرایش اطلاعات مربی" },
  { prefix: "/dashboard/manager/trainers", title: "مدیریت مربیان" },
  { prefix: "/dashboard/manager/sports-types", title: "رشته‌ها و نوع ارائه" },
  { prefix: "/dashboard/manager/packages/create", title: "افزودن پکیج تمرینی جدید" },
  { prefix: "/dashboard/manager/packages/", title: "ویرایش پکیج تمرینی" },
  { prefix: "/dashboard/manager/packages", title: "مدیریت پکیج‌های تمرینی" },
  { prefix: "/dashboard/manager/finance", title: "امور مالی و شهریه‌ها" },
  { prefix: "/dashboard/manager/settings", title: "تنظیمات باشگاه" },
  { prefix: "/dashboard/manager", title: "داشبورد مدیریت باشگاه" },

  // Trainer
  { prefix: "/dashboard/trainer/athletes", title: "شاگردان من" },
  { prefix: "/dashboard/trainer/plans", title: "برنامه‌های تمرینی و تغذیه" },
  { prefix: "/dashboard/trainer/schedule", title: "برنامه جلسات و کلاس‌ها" },
  { prefix: "/dashboard/trainer/earnings", title: "درآمد و پورسانت" },
  { prefix: "/dashboard/trainer/profile", title: "پروفایل مربی" },
  { prefix: "/dashboard/trainer", title: "داشبورد مربی" },

  // Athlete
  { prefix: "/dashboard/athlete/subscription", title: "اشتراک من و تمدید" },
  { prefix: "/dashboard/athlete/workouts", title: "برنامه تمرینی و تغذیه" },
  { prefix: "/dashboard/athlete/schedule", title: "برنامه جلسات من" },
  { prefix: "/dashboard/athlete/payments", title: "فاکتورها و پرداخت‌ها" },
  { prefix: "/dashboard/athlete/progress", title: "روند پیشرفت و اندازه‌گیری" },
  { prefix: "/dashboard/athlete/profile", title: "پروفایل کاربری" },
  { prefix: "/dashboard/athlete", title: "داشبورد ورزشکار" },
];

export function getPageTitleByPath(pathname: string): string {
  const match = ROUTE_TITLES.find((item) => pathname.startsWith(item.prefix));
  return match ? match.title : "سامانه مدیریت باشگاه مانا";
}
