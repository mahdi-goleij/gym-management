"use client";

import React from "react";
import { cn } from "@/lib/utils/cn";

export interface TabItem<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
}

export interface TabsProps<T extends string> {
  items: TabItem<T>[];
  activeTab: T;
  onChange: (id: T) => void;
  className?: string;
}

export function Tabs<T extends string>({ items, activeTab, onChange, className }: TabsProps<T>) {
  return (
    <div
      className={cn(
        "flex flex-wrap gap-2 bg-surface p-2 rounded-2xl border border-border",
        className
      )}
    >
      {items.map((item) => {
        const isActive = item.id === activeTab;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={cn(
              "flex-1 min-w-[120px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer",
              isActive
                ? "bg-primary text-text-inverse shadow-lg shadow-primary/15"
                : "text-text-subtle hover:text-text-body hover:bg-surface-card/60"
            )}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-[11px] font-bold",
                  isActive ? "bg-text-inverse/15 text-text-inverse" : "bg-surface-card text-text-muted"
                )}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
