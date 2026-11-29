"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { MotionConfig } from "motion/react";
import { soundFx } from "@/lib/engines/audio";

export type LiteModePreference = "auto" | "on" | "off";

interface SettingsContextValue {
  soundMuted: boolean;
  toggleMute: () => void;
  liteMode: boolean;
  liteModePreference: LiteModePreference;
  setLiteModePreference: (pref: LiteModePreference) => void;
  toggleLiteMode: () => void;
  prefersReducedMotion: boolean;
  isLowSpecDevice: boolean;
  hardwareSummary: string;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

const MUTE_KEY = "kmates_sound_muted_v1";
const LITE_KEY = "kmates_lite_pref_v1";

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [soundMuted, setSoundMuted] = useState(false);
  const [liteModePreference, setLiteModePreferenceState] =
    useState<LiteModePreference>("auto");
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isLowSpecDevice, setIsLowSpecDevice] = useState(false);
  const [hardwareSummary, setHardwareSummary] = useState(
    "Full-quality tabletop graphics active"
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMediaChange = (e: MediaQueryListEvent) =>
      setPrefersReducedMotion(e.matches);
    media.addEventListener("change", onMediaChange);

    // Hydrate browser preferences & hardware capabilities asynchronously after mount
    // to preserve clean SSR hydration without cascading synchronous effect renders.
    const rafId = window.requestAnimationFrame(() => {
      try {
        const savedMute = window.localStorage.getItem(MUTE_KEY);
        if (savedMute === "true") {
          setSoundMuted(true);
          soundFx.setMuted(true);
        }
        const savedLite = window.localStorage.getItem(
          LITE_KEY
        ) as LiteModePreference | null;
        if (savedLite === "auto" || savedLite === "on" || savedLite === "off") {
          setLiteModePreferenceState(savedLite);
        }
      } catch {
        // Ignore storage errors
      }

      setPrefersReducedMotion(media.matches);
      const nav = navigator as Navigator & { deviceMemory?: number };
      const cores =
        typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : 8;
      const mem = typeof nav.deviceMemory === "number" ? nav.deviceMemory : 8;
      const lowSpec = cores <= 4 || mem <= 4;
      setIsLowSpecDevice(lowSpec);

      if (media.matches) {
        setHardwareSummary("System prefers reduced motion — animations simplified");
      } else if (lowSpec) {
        setHardwareSummary(
          `Compact hardware detected (${cores} cores${nav.deviceMemory ? `, ${mem}GB RAM` : ""}) — Lite Mode suggested`
        );
      } else {
        setHardwareSummary(`Full-quality tabletop graphics (${cores} cores detected)`);
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      media.removeEventListener("change", onMediaChange);
    };
  }, []);

  const liteMode = useMemo(() => {
    if (liteModePreference === "on") return true;
    if (liteModePreference === "off") return false;
    return prefersReducedMotion || isLowSpecDevice;
  }, [liteModePreference, prefersReducedMotion, isLowSpecDevice]);

  useEffect(() => {
    document.documentElement.dataset.liteMode = liteMode ? "true" : "false";
  }, [liteMode]);

  const toggleMute = useCallback(() => {
    setSoundMuted((prev) => {
      const next = !prev;
      soundFx.setMuted(next);
      try {
        window.localStorage.setItem(MUTE_KEY, String(next));
      } catch {
        // Ignore
      }
      if (!next) {
        soundFx.play("tap");
      }
      return next;
    });
  }, []);

  const setLiteModePreference = useCallback((pref: LiteModePreference) => {
    setLiteModePreferenceState(pref);
    try {
      window.localStorage.setItem(LITE_KEY, pref);
    } catch {
      // Ignore
    }
  }, []);

  const toggleLiteMode = useCallback(() => {
    setLiteModePreference(liteMode ? "off" : "on");
  }, [liteMode, setLiteModePreference]);

  const value = useMemo<SettingsContextValue>(
    () => ({
      soundMuted,
      toggleMute,
      liteMode,
      liteModePreference,
      setLiteModePreference,
      toggleLiteMode,
      prefersReducedMotion,
      isLowSpecDevice,
      hardwareSummary,
    }),
    [
      soundMuted,
      toggleMute,
      liteMode,
      liteModePreference,
      setLiteModePreference,
      toggleLiteMode,
      prefersReducedMotion,
      isLowSpecDevice,
      hardwareSummary,
    ]
  );

  return (
    <SettingsContext.Provider value={value}>
      <MotionConfig
        reducedMotion={liteMode || prefersReducedMotion ? "always" : "user"}
      >
        {children}
      </MotionConfig>
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useSettings must be used inside SettingsProvider");
  }
  return ctx;
}
