import React from "react";
import { cn } from "@/lib/utils/cn";

export interface AvatarProps {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: "w-9 h-9 text-xs rounded-xl",
  md: "w-11 h-11 text-sm rounded-2xl",
  lg: "w-14 h-14 text-lg rounded-2xl",
};

export function Avatar({ name, size = "md", className }: AvatarProps) {
  const initial = name?.trim()?.charAt(0) || "ک";
  return (
    <div
      className={cn(
        "bg-primary/15 border border-primary/30 text-primary font-black flex items-center justify-center shrink-0 select-none",
        SIZE_MAP[size],
        className
      )}
    >
      {initial}
    </div>
  );
}
