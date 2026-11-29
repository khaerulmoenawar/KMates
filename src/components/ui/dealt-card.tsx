"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useSettings } from "@/context/settings-context";
import { LITE_TRANSITION, tactileSpring } from "@/lib/motion";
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
 * Deals cards smoothly out from a central deck trajectory with staggered tactileSpring physics,
 * layout="position" gliding (zero text/icon distortion), and gentle hand-fan hover/touch lift.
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

  const cardTransition = liteMode
    ? LITE_TRANSITION
    : {
        ...tactileSpring,
        delay: Math.min(0.22, index * 0.04),
      };

  if (interactive) {
    return (
      <motion.button
        type="button"
        layout="position"
        disabled={disabled}
        onClick={onClick}
        initial={
          liteMode
            ? { opacity: 0.8 }
            : { opacity: 0, y: -24, scale: 0.88, rotate: (index % 2 === 0 ? -1 : 1) * 3.5 }
        }
        animate={{
          opacity: 1,
          y: selected ? -7 : 0,
          scale: selected ? 1.025 : 1,
          rotate: 0,
        }}
        whileHover={liteMode || disabled ? undefined : { y: -6, scale: 1.03 }}
        whileTap={liteMode || disabled ? undefined : { y: -2, scale: 0.97 }}
        transition={cardTransition}
        className={cn("will-change-transform", className)}
      >
        {children}
      </motion.button>
    );
  }

  return (
    <motion.div
      layout="position"
      initial={
        liteMode
          ? { opacity: 0.8 }
          : { opacity: 0, y: -22, scale: 0.88, rotate: (index % 2 === 0 ? -1 : 1) * 3 }
      }
      animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
      transition={cardTransition}
      className={cn("will-change-transform", className)}
    >
      {children}
    </motion.div>
  );
}
