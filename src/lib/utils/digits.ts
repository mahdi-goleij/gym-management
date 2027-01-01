const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/**
 * تبدیل تمام ارقام فارسی و عربی به انگلیسی استاندارد
 */
export function toEnglishDigits(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return "";
  return String(input)
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
}

/**
 * تبدیل ارقام انگلیسی به فارسی
 */
export function toPersianDigits(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return "";
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

/**
 * پاک‌سازی و نرمال‌سازی رشته برای جستجو (حساس نبودن به حروف بزرگ/کوچک و ارقام فارسی/انگلیسی)
 */
export function normalizeForSearch(text?: string | null): string {
  if (!text) return "";
  return toEnglishDigits(text).toLowerCase().trim();
}

/**
 * فقط نگه‌داشتن ارقام انگلیسی (مناسب شماره موبایل، کدملی و مبلغ)
 */
export function stripNonDigits(input: string): string {
  return toEnglishDigits(input).replace(/[^0-9]/g, "");
}

/**
 * نرمال‌سازی شماره موبایل ایران به فرمت 09XXXXXXXXX
 */
export function normalizeIranMobile(input: string): string {
  const digits = stripNonDigits(input);
  if (digits.startsWith("989") && digits.length === 12) {
    return "0" + digits.slice(2);
  }
  if (digits.startsWith("9") && digits.length === 10) {
    return "0" + digits;
  }
  return digits;
}

/**
 * بررسی الگوریتمی صحت کد ملی ایران
 */
export function isValidIranNationalId(input: string): boolean {
  const code = stripNonDigits(input);
  if (!/^\d{10}$/.test(code)) return false;
  if (/^(\d)\1{9}$/.test(code)) return false;
  const check = Number(code[9]);
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(code[i]) * (10 - i);
  }
  const remainder = sum % 11;
  return (remainder < 2 && check === remainder) || (remainder >= 2 && check === 11 - remainder);
}
