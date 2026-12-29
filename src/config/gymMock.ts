export interface GymConfig {
  id: string;
  name: string;
  features: {
    buffet: boolean;       // مدیریت بوفه
    lockers: boolean;      // مدیریت کمدها
    smsReminders: boolean; // ارسال پیامک خودکار
    privateCoach: boolean; // مربی خصوصی
  };
}

// دیتای تستی برای باشگاه‌های مختلف
export const mockGyms: Record<string, GymConfig> = {
  'gym-1': {
    id: 'gym-1',
    name: 'باشگاه بدنسازی اکسیژن (شعبه مرکزی)',
    features: {
      buffet: true,
      lockers: true,
      smsReminders: true,
      privateCoach: true,
    },
  },
  'gym-2': {
    id: 'gym-2',
    name: 'باشگاه تناسب اندام بانوان آتنا',
    features: {
      buffet: false, // این باشگاه بوفه ندارد!
      lockers: true,
      smsReminders: true,
      privateCoach: false,
    },
  },
};