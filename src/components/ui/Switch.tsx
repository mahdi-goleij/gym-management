"use client";

import React from "react";
import { cn } from "@/lib/utils/cn";

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
  className,
}: SwitchProps) {
  return (
    <label
      className={cn(
        "flex items-center justify-between gap-4 select-none",
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
        className
      )}
    >
      {(label || description) && (
        <div className="space-y-0.5">
          {label && <span className="block text-sm font-bold text-text-body">{label}</span>}
          {description && <span className="block text-xs text-text-subtle">{description}</span>}
        </div>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 rounded-full border transition-colors duration-200 cursor-pointer",
          checked
            ? "bg-primary border-primary"
            : "bg-surface-muted border-border"
        )}
      >
        <span
          className={cn(
            "pointer-events-none inline-block h-4 w-4 rounded-full shadow-sm transition-transform duration-200 mt-[3px]",
            checked
              ? "-translate-x-[22px] bg-text-inverse"
              : "-translate-x-[3px] bg-text-subtle"
          )}
        />
      </button>
    </label>
  );
}
