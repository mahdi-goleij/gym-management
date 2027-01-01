import React from "react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center gap-3 py-12 px-6 rounded-3xl border border-dashed border-border bg-surface-muted/40",
        className
      )}
    >
      <div className="w-14 h-14 rounded-2xl bg-surface-card border border-border flex items-center justify-center text-text-subtle">
        {icon || <Inbox className="w-7 h-7" />}
      </div>
      <div className="space-y-1 max-w-md">
        <h4 className="text-sm sm:text-base font-black text-text-body">{title}</h4>
        {description && <p className="text-xs text-text-subtle leading-relaxed">{description}</p>}
      </div>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
