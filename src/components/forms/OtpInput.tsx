"use client";

import React, { useRef } from "react";
import { AlertCircle } from "lucide-react";
import { stripNonDigits } from "@/lib/utils/digits";
import { cn } from "@/lib/utils/cn";

export interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  error?: string;
  disabled?: boolean;
}

export function OtpInput({
  value,
  onChange,
  length = 5,
  error,
  disabled,
}: OtpInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = value.padEnd(length, " ").slice(0, length).split("");

  const handleChange = (index: number, raw: string) => {
    const cleaned = stripNonDigits(raw);
    const nextDigits = [...digits].map((d) => (d === " " ? "" : d));
    if (!cleaned) {
      nextDigits[index] = "";
      onChange(nextDigits.join(""));
      return;
    }

    // پشتیبانی از Paste کد کامل
    if (cleaned.length > 1) {
      const sliced = cleaned.slice(0, length);
      onChange(sliced);
      const focusIdx = Math.min(sliced.length, length - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    nextDigits[index] = cleaned;
    onChange(nextDigits.join(""));
    if (index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && (!digits[index] || digits[index] === " ") && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-center gap-2.5 sm:gap-3" dir="ltr">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            maxLength={length}
            disabled={disabled}
            value={digit === " " ? "" : digit}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            className={cn(
              "w-12 h-14 text-center font-mono text-2xl font-black rounded-2xl bg-background border text-primary",
              "focus:outline-none focus:ring-2 transition-all shadow-inner disabled:opacity-50",
              error
                ? "border-danger focus:border-danger focus:ring-danger/20"
                : "border-border focus:border-primary focus:ring-primary/20"
            )}
          />
        ))}
      </div>
      {error && (
        <span className="text-[11px] text-danger font-bold flex items-center justify-center gap-1">
          <AlertCircle className="w-3.5 h-3.5" />
          {error}
        </span>
      )}
    </div>
  );
}
