"use client";

import React, { useState, useEffect, useRef } from "react";
import { ArrowRight, UserPlus, Smartphone, KeyRound, ShieldCheck, RefreshCw } from "lucide-react";
import { Member, WorkoutPackage, Trainer } from "@/types/manager";

interface AddMemberFormProps {
  packagesList?: WorkoutPackage[];
  onSaveMember: (newMember: Member) => void;
  onCancel: () => void;
}

export default function AddMemberForm({
  packagesList: propPackagesList = [],
  onSaveMember,
  onCancel,
}: AddMemberFormProps) {
  const [step, setStep] = useState<"INPUT" | "VERIFY">("INPUT");

  // اطلاعات فرم ورزشکار
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [selectedSport, setSelectedSport] = useState("");
  const [selectedPackageId, setSelectedPackageId] = useState("");
  const [selectedTrainerId, setSelectedTrainerId] = useState("");

  // ۱. بارگذاری پکیج‌ها با کلید صحیح لوکال‌استوریج (mana_workout_packages)
  const [packagesList] = useState<WorkoutPackage[]>(() => {
    if (propPackagesList && propPackagesList.length > 0) return propPackagesList;
    if (typeof window !== "undefined") {
      // بررسی تمام کلیدهای احتمالی برای اطمینان کامل
      for (const key of ["mana_workout_packages", "mana_packages", "mana_gym_packages", "mana_packages_obj"]) {
        const saved = localStorage.getItem(key);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
          } catch (e) { console.error(e); }
        }
      }
    }
    return [];
  });

  // ۲. بارگذاری مربیان
  const [trainersList] = useState<Trainer[]>(() => {
    if (typeof window !== "undefined") {
      const savedTrainers = localStorage.getItem("mana_trainers");
      if (savedTrainers) {
        try { return JSON.parse(savedTrainers); } catch (e) { console.error(e); }
      }
    }
    return [];
  });

  // ۳. بارگذاری رشته‌های ورزشی
  const [sportsList] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      const savedSports = localStorage.getItem("mana_sports_list_obj");
      if (savedSports) {
        try {
          const parsed = JSON.parse(savedSports);
          if (Array.isArray(parsed)) {
            const activeSports = parsed
              .filter((s: { active: boolean; name: string }) => s.active)
              .map((s: { name: string }) => s.name);
            if (activeSports.length > 0) return activeSports;
          }
        } catch (e) { console.error(e); }
      }
    }
    return ["بدنسازی", "فیتنس", "کراس‌فیت", "یوگا", "پیلاتس", "شنا", "هنرهای رزمی"];
  });

  // حالت‌های OTP
  const [otp, setOtp] = useState<string[]>(["", "", "", ""]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [timeLeft, setTimeLeft] = useState(120);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [simulatedServerCode, setSimulatedServerCode] = useState("");
  const [isSending, setIsSending] = useState(false);

  const [errors, setErrors] = useState({
    fullName: "",
    phoneNumber: "",
    sport: "",
    package: "",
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

  const handlePhoneChange = (val: string) => {
    const cleaned = normalizeDigits(val).replace(/[^0-9]/g, "");
    if (cleaned.length <= 11) {
      setPhoneNumber(cleaned);
      if (errors.phoneNumber) setErrors((prev) => ({ ...prev, phoneNumber: "" }));
    }
  };

  const isValidIranianMobile = (phone: string) => {
    if (!phone) return false;
    const cleaned = normalizeDigits(phone);
    return /^09[0-9]{9}$/.test(cleaned);
  };

  // فیلتر هوشمند و انعطاف‌پذیر پکیج‌ها بر اساس رشته ورزشی انتخاب شده
  const availablePackages = packagesList.filter((pkg) => {
    if (!selectedSport) return false;
    if (!pkg.sportName) return false;
    const pkgSport = pkg.sportName.trim();
    const selSport = selectedSport.trim();
    return pkgSport === selSport || pkgSport.includes(selSport) || selSport.includes(pkgSport);
  });

  // فیلتر مربیان بر اساس رشته ورزشی و فعال بودن
  const availableTrainers = trainersList.filter((trainer) => {
    if (trainer.status !== "active") return false;
    if (!selectedSport) return true;
    if (!trainer.specialty) return false;
    const trSpec = trainer.specialty.trim();
    const selSport = selectedSport.trim();
    return trSpec === selSport || trSpec.includes(selSport) || selSport.includes(trSpec);
  });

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
    const newErrors = { fullName: "", phoneNumber: "", sport: "", package: "", otp: "" };

    if (!fullName.trim()) {
      newErrors.fullName = "لطفاً نام و نام خانوادگی ورزشکار را وارد کنید.";
      hasError = true;
    }

    if (!phoneNumber || !phoneNumber.trim()) {
      newErrors.phoneNumber = "لطفاً شماره همراه ورزشکار را وارد کنید.";
      hasError = true;
    } else if (!isValidIranianMobile(phoneNumber)) {
      newErrors.phoneNumber = "شماره موبایل نامعتبر است (باید ۱۱ رقم و با 09 شروع شود).";
      hasError = true;
    }

    if (!selectedSport) {
      newErrors.sport = "لطفاً رشته ورزشی را انتخاب کنید.";
      hasError = true;
    }

    if (!selectedPackageId) {
      newErrors.package = "لطفاً پکیج تمرینی را انتخاب کنید.";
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

    const chosenPackage = packagesList.find(p => p.id === selectedPackageId);
    const chosenTrainer = trainersList.find(t => t.id === selectedTrainerId);

    const getDaysFromDuration = (durationStr?: string) => {
      if (!durationStr) return 30;
      const normalized = normalizeDigits(durationStr);
      const match = normalized.match(/\d+/);
      const num = match ? parseInt(match[0]) : 30;
      if (normalized.includes("ماه")) return num * 30;
      if (normalized.includes("سال")) return num * 365;
      return num;
    };

    const totalDays = getDaysFromDuration(chosenPackage?.duration);

    const newMember: Member = {
      id: `mem-${Date.now()}`,
      fullName: fullName.trim(),
      phoneNumber: normalizeDigits(phoneNumber.trim()),
      mobile: normalizeDigits(phoneNumber.trim()),
      sportName: selectedSport,
      packageType: chosenPackage?.packageType || "معمولی",
      packageName: chosenPackage ? `${chosenPackage.sportName} (${chosenPackage.packageType}) — ${chosenPackage.duration}` : "پکیج آزاد",
      daysRemaining: totalDays,
      status: "active",
      paidAmountFormatted: chosenPackage ? `${String(chosenPackage.price)}` : "پرداخت شده",
      trainerId: selectedTrainerId || undefined,
      trainerName: chosenTrainer ? chosenTrainer.fullName : "بدون استاد (تمرین آزاد)",
    };

    onSaveMember(newMember);
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#1d2028] p-6 rounded-3xl border border-[#3f4454] shadow-xl">
        <div>
          <h3 className="text-xl font-black text-[#b4fe6e]">افزودن ورزشکار جدید</h3>
          <p className="text-xs text-[#8da963] mt-1">تایید هویت شماره موبایل ورزشکار و اختصاص پکیج و مربی</p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm bg-[#23262f] border border-[#3f4454] text-[#b4fe6e] hover:border-[#b4fe6e]/50 transition-all cursor-pointer shrink-0"
        >
          <ArrowRight className="w-4 h-4" />
          بازگشت به لیست اعضا
        </button>
      </div>

      {step === "INPUT" && (
        <form onSubmit={handleRequestOtp} className="p-6 sm:p-8 rounded-3xl bg-[#1d2028] border border-[#3f4454] shadow-xl space-y-6 max-w-3xl mx-auto" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#8da963] block">نام و نام خانوادگی ورزشکار:</label>
              <input 
                type="text"
                placeholder="مثل: سارا محمدی"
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
                  value={phoneNumber}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  className={`w-full bg-[#23262f] border rounded-2xl px-4 py-3 pl-10 text-sm text-[#b4fe6e] font-mono placeholder:text-[#8da963]/50 focus:outline-none transition-all ${
                    errors.phoneNumber ? "border-red-500" : "border-[#3f4454] focus:border-[#b4fe6e]"
                  }`}
                  dir="ltr"
                />
                <Smartphone className="w-4 h-4 text-[#8da963] absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
              {errors.phoneNumber && <span className="text-[11px] text-red-400 block mt-1 font-bold">{errors.phoneNumber}</span>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#8da963] block">انتخاب رشته ورزشی:</label>
              <select
                value={selectedSport}
                onChange={(e) => {
                  setSelectedSport(e.target.value);
                  setSelectedPackageId("");
                  setSelectedTrainerId("");
                  if (errors.sport) setErrors({ ...errors, sport: "" });
                }}
                className={`w-full bg-[#23262f] border rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e] ${
                  errors.sport ? "border-red-500" : "border-[#3f4454]"
                }`}
              >
                <option value="">انتخاب رشته...</option>
                {sportsList.map((sport, idx) => (
                  <option key={idx} value={sport} className="bg-[#1d2028] text-[#b4fe6e]">
                    {sport}
                  </option>
                ))}
              </select>
              {errors.sport && <span className="text-[11px] text-red-400 block mt-1 font-bold">{errors.sport}</span>}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-[#8da963] block">انتخاب استاد / مربی (اختیاری):</label>
              <select
                value={selectedTrainerId}
                onChange={(e) => setSelectedTrainerId(e.target.value)}
                disabled={!selectedSport}
                className="w-full bg-[#23262f] border border-[#3f4454] rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="">بدون استاد (تمرین آزاد)</option>
                {availableTrainers.map((trainer) => (
                  <option key={trainer.id} value={trainer.id} className="bg-[#1d2028] text-[#b4fe6e]">
                    {trainer.fullName} ({trainer.specialty})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-[#8da963] block">انتخاب پکیج تمرینی:</label>
            <select
              value={selectedPackageId}
              onChange={(e) => {
                setSelectedPackageId(e.target.value);
                if (errors.package) setErrors({ ...errors, package: "" });
              }}
              disabled={!selectedSport}
              className={`w-full bg-[#23262f] border rounded-2xl px-4 py-3 text-sm text-[#b4fe6e] outline-none cursor-pointer focus:border-[#b4fe6e] disabled:opacity-50 disabled:cursor-not-allowed ${
                errors.package ? "border-red-500" : "border-[#3f4454]"
              }`}
            >
              <option value="">
                {!selectedSport 
                  ? "ابتدا رشته ورزشی را انتخاب کنید" 
                  : (availablePackages.length > 0 ? "انتخاب پکیج..." : "پکیجی برای این رشته تعریف نشده است")}
              </option>
              {availablePackages.map((pkg) => (
                <option key={pkg.id} value={pkg.id} className="bg-[#1d2028] text-[#b4fe6e]">
                  {pkg.sportName} ({pkg.packageType}) — مدت: {pkg.duration} — مبلغ: {pkg.price}
                </option>
              ))}
            </select>
            {errors.package && <span className="text-[11px] text-red-400 block mt-1 font-bold">{errors.package}</span>}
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
            <h4 className="text-lg font-black text-white">تایید شماره موبایل ورزشکار</h4>
            <p className="text-xs text-[#8da963]">
              کد تایید پیامکی به شماره <strong className="text-[#b4fe6e] font-mono" dir="ltr">{phoneNumber}</strong> ارسال شد.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs text-center space-y-1">
            <span className="block font-bold">📢 [شبیه‌ساز پیامک]:</span>
            <span className="font-mono text-sm tracking-widest text-[#b4fe6e] block font-bold bg-[#23262f] py-2 rounded-xl mt-2 border border-[#3f4454]">
              کد تایید اعضای مانا: {simulatedServerCode}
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
              <UserPlus className="w-4 h-4" />
              تایید کد و ثبت نهایی ورزشکار
            </button>
          </div>
        </form>
      )}
    </div>
  );
}