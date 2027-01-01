"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { Modal } from "./Modal";
import { Button } from "./Button";

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
  variant?: "danger" | "primary";
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = "تأیید حذف",
  description,
  confirmLabel = "تأیید و حذف",
  cancelLabel = "انصراف",
  isLoading = false,
  variant = "danger",
}: ConfirmDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isLoading}>
            {cancelLabel}
          </Button>
          <Button variant={variant} onClick={onConfirm} isLoading={isLoading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center text-center gap-4 py-2">
        <div
          className={
            variant === "danger"
              ? "w-14 h-14 rounded-2xl bg-danger/15 border border-danger/30 text-danger flex items-center justify-center"
              : "w-14 h-14 rounded-2xl bg-primary/15 border border-primary/30 text-primary flex items-center justify-center"
          }
        >
          <AlertTriangle className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <h4 className="text-lg font-black text-text-body">{title}</h4>
          <p className="text-sm text-text-subtle leading-relaxed">{description}</p>
        </div>
      </div>
    </Modal>
  );
}
