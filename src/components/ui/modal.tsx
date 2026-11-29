"use client";

import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useSettings } from "@/context/settings-context";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = "max-w-lg",
  children,
}: ModalProps) {
  const { liteMode } = useSettings();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: liteMode ? 0.08 : 0.18 }}
            className="fixed inset-0 bg-black/75"
            onClick={onClose}
          />
          <motion.div
            initial={liteMode ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={liteMode ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
            transition={
              liteMode
                ? { duration: 0.1 }
                : { type: "spring", stiffness: 360, damping: 32 }
            }
            className={cn(
              "surface-card relative z-10 w-full max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-2xl overflow-hidden",
              maxWidthClass
            )}
          >
            <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-white/8">
              <div>
                <h2 className="font-display text-lg font-semibold tracking-tight text-ink-primary">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-xs text-ink-secondary mt-0.5">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 inline-flex items-center justify-center rounded-xl text-ink-secondary hover:text-ink-primary hover:bg-white/6 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-4 flex-1">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
