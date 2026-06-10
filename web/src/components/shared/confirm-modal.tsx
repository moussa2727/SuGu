"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Check, X } from "lucide-react";
import { cn } from "@/src/lib/utils";

export interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  variant?: "danger" | "warning" | "info";
}

export function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel = "Oui",
  cancelLabel = "Non",
  onConfirm,
  onCancel,
  variant = "danger",
}: ConfirmModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!isOpen || !mounted) return null;

  const variantStyles = {
    danger: {
      icon: <AlertTriangle className="h-6 w-6 text-red-500" />,
      confirmButton:
        "bg-red-600 hover:bg-red-700 text-white border-transparent",
      iconBg: "bg-red-100",
    },
    warning: {
      icon: <AlertTriangle className="h-6 w-6 text-yellow-500" />,
      confirmButton:
        "bg-yellow-600 hover:bg-yellow-700 text-white border-transparent",
      iconBg: "bg-yellow-100",
    },
    info: {
      icon: <AlertTriangle className="h-6 w-6 text-blue-500" />,
      confirmButton:
        "bg-blue-600 hover:bg-blue-700 text-white border-transparent",
      iconBg: "bg-blue-100",
    },
  };

  const styles = variantStyles[variant];

  const modalContent = (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={onCancel}
      />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-md mx-4 bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-3">
          <div className={cn("p-2 rounded-lg", styles.iconBg)}>
            {styles.icon}
          </div>
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        </div>

        {/* Body */}
        <div className="px-6 py-4">
          <p className="text-gray-600 text-sm leading-relaxed">{message}</p>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 flex items-center justify-end gap-3">
          <button
            onClick={onCancel}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-colors text-sm font-medium"
          >
            <X className="h-4 w-4" />
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg transition-colors text-sm font-medium",
              styles.confirmButton,
            )}
          >
            <Check className="h-4 w-4" />
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );

  // Use portal to render outside the normal component tree
  if (typeof document !== "undefined") {
    return createPortal(modalContent, document.body);
  }

  return modalContent;
}

export default ConfirmModal;
