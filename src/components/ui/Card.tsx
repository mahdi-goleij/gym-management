import React from "react";
import { cn } from "@/lib/utils/cn";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "gradient" | "muted" | "bordered";
  padding?: "none" | "sm" | "md" | "lg";
}

const VARIANT_MAP = {
  default: "bg-surface border border-border",
  gradient: "card-gradient",
  muted: "bg-surface-muted border border-border/70",
  bordered: "bg-surface/60 border border-dashed border-border",
};

const PAD_MAP = {
  none: "p-0",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

export function Card({
  variant = "default",
  padding = "md",
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn("rounded-3xl shadow-xl", VARIANT_MAP[variant], PAD_MAP[padding], className)}
      {...props}
    >
      {children}
    </div>
  );
}
