"use client";

import { useEffect, useRef, useState } from "react";
import type { Transition } from "motion/react";
import {
  boardStepSpring,
  fluidEase,
  getMotionTransition,
  tactileSpring,
} from "@/lib/motion";

export { boardStepSpring, fluidEase, tactileSpring };

export const SPRING_TACTILE: Transition = tactileSpring;
export const SPRING_HOP: Transition = boardStepSpring;
export const SPRING_FLIP: Transition = {
  duration: 0.42,
  ease: fluidEase,
};

export function getSpring(
  liteMode: boolean,
  fallback: Transition = tactileSpring
): Transition {
  return getMotionTransition(liteMode, fallback);
}

export interface HopStep {
  square: number;
  kind: "hop" | "slide" | "bounce";
}

/**
 * Animates a board piece tile-by-tile along a sequence of squares (e.g. dice hops + snake/ladder slide)
 * using purely timer-scheduled discrete coordinate transitions so motion/react springs smoothly through every tile!
 */
export function useTileByTileStep<TValue>(
  targetValue: TValue,
  stepPath: readonly TValue[] | null,
  seqKey: string | number,
  liteMode: boolean,
  onStep?: (stepIndex: number, value: TValue) => void
): { displayValue: TValue; isAnimating: boolean; stepIndex: number } {
  const [animState, setAnimState] = useState<{
    key: string | number;
    value: TValue;
    index: number;
    active: boolean;
  } | null>(null);

  const onStepRef = useRef(onStep);
  useEffect(() => {
    onStepRef.current = onStep;
  }, [onStep]);

  useEffect(() => {
    if (!stepPath || stepPath.length <= 1) return;

    const stepMs = liteMode ? 48 : 135;
    const timers: number[] = [];

    stepPath.forEach((val, idx) => {
      const delay = idx * stepMs;
      const timerId = window.setTimeout(() => {
        const isLast = idx === stepPath.length - 1;
        setAnimState({
          key: seqKey,
          value: val,
          index: idx,
          active: !isLast,
        });
        onStepRef.current?.(idx, val);
      }, delay);
      timers.push(timerId);
    });

    return () => {
      for (const id of timers) window.clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seqKey, liteMode]);

  if (animState && animState.key === seqKey) {
    return {
      displayValue: animState.value,
      isAnimating: animState.active,
      stepIndex: animState.index,
    };
  }

  return {
    displayValue: targetValue,
    isAnimating: false,
    stepIndex: 0,
  };
}

/**
 * Smoothly animates an integer score counter from `from` to `to` for Round Recap screens.
 */
export function useAnimatedCounter(
  from: number,
  to: number,
  liteMode: boolean
): number {
  const [shown, setShown] = useState(from);

  useEffect(() => {
    if (liteMode || from === to) {
      const raf = window.requestAnimationFrame(() => setShown(to));
      return () => window.cancelAnimationFrame(raf);
    }

    const duration = 520;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(from + (to - from) * eased));
      if (t < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [from, to, liteMode]);

  return shown;
}
