"use client";

import React, { forwardRef } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
  wrapperClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, className, wrapperClassName, id, rows = 3, ...props }, ref) => {
    const textareaId = id || props.name;
    return (
      <div className={cn("w-full flex flex-col gap-1.5", wrapperClassName)}>
        {label && (
          <label
            htmlFor={textareaId}
            className="text-xs font-bold text-text-subtle text-right flex items-center gap-1"
          >
            <span>{label}</span>
            {props.required && <span className="text-danger">*</span>}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          className={cn(
            "w-full bg-background text-text-body placeholder:text-text-subtle/50 text-sm rounded-2xl border border-border px-4 py-3",
            "transition-all duration-200 outline-none resize-y focus:border-primary focus:ring-2 focus:ring-primary/20",
            "disabled:opacity-55 disabled:cursor-not-allowed",
            error && "border-danger focus:border-danger focus:ring-danger/20",
            className
          )}
          {...props}
        />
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

Textarea.displayName = "Textarea";
