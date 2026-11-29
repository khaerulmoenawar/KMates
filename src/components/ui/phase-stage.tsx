"use client";

import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimate } from "motion/react";
import { useSettings } from "@/context/settings-context";
import { cn } from "@/lib/utils";

interface PhaseStageProps {
  phaseKey: string;
  className?: string;
  children: ReactNode;
}

/**
 * Wraps game phases (Role Deal -> Clue/Turn -> Voting -> Round Recap) in AnimatePresence
 * using strictly GPU-composited transform & opacity transitions for flicker-free cross-fades.
 */
export function PhaseStage({ phaseKey, className, children }: PhaseStageProps) {
  const { liteMode } = useSettings();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={phaseKey}
        initial={liteMode ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={liteMode ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }}
        transition={
          liteMode
            ? { duration: 0.08 }
            : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
        }
        className={cn("h-full w-full", className)}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

interface ShakeBoxProps {
  shakeKey?: number;
  triggerKey?: number;
  className?: string;
  children: ReactNode;
}

/**
 * Triggers a gentle tactile horizontal shake on wrong guesses, snake bites, busts, or eliminations
 * without remounting child board tokens or cards.
 */
export function ShakeBox({
  shakeKey,
  triggerKey,
  className,
  children,
}: ShakeBoxProps) {
  const { liteMode } = useSettings();
  const [scope, animate] = useAnimate();
  const activeKey = triggerKey ?? shakeKey ?? 0;

  useEffect(() => {
    if (liteMode || activeKey <= 0 || !scope.current) return;
    void animate(
      scope.current,
      { x: [0, -7, 7, -5, 4, 0] },
      { duration: 0.34, ease: "easeInOut" }
    );
  }, [activeKey, liteMode, animate, scope]);

  return (
    <div ref={scope} className={cn("will-change-transform", className)}>
      {children}
    </div>
  );
}
