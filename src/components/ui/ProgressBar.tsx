import React from "react";
import { cn } from "@/lib/utils/cn";

export interface ProgressBarProps {
  value: number;
  max?: number;
  variant?: "primary" | "success" | "warning" | "danger";
  label?: string;
  showPercent?: boolean;
  className?: string;
}

const BAR_COLORS = {
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

export function ProgressBar({
  value,
  max = 100,
  variant = "primary",
  label,
  showPercent = false,
  className,
}: ProgressBarProps) {
  const percent = Math.max(0, Math.min(100, max > 0 ? Math.round((value / max) * 100) : 0));
  return (
    <div className={cn("space-y-1.5 w-full", className)}>
      {(label || showPercent) && (
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-text-subtle">{label}</span>
          {showPercent && <span className="text-primary">{percent.toLocaleString("fa-IR")}٪</span>}
        </div>
      )}
      <div className="h-2.5 w-full rounded-full bg-surface-muted border border-border/60 overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all duration-500", BAR_COLORS[variant])}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
