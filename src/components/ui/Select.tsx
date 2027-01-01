"use client";

import React, { forwardRef } from "react";
import { AlertCircle, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options: SelectOption[];
  placeholder?: string;
  wrapperClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, hint, options, placeholder, className, wrapperClassName, id, ...props }, ref) => {
    const selectId = id || props.name;
    return (
      <div className={cn("w-full flex flex-col gap-1.5", wrapperClassName)}>
        {label && (
          <label
            htmlFor={selectId}
            className="text-xs font-bold text-text-subtle text-right flex items-center gap-1"
          >
            <span>{label}</span>
            {props.required && <span className="text-danger">*</span>}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            className={cn(
              "w-full appearance-none bg-background text-primary font-medium text-sm rounded-2xl border border-border px-4 py-3 pl-10",
              "transition-all duration-200 outline-none cursor-pointer focus:border-primary focus:ring-2 focus:ring-primary/20",
              "disabled:opacity-55 disabled:cursor-not-allowed",
              error && "border-danger focus:border-danger focus:ring-danger/20",
              className
            )}
            {...props}
          >
            {placeholder && (
              <option value="" className="bg-surface text-text-subtle">
                {placeholder}
              </option>
            )}
            {options.map((opt) => (
              <option
                key={opt.value}
                value={opt.value}
                disabled={opt.disabled}
                className="bg-surface text-text-body"
              >
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-text-subtle pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
        </div>
        {error ? (
          <span className="text-[11px] text-danger font-semibold flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {error}
          </span>
        ) : hint ? (
          <span className="text-[11px] text-text-subtle/80">{hint}</span>
        ) : null}
      </div>
    );
  }
);

Select.displayName = "Select";
