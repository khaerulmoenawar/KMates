"use client";

import { useEffect, useRef, useState } from "react";
import { soundFx } from "./audio";

interface UseTurnTimerOptions {
  /** Absolute epoch ms when the turn ends, or null/0 when untimed */
  endsAt: number | null | undefined;
  /** Optional callback triggered once when timer reaches 0 */
  onExpire?: () => void;
  /** Play subtle tick SFX during the last 10 seconds */
  tickSound?: boolean;
}

export function useTurnTimer({
  endsAt,
  onExpire,
  tickSound = true,
}: UseTurnTimerOptions): {
  remainingSeconds: number | null;
  isUrgent: boolean;
  /** True during the final 5 seconds for visual countdown pulse feedback */
  isCritical: boolean;
  isExpired: boolean;
} {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const expiredForDeadlineRef = useRef<number | null>(null);
  const lastTickSecondRef = useRef<number | null>(null);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    if (!endsAt) {
      lastTickSecondRef.current = null;
      return;
    }

    const tick = () => {
      const currentNow = Date.now();
      setNowMs(currentNow);
      const secs = Math.max(0, Math.ceil((endsAt - currentNow) / 1000));

      if (tickSound && secs > 0 && secs <= 10 && lastTickSecondRef.current !== secs) {
        lastTickSecondRef.current = secs;
        soundFx.play("timerTick");
      }

      if (secs === 0 && expiredForDeadlineRef.current !== endsAt) {
        expiredForDeadlineRef.current = endsAt;
        onExpireRef.current?.();
      }
    };

    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [endsAt, tickSound]);

  const remainingSeconds = endsAt
    ? Math.max(0, Math.ceil((endsAt - nowMs) / 1000))
    : null;

  return {
    remainingSeconds,
    isUrgent: remainingSeconds !== null && remainingSeconds > 0 && remainingSeconds <= 10,
    isCritical: remainingSeconds !== null && remainingSeconds > 0 && remainingSeconds <= 5,
    isExpired: remainingSeconds === 0,
  };
}
