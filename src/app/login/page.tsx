"use client";

import React, { useState, useEffect, useRef } from "react";
import { Dumbbell, Shield, User, Phone, ArrowRight, RefreshCw, ShieldCheck, AlertCircle } from "lucide-react";

export default function LoginPage() {
  const [userRole, setUserRole] = useState<"manager" | "athlete">("manager");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phoneNumber, setPhoneNumber] = useState("");
  
  const [otpValues, setOtpValues] = useState<string[]>(["", "", "", "", ""]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [phoneError, setPhoneError] = useState("");
  const [otpError, setOtpError] = useState("");

  const [timer, setTimer] = useState(120);
  const [isTimerActive, setIsTimerActive] = useState(false);

  // خواندن امن مقادیر از LocalStorage بعد از لود کامل در کلاینت
  useEffect(() => {
    const savedRole = localStorage.getItem("gym_user_role");
    if (savedRole === "manager" || savedRole === "athlete") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUserRole(savedRole);
    }

    const savedStep = localStorage.getItem("gym_login_step");
    const savedPhone = localStorage.getItem("gym_login_phone");

    if (savedStep === "otp" && savedPhone) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStep("otp");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPhoneNumber(savedPhone);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsTimerActive(true);
    }
  }, []);

  // تغییر نقش کاربر
  const handleRoleChange = (role: "manager" | "athlete") => {
    setUserRole(role);
    if (typeof window !== "undefined") {
      localStorage.setItem("gym_user_role", role);
      localStorage.removeItem("gym_login_step");
      localStorage.removeItem("gym_login_phone");
    }
    setStep("phone");
    setPhoneNumber("");
    setOtpValues(["", "", "", "", ""]);
    setPhoneError("");
    setOtpError("");
    setIsTimerActive(false);
  };

  // تایمر معکوس
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTimerActive && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => {
          if (prev <= 1) {
            setIsTimerActive(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerActive]);

  // ثبت و بررسی شماره موبایل و رفتن به مرحله OTP همراه با ذخیره در LocalStorage
  const handleSendPhone = (e: React.FormEvent) => {
    e.preventDefault();
    let cleanedPhone = phoneNumber.trim();
    setPhoneError("");

    if (cleanedPhone.startsWith("0")) {
      if (!/^09\d{9}$/.test(cleanedPhone)) {
        setPhoneError("شماره همراه باید ۱۱ رقم باشد و با 09 شروع شود (مثال: 09123456789)");
        return;
      }
    } else {
      if (!/^9\d{9}$/.test(cleanedPhone)) {
        setPhoneError("شماره همراه باید ۱۰ رقم باشد و با 9 شروع شود (مثال: 9123456789)");
        return;
      }
      cleanedPhone = "0" + cleanedPhone;
      setPhoneNumber(cleanedPhone);
    }

    // ذخیره وضعیت در LocalStorage
    setStep("otp");
    if (typeof window !== "undefined") {
      localStorage.setItem("gym_login_step", "otp");
      localStorage.setItem("gym_login_phone", cleanedPhone);
    }

    setTimer(120);
    setIsTimerActive(true);
  };

  // بازگشت به مرحله ویرایش شماره
  const handleEditPhone = () => {
    setStep("phone");
    if (typeof window !== "undefined") {
      localStorage.setItem("gym_login_step", "phone");
      localStorage.removeItem("gym_login_phone");
    }
    setOtpError("");
    setOtpValues(["", "", "", "", ""]);
    setIsTimerActive(false);
  };

  const handleOtpChange = (value: string, index: number) => {
    if (isNaN(Number(value))) return;

    const newOtp = [...otpValues];
    newOtp[index] = value.substring(value.length - 1);
    setOtpValues(newOtp);
    if (otpError) setOtpError("");

    if (value && index < 4) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace") {
      if (!otpValues[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    }
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError("");

    const fullOtp = otpValues.join("");
    if (fullOtp.length < 5) {
      setOtpError("لطفاً کد ۵ رقمی را به طور کامل وارد کنید.");
      return;
    }

    if (userRole === "manager") {
      console.log("ورود موفق مدیر با کد:", fullOtp);
    } else {
      console.log("ورود موفق ورزشکار با کد:", fullOtp);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 lg:p-0 bg-[#23262f] text-[#b4fe6e] relative overflow-hidden" dir="rtl">
      
      <div className="w-full max-w-6xl min-h-[650px] grid grid-cols-1 lg:grid-cols-2 rounded-3xl overflow-hidden card-gradient shadow-2xl border border-[#3f4454] relative z-10">
        
        {/* ستون اول (در سمت راست): فرم ورود */}
        <div className="p-8 sm:p-12 flex flex-col justify-center order-2 lg:order-1">
          
          {/* سوییچ نقش با استایل یکدست و حرفه‌ای */}
          <div className="grid grid-cols-2 p-1.5 rounded-2xl bg-[#1d2028] border border-[#3f4454] mb-8">
            <button
              type="button"
              onClick={() => handleRoleChange("manager")}
              style={{
                backgroundColor: userRole === "manager" ? "#b4fe6e" : "transparent",
                color: userRole === "manager" ? "#23262f" : "#d4ff9c",
              }}
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer border-0"
            >
              <Shield className="w-4 h-4" />
              مدیر باشگاه
            </button>

            <button
              type="button"
              onClick={() => handleRoleChange("athlete")}
              style={{
                backgroundColor: userRole === "athlete" ? "#b4fe6e" : "transparent",
                color: userRole === "athlete" ? "#23262f" : "#d4ff9c",
              }}
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer border-0"
            >
              <User className="w-4 h-4" />
              ورزشکار / عضو
            </button>
          </div>

          {/* هدر */}
          <div className="text-center space-y-3 mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#b4fe6e]/15 text-[#b4fe6e] border border-[#b4fe6e]/30 mb-1 shadow-md">
              {userRole === "manager" ? <Shield className="w-8 h-8" /> : <Dumbbell className="w-8 h-8" />}
            </div>
            <h1 className="text-2xl font-black tracking-tight text-[#b4fe6e]">
              {userRole === "manager" ? "ورود مدیران و مربیان" : "پورتال اختصاصی ورزشکاران"}
            </h1>
            <p className="text-sm text-[#d4ff9c]">
              {userRole === "manager" 
                ? "مدیریت مالی، اعضا و برنامه‌های باشگاه" 
                : "مشاهده وضعیت اشتراک و برنامه‌های تمرینی"}
            </p>
          </div>

          {/* فرم موبایل */}
          {step === "phone" ? (
            <form onSubmit={handleSendPhone} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-bold text-[#b4fe6e] block">
                  شماره همراه
                </label>
                
                <div className="relative flex items-center bg-[#1d2028] border border-[#3f4454] rounded-2xl focus-within:border-[#b4fe6e] focus-within:ring-2 focus-within:ring-[#b4fe6e]/20 transition-all shadow-inner">
                  <input
                    type="tel"
                    placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                    value={phoneNumber}
                    onChange={(e) => {
                      setPhoneNumber(e.target.value);
                      if (phoneError) setPhoneError("");
                    }}
                    required
                    dir="ltr"
                    className="w-full bg-transparent text-left tracking-widest font-mono text-lg px-4 py-3.5 text-[#b4fe6e] placeholder:text-[#d4ff9c]/40 focus:outline-none border-0"
                  />
                  <div className="pl-4 pr-2">
                    <Phone className="w-5 h-5 text-[#d4ff9c]/70" />
                  </div>
                </div>
                
                {phoneError && (
                  <div className="flex items-center gap-1.5 text-red-400 text-xs font-bold pt-1">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{phoneError}</span>
                  </div>
                )}
              </div>

              <button
                type="submit"
                style={{ backgroundColor: "#b4fe6e", color: "#23262f" }}
                className="w-full py-3.5 rounded-2xl font-black text-base shadow-lg hover:opacity-95 transition-all cursor-pointer border-0 mt-2"
              >
                دریافت کد تایید
              </button>
            </form>
          ) : (
            /* فرم OTP با ۵ اینپوت مجزا */
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#d4ff9c]">کد ارسال‌شده به {phoneNumber}</span>
                <button
                  type="button"
                  onClick={handleEditPhone}
                  className="text-[#b4fe6e] hover:underline font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  ویرایش شماره <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-[#b4fe6e] block">
                  کد تایید ۵ رقمی پیامک‌شده
                </label>
                
                <div className="flex items-center justify-center gap-3" dir="ltr">
                  {otpValues.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => { inputRefs.current[index] = el; }}
                      type="text"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(e.target.value, index)}
                      onKeyDown={(e) => handleOtpKeyDown(e, index)}
                      className="w-12 h-14 text-center font-mono text-2xl font-black rounded-2xl bg-[#1d2028] border border-[#3f4454] text-[#b4fe6e] focus:border-[#b4fe6e] focus:outline-none focus:ring-2 focus:ring-[#b4fe6e]/20 transition-all shadow-inner"
                    />
                  ))}
                </div>

                {otpError && (
                  <div className="flex items-center justify-center gap-1.5 text-red-400 text-xs font-bold pt-1" dir="rtl">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{otpError}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-xs text-[#d4ff9c] pt-1">
                {isTimerActive ? (
                  <span className="font-mono font-bold">
                    ارسال مجدد کد تا {Math.floor(timer / 60)}:
                    {(timer % 60).toString().padStart(2, "0")} دیگر
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => { setTimer(120); setIsTimerActive(true); }}
                    className="text-[#b4fe6e] font-bold hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> ارسال مجدد کد پیامکی
                  </button>
                )}
              </div>

              <button
                type="submit"
                style={{ backgroundColor: "#b4fe6e", color: "#23262f" }}
                className="w-full py-3.5 rounded-2xl font-black text-base shadow-lg hover:opacity-95 transition-all cursor-pointer border-0 mt-2"
              >
                ورود به {userRole === "manager" ? "پنل مدیریت" : "حساب کاربری"}
              </button>
            </form>
          )}

          {/* فوتر */}
          <div className="mt-8 pt-4 border-t border-[#3f4454] flex items-center justify-center gap-2 text-xs text-[#d4ff9c]/70">
            <ShieldCheck className="w-4 h-4 text-[#b4fe6e]" />
            <span>سیستم احراز هویت امن و رمزنگاری‌شده</span>
          </div>

        </div>

        {/* ستون دوم (در سمت چپ): تصویر بنر عکس با تایپوگرافی حرفه‌ای و یکدست */}
        <div className="relative hidden lg:flex flex-col justify-end p-12 bg-[#1d2028] overflow-hidden order-1 lg:order-2">
          <img 
            src="/login-banner.jpg" 
            alt="بنر ورود باشگاه مانا" 
            className="absolute inset-0 w-full h-full object-cover opacity-60 hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#23262f] via-[#23262f]/40 to-transparent" />
          
          <div className="relative z-10 space-y-3">
            <span className="px-3.5 py-1.5 rounded-full bg-[#b4fe6e]/20 text-[#b4fe6e] border border-[#b4fe6e]/30 text-xs font-extrabold inline-block">
              نسخه حرفه‌ای مدیران و ورزشکاران
            </span>
            <h2 className="text-3xl font-black text-white tracking-tight">
              مدیریت هوشمند باشگاه با بالاترین کارایی
            </h2>
            {/* متن پاراگراف یکدست و تمیز بدون به‌هم‌ریختگی رنگی */}
            <p className="text-sm text-[#d4ff9c] leading-relaxed">
              کنترل کامل مالی، اعضا، برنامه‌های تمرینی و گزارش‌گیری در یک بستر یکپارچه و مدرن.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}