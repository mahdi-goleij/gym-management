"use client";

import React, { useState, useEffect, useRef } from "react";
import { ArrowRight, UserCheck, Smartphone, KeyRound, ShieldCheck, RefreshCw } from "lucide-react";
import { Trainer } from "@/types/manager";

interface AddTrainerFormProps {
  sportsList: string[];
  onSaveTrainer: (newTrainer: Trainer) => void;
  onCancel: () => void;
}

export default function AddTrainerForm({
  sportsList,
  onSaveTrainer,
  onCancel,
}: AddTrainerFormProps) {
  const [step, setStep] = useState<"INPUT" | "VERIFY">("INPUT");

  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [specialty, setSpecialty] = useState(sportsList.length > 0 ? sportsList[0] : "بدنسازی");
  const [contractType, setContractType] = useState("درصدی");
  const [joinDate] = useState("۱۴۰۵/۰۲/۰۱");

  const [otp, setOtp] = useState<string[]>(["", "", "", ""]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [timeLeft, setTimeLeft] = useState(120);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [simulatedServerCode, setSimulatedServerCode] = useState("");
  const [isSending, setIsSending] = useState(false);

  const [errors, setErrors] = useState({
    fullName: "",
    mobile: "",
    nationalId: "",
    otp: "",
  });

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isTimerActive) {
      timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setIsTimerActive(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isTimerActive]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const normalizeDigits = (str: string) => {
    return str.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
              .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  };

  // فیلتر هوشمند شماره موبایل (فقط عدد، حداکثر ۱۱ رقم)
  const handleMobileChange = (val: string) => {
    const cleaned = normalizeDigits(val).replace(/[^0-9]/g, "");
    if (cleaned.length <= 11) {
      setMobile(cleaned);
      if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: "" }));
    }
  };

  // فیلتر هوشمند کد ملی (فقط عدد، حداکثر ۱۰ رقم)
  const handleNationalIdChange = (val: string) => {
    const cleaned = normalizeDigits(val).replace(/[^0-9]/g, "");
    if (cleaned.length <= 10) {
      setNationalId(cleaned);
      if (errors.nationalId) setErrors((prev) => ({ ...prev, nationalId: "" }));
    }
  };

  const isValidIranianMobile = (phone: string) => {
    if (!phone) return false;
    const cleaned = normalizeDigits(phone);
    return /^09[0-9]{9}$/.test(cleaned);
  };

  const sendOtpCode = () => {
    setIsSending(true);
    setTimeout(() => {
      const randomCode = Math.floor(1000 + Math.random() * 9000).toString();
      setSimulatedServerCode(randomCode);
      setIsSending(false);
      setTimeLeft(120);
      setIsTimerActive(true);
      setOtp(["", "", "", ""]);
      setErrors((prev) => ({ ...prev, otp: "" }));
      if (step !== "VERIFY") setStep("VERIFY");
    }, 800);
  };

  const handleRequestOtp = (e: React.FormEvent) => {
    e.preventDefault();
    let hasError = false;
    const newErrors = { fullName: "", mobile: "", nationalId: "", otp: "" };

    if (!fullName.trim()) {
      newErrors.fullName = "لطفاً نام و نام خانوادگی مربی را وارد کنید.";
      hasError = true;
    }

    if (!mobile || !mobile.trim()) {
      newErrors.mobile = "لطفاً شماره همراه مربی را وارد کنید.";
      hasError = true;
    } else if (!isValidIranianMobile(mobile)) {
      newErrors.mobile = "شماره موبایل نامعتبر است (باید ۱۱ رقم و با 09 شروع شود).";
      hasError = true;
    }

    if (!nationalId.trim()) {
      newErrors.nationalId = "لطفاً کد ملی مربی را وارد کنید.";
      hasError = true;
    } else if (nationalId.trim().length !== 10) {
      newErrors.nationalId = "کد ملی باید دقیقاً ۱۰ رقم باشد.";
      hasError = true;
    }

    setErrors(newErrors);
    if (hasError) return;

    sendOtpCode();
  };

  const handleOtpChange = (index: number, value: string) => {
    const cleanedVal = normalizeDigits(value).replace(/[^0-9]/g, "");
    if (!cleanedVal) {
      const newOtp = [...otp];
      newOtp[index] = "";
      setOtp(newOtp);
      return;
    }

    const singleDigit = cleanedVal.slice(-1);
    const newOtp = [...otp];
    newOtp[index] = singleDigit;
    setOtp(newOtp);

    if (index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyAndSave = (e: React.FormEvent) => {
    e.preventDefault();
    const enteredCode = otp.join("");

    if (enteredCode.length < 4) {
      setErrors({ ...errors, otp: "لطفاً کد تایید ۴ رقمی را کامل وارد کنید." });
      return;
    }

    if (enteredCode !== simulatedServerCode) {
      setErrors({ ...errors, otp: "کد تایید وارد شده اشتباه است." });
      return;
    }

    const newTrainer: Trainer = {
      id: `tr-${Date.now()}`,
      fullName: fullName.trim(),
      mobile: normalizeDigits(mobile.trim()),
      nationalId: normalizeDigits(nationalId.trim()),
      specialty,
      contractType,
      status: "active",
      joinDate: joinDate.trim() || "۱۴۰۵/۰۲/۰۱",
    };

    onSaveTrainer(newTrainer);
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#1d2028] p-6 rounded-3xl border border-[#3f4454] shadow-xl">
        <div>
          <h3 className="text-xl font-black text-[#b4fe6e]">افزودن مربی جدید</h3>
          <p className="text-xs text-[#8da963] mt-1">تایید هویت شماره موبایل مربی پیش از ثبت‌نام نهایی</p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm bg-[#23262f] border border-[#3f4454] text-[#b4fe6e] hover:border-[#b4fe6e]/50 transition-all cursor-pointer shrink-0"
        >
          <ArrowRight className="w-4 h-4" />
          بازگشت به لیست مربیان
        </button>
      </div>

      {step === "INPUT" && (
        <form onSubmit={handleRequestOtp} className="p-6 sm:p-8 rounded-3xl bg-[#1d2028] border border-[#3f4454] shadow-xl space-y-6 max-w-3xl mx-auto" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#8da963] block">نام و نام خانوادگی مربی:</label>
              <input 
                type="text"
                placeholder="مثل: استاد رضا اکبری"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) setErrors({ ...errors, fullName: "" });
                }}
                className={`w-full bg-[#23262f] border rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] placeholder:text-[#8da963]/50 focus:outline-none transition-all ${
                  errors.fullName ? "border-red-500" : "border-[#3f4454] focus:border-[#b4fe6e]"
                }`}
              />
              {errors.fullName && <span className="text-[11px] text-red-400 block mt-1 font-bold">{errors.fullName}</span>}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-[#8da963] block">شماره همراه (جهت ارسال کد تایید):</label>
              <div className="relative">
                <input 
                  type="text"
                  inputMode="numeric"
                  maxLength={11}
                  placeholder="09123456789"
                  value={mobile}
                  onChange={(e) => handleMobileChange(e.target.value)}
                  className={`w-full bg-[#23262f] border rounded-2xl px-4 py-3 pl-10 text-sm text-[#b4fe6e] font-mono placeholder:text-[#8da963]/50 focus:outline-none transition-all ${
                    errors.mobile ? "border-red-500" : "border-[#3f4454] focus:border-[#b4fe6e]"
                  }`}
                  dir="ltr"
                />
                <Smartphone className="w-4 h-4 text-[#8da963] absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
              {errors.mobile && <span className="text-[11px] text-red-400 block mt-1 font-bold">{errors.mobile}</span>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#8da963] block">کد ملی (الزامی - ۱۰ رقم):</label>
              <input 
                type="text"
                inputMode="numeric"
                maxLength={10}
                placeholder="0012345678"
                value={nationalId}
                onChange={(e) => handleNationalIdChange(e.target.value)}
                className={`w-full bg-[#23262f] border rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] font-mono focus:outline-none transition-all ${
                  errors.nationalId ? "border-red-500" : "border-[#3f4454] focus:border-[#b4fe6e]"
                }`}
                dir="ltr"
              />
              {errors.nationalId && <span className="text-[11px] text-red-400 block mt-1 font-bold">{errors.nationalId}</span>}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-[#8da963] block">رشته تخصصی:</label>
              <select 
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e]"
              >
                {sportsList.length > 0 ? (
                  sportsList.map((sport, idx) => (
                    <option key={idx} value={sport} className="bg-[#1d2028] text-[#b4fe6e]">
                      {sport}
                    </option>
                  ))
                ) : (
                  <option value="بدنسازی" className="bg-[#1d2028] text-[#b4fe6e]">بدنسازی</option>
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#8da963] block">نوع قرارداد:</label>
              <select 
                value={contractType}
                onChange={(e) => setContractType(e.target.value)}
                className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e]"
              >
                <option value="درصدی" className="bg-[#1d2028] text-[#b4fe6e]">درصدی</option>
                <option value="حقوق ثابت" className="bg-[#1d2028] text-[#b4fe6e]">حقوق ثابت</option>
                <option value="جلسه‌ای" className="bg-[#1d2028] text-[#b4fe6e]">جلسه‌ای</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-[#8da963] block">تاریخ شروع همکاری:</label>
              <input 
                type="text"
                value={joinDate}
                readOnly
                className="w-full bg-[#23262f]/60 border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#8da963] font-mono cursor-not-allowed"
                dir="ltr"
              />
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3">
            <button 
              type="button" 
              onClick={onCancel} 
              className="px-6 py-3 rounded-2xl font-bold text-sm bg-[#23262f] border border-[#3f4454] text-[#8da963] cursor-pointer hover:text-white"
            >
              انصراف
            </button>
            <button 
              type="submit" 
              disabled={isSending}
              className="flex items-center gap-2 px-8 py-3 rounded-2xl font-black text-sm bg-[#b4fe6e] text-[#23262f] border-0 cursor-pointer shadow-lg hover:opacity-95 disabled:opacity-50"
            >
              {isSending ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  در حال ارسال کد تایید...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  ارسال کد تایید به موبایل
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {step === "VERIFY" && (
        <form onSubmit={handleVerifyAndSave} className="p-6 sm:p-8 rounded-3xl bg-[#1d2028] border border-[#3f4454] shadow-xl space-y-6 max-w-lg mx-auto" dir="rtl">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-[#b4fe6e]/10 border border-[#b4fe6e]/30 flex items-center justify-center text-[#b4fe6e] mx-auto shadow-lg shadow-[#b4fe6e]/10">
              <KeyRound className="w-7 h-7" />
            </div>
            <h4 className="text-lg font-black text-white">تایید شماره موبایل مربی</h4>
            <p className="text-xs text-[#8da963]">
              کد تایید پیامکی به شماره <strong className="text-[#b4fe6e] font-mono" dir="ltr">{mobile}</strong> ارسال شد.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs text-center space-y-1">
            <span className="block font-bold">📢 [شبیه‌ساز پیامک]:</span>
            <span className="font-mono text-sm tracking-widest text-[#b4fe6e] block font-bold bg-[#23262f] py-2 rounded-xl mt-2 border border-[#3f4454]">
              کد تایید مربیان مانا: {simulatedServerCode}
            </span>
          </div>

          <div className="space-y-3">
            <label className="text-xs font-bold text-[#8da963] block text-center">کد تایید ۴ رقمی را وارد کنید:</label>
            <div className="flex items-center justify-center gap-3" dir="ltr">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => { inputRefs.current[index] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className="w-14 h-14 bg-[#23262f] border border-[#3f4454] rounded-2xl text-center text-xl font-bold text-[#b4fe6e] font-mono focus:outline-none focus:border-[#b4fe6e] transition-all shadow-inner"
                />
              ))}
            </div>
            {errors.otp && <span className="text-[11px] text-red-400 block text-center font-bold">{errors.otp}</span>}
          </div>

          <div className="text-center pt-1">
            {isTimerActive ? (
              <span className="text-xs text-[#8da963] font-mono block">
                زمان باقی‌مانده تا ارسال مجدد: <strong className="text-[#b4fe6e] font-bold">{formatTime(timeLeft)}</strong>
              </span>
            ) : (
              <button
                type="button"
                onClick={sendOtpCode}
                disabled={isSending}
                className="text-xs font-bold text-[#b4fe6e] hover:underline cursor-pointer flex items-center justify-center gap-1.5 mx-auto"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                ارسال مجدد کد تایید
              </button>
            )}
          </div>

          <div className="pt-2 flex items-center justify-between gap-3">
            <button 
              type="button" 
              onClick={() => {
                setStep("INPUT");
                setOtp(["", "", "", ""]);
              }} 
              className="px-5 py-3 rounded-2xl font-bold text-xs bg-[#23262f] border border-[#3f4454] text-[#8da963] cursor-pointer hover:text-white"
            >
              ویرایش اطلاعات
            </button>
            <button 
              type="submit" 
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-black text-xs bg-[#b4fe6e] text-[#23262f] border-0 cursor-pointer shadow-lg hover:opacity-95"
            >
              <UserCheck className="w-4 h-4" />
              تایید کد و ثبت نهایی مربی
            </button>
          </div>
        </form>
      )}
    </div>
  );
}