import type { Transition } from "motion/react";

/**
 * Instant, crisp physical spring for button presses, card picks, chip taps, and dice triggers.
 */
export const tactileSpring: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 28,
  mass: 0.8,
};

/**
 * Responsive bouncy spring for tile-by-tile board piece hops and landing squash-and-stretch.
 */
export const boardStepSpring: Transition = {
  type: "spring",
  stiffness: 340,
  damping: 24,
};

/**
 * Silk-smooth custom cubic-bezier easing for screen transitions, drawer slides, and 3D card flips.
 */
export const fluidEase = [0.22, 1, 0.36, 1] as const;

export const LITE_TRANSITION: Transition = {
  duration: 0.08,
  ease: "easeOut",
};

export function getMotionTransition(
  liteMode: boolean,
  preset: Transition = tactileSpring
): Transition {
  return liteMode ? LITE_TRANSITION : preset;
}

export function cardFlipTransition(liteMode: boolean): Transition {
  return liteMode
    ? LITE_TRANSITION
    : {
        duration: 0.42,
        ease: fluidEase,
      };
}

export function drawerTransition(liteMode: boolean): Transition {
  return liteMode
    ? LITE_TRANSITION
    : {
        duration: 0.24,
        ease: fluidEase,
      };
}

export function phaseTransition(liteMode: boolean): Transition {
  return liteMode
    ? LITE_TRANSITION
    : {
        duration: 0.22,
        ease: fluidEase,
      };
}

export function layoutPositionTransition(liteMode: boolean): Transition {
  return liteMode ? LITE_TRANSITION : tactileSpring;
}
