"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useSettings } from "@/context/settings-context";
import { cn } from "@/lib/utils";

interface DealtCardProps {
  index?: number;
  interactive?: boolean;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  children: ReactNode;
}

/**
 * Deals cards smoothly out from a central deck trajectory with staggered spring physics
 * and gentle hand-fan hover/touch lift (GPU-only transform & opacity).
 */
export function DealtCard({
  index = 0,
  interactive = false,
  selected = false,
  disabled = false,
  onClick,
  className,
  children,
}: DealtCardProps) {
  const { liteMode } = useSettings();

  if (interactive) {
    return (
      <motion.button
        type="button"
        disabled={disabled}
        onClick={onClick}
        initial={
          liteMode
            ? { opacity: 0.8 }
            : { opacity: 0, y: -28, scale: 0.86, rotate: (index % 2 === 0 ? -1 : 1) * 4 }
        }
        animate={{
          opacity: 1,
          y: selected ? -6 : 0,
          scale: selected ? 1.02 : 1,
          rotate: 0,
        }}
        whileHover={liteMode || disabled ? undefined : { y: -6, scale: 1.03 }}
        whileTap={liteMode || disabled ? undefined : { y: -2, scale: 0.98 }}
        transition={
          liteMode
            ? { duration: 0.08 }
            : {
                type: "spring",
                stiffness: 340,
                damping: 24,
                delay: Math.min(0.24, index * 0.045),
              }
        }
        className={cn("will-change-transform", className)}
      >
        {children}
      </motion.button>
    );
  }

  return (
    <motion.div
      initial={
        liteMode
          ? { opacity: 0.8 }
          : { opacity: 0, y: -24, scale: 0.88, rotate: (index % 2 === 0 ? -1 : 1) * 3 }
      }
      animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
      transition={
        liteMode
          ? { duration: 0.08 }
          : {
              type: "spring",
              stiffness: 340,
              damping: 24,
              delay: Math.min(0.24, index * 0.045),
            }
      }
      className={cn("will-change-transform", className)}
    >
      {children}
    </motion.div>
  );
}
