import React from "react";
import { cn } from "@/lib/utils/cn";

export interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  accent?: "primary" | "success" | "warning" | "danger" | "info";
  trend?: { value: string; positive?: boolean };
  className?: string;
}

const ACCENT_MAP = {
  primary: {
    value: "text-primary",
    iconBox: "bg-primary/10 border-primary/25 text-primary",
    hover: "hover:border-primary/50",
  },
  success: {
    value: "text-success",
    iconBox: "bg-success/10 border-success/25 text-success",
    hover: "hover:border-success/50",
  },
  warning: {
    value: "text-warning",
    iconBox: "bg-warning/10 border-warning/25 text-warning",
    hover: "hover:border-warning/50",
  },
  danger: {
    value: "text-danger",
    iconBox: "bg-danger/10 border-danger/25 text-danger",
    hover: "hover:border-danger/50",
  },
  info: {
    value: "text-info",
    iconBox: "bg-info/10 border-info/25 text-info",
    hover: "hover:border-info/50",
  },
};

export function StatCard({
  label,
  value,
  subtext,
  icon,
  accent = "primary",
  trend,
  className,
}: StatCardProps) {
  const styles = ACCENT_MAP[accent];
  return (
    <div
      className={cn(
        "p-5 sm:p-6 rounded-3xl bg-surface border border-border shadow-xl flex flex-col justify-between gap-4 transition-all duration-200",
        styles.hover,
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <span className="text-xs font-bold text-text-subtle block">{label}</span>
          <h3 className={cn("text-xl sm:text-2xl font-black truncate", styles.value)}>
            {value}
          </h3>
        </div>
        <div
          className={cn(
            "w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0",
            styles.iconBox
          )}
        >
          {icon}
        </div>
      </div>

      {(subtext || trend) && (
        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
          <span className="text-text-subtle truncate">{subtext}</span>
          {trend && (
            <span
              className={cn(
                "px-2 py-0.5 rounded-full shrink-0",
                trend.positive !== false
                  ? "bg-success/10 text-success"
                  : "bg-danger/10 text-danger"
              )}
            >
              {trend.value}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
