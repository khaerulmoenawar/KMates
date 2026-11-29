"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { motion } from "motion/react";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { tactileSpring } from "@/lib/motion";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "emerald";
type ButtonSize = "sm" | "md" | "lg";

type NativeButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "onAnimationStart" | "onDrag" | "onDragEnd" | "onDragStart"
>;

interface ButtonProps extends NativeButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  silent?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-brass text-[#0D0F14] hover:bg-brass-bright font-semibold shadow-sm",
  secondary:
    "bg-table-elevated text-ink-primary border border-white/10 hover:bg-table-hover font-medium",
  ghost:
    "bg-transparent text-ink-secondary hover:text-ink-primary hover:bg-white/6 font-medium",
  danger:
    "bg-crimson text-white hover:bg-[#ea6464] font-semibold",
  emerald:
    "bg-emerald text-[#091510] hover:bg-[#49c68d] font-semibold",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[44px] min-w-[44px] px-3.5 text-sm rounded-xl",
  md: "min-h-[46px] min-w-[44px] px-5 text-sm rounded-xl",
  lg: "min-h-[52px] min-w-[44px] px-6 text-base rounded-2xl",
};

export function Button({
  variant = "primary",
  size = "md",
  silent = false,
  className,
  onClick,
  disabled,
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  const { liteMode } = useSettings();

  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileTap={liteMode || disabled ? undefined : { scale: 0.965 }}
      transition={tactileSpring}
      onClick={(e) => {
        if (!silent && !disabled) {
          soundFx.play("tap");
        }
        onClick?.(e);
      }}
      className={cn(
        "inline-flex items-center justify-center gap-2 transition-colors duration-150 select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass disabled:opacity-45 disabled:pointer-events-none will-change-transform",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
