"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { soundFx } from "@/lib/engines/audio";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "emerald";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  silent?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-brass text-[#12161D] hover:bg-brass-bright active:scale-[0.98] font-semibold shadow-sm",
  secondary:
    "bg-table-elevated text-ink-primary border border-white/10 hover:bg-table-hover active:scale-[0.98] font-medium",
  ghost:
    "bg-transparent text-ink-secondary hover:text-ink-primary hover:bg-white/5 active:scale-[0.98] font-medium",
  danger:
    "bg-crimson text-white hover:bg-[#ea6464] active:scale-[0.98] font-semibold",
  emerald:
    "bg-emerald text-[#0b1712] hover:bg-[#49c68d] active:scale-[0.98] font-semibold",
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
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={(e) => {
        if (!silent && !disabled) {
          soundFx.play("tap");
        }
        onClick?.(e);
      }}
      className={cn(
        "inline-flex items-center justify-center gap-2 transition-[transform,opacity,background-color] duration-150 select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass disabled:opacity-45 disabled:pointer-events-none",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
