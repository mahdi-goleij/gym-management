"use client";

import React, { forwardRef } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
  wrapperClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    { label, error, hint, startIcon, endIcon, className, wrapperClassName, id, ...props },
    ref
  ) => {
    const inputId = id || props.name;
    return (
      <div className={cn("w-full flex flex-col gap-1.5", wrapperClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="text-xs font-bold text-text-subtle text-right flex items-center gap-1"
          >
            <span>{label}</span>
            {props.required && <span className="text-danger">*</span>}
          </label>
        )}
        <div className="relative flex items-center">
          {startIcon && (
            <div className="absolute right-3.5 text-text-subtle pointer-events-none flex items-center">
              {startIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              "w-full bg-background text-text-body placeholder:text-text-subtle/50 text-sm rounded-2xl border border-border px-4 py-3",
              "transition-all duration-200 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20",
              "disabled:opacity-55 disabled:cursor-not-allowed",
              startIcon && "pr-10",
              endIcon && "pl-10",
              error && "border-danger focus:border-danger focus:ring-danger/20",
              className
            )}
            {...props}
          />
          {endIcon && (
            <div className="absolute left-3.5 text-text-subtle flex items-center">
              {endIcon}
            </div>
          )}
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

Input.displayName = "Input";
