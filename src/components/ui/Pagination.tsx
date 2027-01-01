"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formatNumberFa } from "@/lib/utils/format";

export interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  unitLabel?: string;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 20],
  unitLabel = "مورد",
}: PaginationProps) {
  return (
    <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-4 pt-5 mt-5 border-t border-border/80">
      <div className="flex items-center gap-2 text-xs text-accent-cyan">
        {onPageSizeChange && (
          <>
            <span>تعداد در صفحه:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="bg-background border border-border rounded-xl px-2.5 py-1.5 text-xs font-bold text-accent-cyan outline-none focus:border-accent-cyan cursor-pointer"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size} className="bg-surface text-accent-cyan">
                  {formatNumberFa(size)} {unitLabel}
                </option>
              ))}
            </select>
          </>
        )}
        <span className="text-text-subtle mr-1">
          (مجموع: {formatNumberFa(totalItems)} {unitLabel})
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-card border border-border text-xs font-bold text-accent-cyan hover:border-accent-cyan transition-all disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronRight className="w-3.5 h-3.5" />
          قبلی
        </button>

        {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
          const pageNum = i + 1;
          const active = pageNum === page;
          return (
            <button
              key={pageNum}
              type="button"
              onClick={() => onPageChange(pageNum)}
              className={cn(
                "w-8 h-8 rounded-xl text-xs font-bold border transition-all cursor-pointer",
                active
                  ? "bg-primary text-text-inverse border-primary shadow-md shadow-primary/20"
                  : "bg-transparent text-text-muted border-border hover:border-primary/60"
              )}
            >
              {formatNumberFa(pageNum)}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-card border border-border text-xs font-bold text-accent-cyan hover:border-accent-cyan transition-all disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          بعدی
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
