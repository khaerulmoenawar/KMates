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
import {
  detectDeviceLocale,
  translate,
  type LanguagePreference,
  type Locale,
} from "@/lib/i18n";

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
  // Bilingual EN / ID with automatic device detection
  locale: Locale;
  deviceLocale: Locale;
  languagePreference: LanguagePreference;
  setLanguagePreference: (pref: LanguagePreference) => void;
  toggleLocale: () => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

const MUTE_KEY = "kmates_sound_muted_v1";
const LITE_KEY = "kmates_lite_pref_v1";
const LANG_KEY = "kmates_lang_pref_v1";

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [soundMuted, setSoundMuted] = useState(false);
  const [liteModePreference, setLiteModePreferenceState] =
    useState<LiteModePreference>("auto");
  const [languagePreference, setLanguagePreferenceState] =
    useState<LanguagePreference>("auto");
  const [deviceLocale, setDeviceLocale] = useState<Locale>("en");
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

    // Hydrate browser preferences, language, & hardware asynchronously after mount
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
        const savedLang = window.localStorage.getItem(
          LANG_KEY
        ) as LanguagePreference | null;
        if (savedLang === "auto" || savedLang === "en" || savedLang === "id") {
          setLanguagePreferenceState(savedLang);
        }
      } catch {
        // Ignore storage errors
      }

      setDeviceLocale(detectDeviceLocale());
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

  const locale: Locale = useMemo(() => {
    if (languagePreference === "en" || languagePreference === "id") {
      return languagePreference;
    }
    return deviceLocale;
  }, [languagePreference, deviceLocale]);

  useEffect(() => {
    document.documentElement.dataset.liteMode = liteMode ? "true" : "false";
    document.documentElement.lang = locale;
  }, [liteMode, locale]);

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

  const setLanguagePreference = useCallback((pref: LanguagePreference) => {
    setLanguagePreferenceState(pref);
    try {
      window.localStorage.setItem(LANG_KEY, pref);
    } catch {
      // Ignore
    }
  }, []);

  const toggleLocale = useCallback(() => {
    const next: Locale = locale === "id" ? "en" : "id";
    setLanguagePreference(next);
    soundFx.play("tap");
  }, [locale, setLanguagePreference]);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) =>
      translate(locale, key, vars),
    [locale]
  );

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
      locale,
      deviceLocale,
      languagePreference,
      setLanguagePreference,
      toggleLocale,
      t,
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
      locale,
      deviceLocale,
      languagePreference,
      setLanguagePreference,
      toggleLocale,
      t,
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
