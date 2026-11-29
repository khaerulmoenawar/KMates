"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useSettings } from "@/context/settings-context";
import { fluidEase, LITE_TRANSITION } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface TactileDieProps {
  value: number | null;
  rollKey: number;
  /** True while an online roll request is in flight — immediately tumbles the die optimistically! */
  optimisticRolling?: boolean;
  size?: "sm" | "md";
  accentColor?: string;
}

const PIP_COORDS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

/**
 * Tactile 3D-tumbling die with natural multi-axis spin, vertical bounce arc,
 * instant optimistic spin during online network roundtrips, and brief face cycling before settling.
 */
export function TactileDie({
  value,
  rollKey,
  optimisticRolling = false,
  size = "md",
  accentColor = "#F59E0B",
}: TactileDieProps) {
  const { liteMode } = useSettings();
  const [tumbleFace, setTumbleFace] = useState<{ key: number; face: number } | null>(null);
  const [optimisticTick, setOptimisticTick] = useState(1);

  useEffect(() => {
    if (!optimisticRolling || liteMode) return;
    const interval = window.setInterval(() => {
      setOptimisticTick((prev) => (prev % 6) + 1);
    }, 85);
    return () => window.clearInterval(interval);
  }, [optimisticRolling, liteMode]);

  useEffect(() => {
    if (rollKey <= 0 || value === null || liteMode) return;

    const faces = [((value + 2) % 6) + 1, ((value + 4) % 6) + 1, ((value + 1) % 6) + 1, value];
    const timers: number[] = [];

    faces.forEach((f, idx) => {
      timers.push(
        window.setTimeout(() => {
          setTumbleFace({ key: rollKey, face: f });
        }, idx * 68)
      );
    });

    return () => {
      for (const id of timers) window.clearTimeout(id);
    };
  }, [rollKey, value, liteMode]);

  const activeValue = optimisticRolling
    ? optimisticTick
    : tumbleFace && tumbleFace.key === rollKey
      ? tumbleFace.face
      : (value ?? 6);
  const pips = PIP_COORDS[activeValue] ?? PIP_COORDS[1];

  return (
    <div className="perspective-1000 shrink-0">
      <motion.div
        key={optimisticRolling ? "optimistic-spin" : rollKey}
        initial={
          liteMode
            ? { scale: 0.92, opacity: 0.8 }
            : optimisticRolling
              ? { scale: 0.9, rotateZ: 0 }
              : {
                  scale: 0.74,
                  y: -18,
                  rotateX: -180,
                  rotateY: 160,
                  rotateZ: -120,
                  opacity: 0.75,
                }
        }
        animate={
          liteMode
            ? { scale: 1, opacity: 1 }
            : optimisticRolling
              ? {
                  scale: [0.92, 1.06, 0.94],
                  y: [-4, -12, -4],
                  rotateZ: [0, 180, 360],
                  opacity: 1,
                }
              : {
                  scale: [0.8, 1.12, 0.96, 1],
                  y: [-16, 2, -5, 0],
                  rotateX: 0,
                  rotateY: 0,
                  rotateZ: 0,
                  opacity: 1,
                }
        }
        transition={
          liteMode
            ? LITE_TRANSITION
            : optimisticRolling
              ? {
                  duration: 0.48,
                  repeat: Infinity,
                  ease: "linear",
                }
              : {
                  duration: 0.42,
                  ease: fluidEase,
                }
        }
        className={cn(
          "rounded-2xl bg-[#F5F2EB] border-2 shadow-md flex items-center justify-center select-none will-change-transform",
          size === "sm" ? "w-11 h-11" : "w-14 h-14"
        )}
        style={{ borderColor: accentColor }}
        aria-label={
          optimisticRolling
            ? "Rolling dice..."
            : value
              ? `Dice showing ${value}`
              : "Dice ready to roll"
        }
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          {pips.map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={activeValue === 1 ? 12 : 9.5}
              fill={activeValue === 1 || activeValue === 6 ? "#C83E3E" : "#151821"}
            />
          ))}
        </svg>
      </motion.div>
    </div>
  );
}
