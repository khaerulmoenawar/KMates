"use client";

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

export function TactileDie({
  value,
  rollKey,
  size = "md",
  accentColor = "#E5A93C",
}: TactileDieProps) {
  const { liteMode } = useSettings();
  const pips = PIP_COORDS[value ?? 6] ?? PIP_COORDS[1];

  return (
    <motion.div
      key={rollKey}
      initial={liteMode ? { opacity: 0.8 } : { scale: 0.72, rotate: -140, opacity: 0.6 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={
        liteMode
          ? { duration: 0.08 }
          : { type: "spring", stiffness: 360, damping: 20 }
      }
      className={cn(
        "rounded-2xl bg-[#F5F2EB] border-2 shadow-md flex items-center justify-center shrink-0 select-none",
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
            r={value === 1 ? 12 : 9.5}
            fill={value === 1 || value === 6 ? "#C83E3E" : "#18202A"}
          />
        ))}
      </svg>
    </motion.div>
  );
}
