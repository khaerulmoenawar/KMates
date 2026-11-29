"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useSettings } from "@/context/settings-context";
import { cn } from "@/lib/utils";

interface TactileDieProps {
  value: number | null;
  rollKey: number;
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
 * and brief face cycling before settling onto the rolled value (GPU transform/opacity only).
 */
export function TactileDie({
  value,
  rollKey,
  size = "md",
  accentColor = "#E5A93C",
}: TactileDieProps) {
  const { liteMode } = useSettings();
  const [tumbleFace, setTumbleFace] = useState<{ key: number; face: number } | null>(null);

  useEffect(() => {
    if (rollKey <= 0 || value === null || liteMode) return;

    const faces = [((value + 2) % 6) + 1, ((value + 4) % 6) + 1, ((value + 1) % 6) + 1, value];
    const timers: number[] = [];

    faces.forEach((f, idx) => {
      timers.push(
        window.setTimeout(() => {
          setTumbleFace({ key: rollKey, face: f });
        }, idx * 72)
      );
    });

    return () => {
      for (const id of timers) window.clearTimeout(id);
    };
  }, [rollKey, value, liteMode]);

  const activeValue =
    tumbleFace && tumbleFace.key === rollKey ? tumbleFace.face : (value ?? 6);
  const pips = PIP_COORDS[activeValue] ?? PIP_COORDS[1];

  return (
    <div className="perspective-1000 shrink-0">
      <motion.div
        key={rollKey}
        initial={
          liteMode
            ? { scale: 0.9, opacity: 0.75 }
            : {
                scale: 0.72,
                y: -18,
                rotateX: -180,
                rotateY: 160,
                rotateZ: -120,
                opacity: 0.7,
              }
        }
        animate={
          liteMode
            ? { scale: 1, opacity: 1 }
            : {
                scale: [0.78, 1.12, 0.95, 1],
                y: [-16, 2, -5, 0],
                rotateX: 0,
                rotateY: 0,
                rotateZ: 0,
                opacity: 1,
              }
        }
        transition={
          liteMode
            ? { duration: 0.08 }
            : {
                duration: 0.42,
                ease: [0.22, 1.15, 0.36, 1],
              }
        }
        className={cn(
          "rounded-2xl bg-[#F5F2EB] border-2 shadow-md flex items-center justify-center select-none will-change-transform",
          size === "sm" ? "w-11 h-11" : "w-14 h-14"
        )}
        style={{ borderColor: accentColor }}
        aria-label={value ? `Dice showing ${value}` : "Dice ready to roll"}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full">
          {pips.map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={activeValue === 1 ? 12 : 9.5}
              fill={activeValue === 1 || activeValue === 6 ? "#C83E3E" : "#18202A"}
            />
          ))}
        </svg>
      </motion.div>
    </div>
  );
}
