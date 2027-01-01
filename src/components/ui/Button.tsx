"use client";

import React, { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost" | "success";
  size?: "sm" | "md" | "lg" | "icon";
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-primary text-text-inverse font-bold hover:bg-primary-hover active:bg-primary-active shadow-lg shadow-primary/20 focus-visible:ring-primary/40",
  secondary:
    "bg-surface-card text-text-body border border-border hover:border-border-hover hover:bg-surface-elevated focus-visible:ring-border",
  outline:
    "bg-transparent border border-primary/40 text-primary hover:bg-primary/10 hover:border-primary focus-visible:ring-primary/30",
  danger:
    "bg-danger/15 text-danger border border-danger/30 hover:bg-danger/25 focus-visible:ring-danger/40",
  success:
    "bg-success/15 text-success border border-success/30 hover:bg-success/25 focus-visible:ring-success/40",
  ghost:
    "bg-transparent text-text-muted hover:text-primary hover:bg-surface-card/70 focus-visible:ring-border",
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "text-xs px-3 py-1.5 rounded-xl gap-1.5",
  md: "text-sm px-4 py-2.5 rounded-2xl gap-2",
  lg: "text-sm sm:text-base px-6 py-3 rounded-2xl gap-2.5",
  icon: "p-2.5 rounded-xl",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      isLoading = false,
      leftIcon,
      rightIcon,
      className,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap font-semibold transition-all duration-200 cursor-pointer",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className
        )}
        {...props}
      >
        {isLoading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : leftIcon}
        {children}
        {!isLoading && rightIcon}
      </button>
    );
  }
);

Button.displayName = "Button";
