"use client";

import { Cpu, Gauge, Volume2, VolumeX } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useSettings, type LiteModePreference } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import { cn } from "@/lib/utils";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

const LITE_OPTIONS: Array<{ value: LiteModePreference; label: string; desc: string }> = [
  {
    value: "auto",
    label: "Auto",
    desc: "Adapts automatically to reduced-motion & device hardware.",
  },
  {
    value: "off",
    label: "Full Quality",
    desc: "Rich tabletop depth, spring physics, confetti & 2× canvas.",
  },
  {
    value: "on",
    label: "Lite Mode",
    desc: "Snappy zero-lag visuals, 1× canvas DPR & minimal motion.",
  },
];

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const {
    soundMuted,
    toggleMute,
    liteMode,
    liteModePreference,
    setLiteModePreference,
    hardwareSummary,
  } = useSettings();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Tabletop Settings"
      subtitle="Audio, visual fidelity, and mobile performance controls"
    >
      <div className="space-y-6">
        {/* Audio Section */}
        <div className="surface-inset rounded-2xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-table-elevated flex items-center justify-center text-brass shrink-0">
              {soundMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </div>
            <div>
              <p className="text-sm font-semibold text-ink-primary">Tabletop Sound Effects</p>
              <p className="text-xs text-ink-secondary mt-0.5">
                Card flips, dice rattles, turn alerts, and timer ticks.
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={!soundMuted}
            onClick={toggleMute}
            className={cn(
              "min-h-[44px] min-w-[76px] px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer",
              soundMuted
                ? "bg-table-elevated text-ink-secondary border border-white/10"
                : "bg-emerald text-[#0b1712]"
            )}
          >
            {soundMuted ? "Muted" : "On"}
          </button>
        </div>

        {/* Lite Mode Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-brass" />
              <h3 className="text-sm font-semibold text-ink-primary">
                Visual Performance Mode
              </h3>
            </div>
            <span
              className={cn(
                "text-[11px] font-mono px-2.5 py-1 rounded-lg border",
                liteMode
                  ? "bg-amber-500/10 text-brass border-brass/30"
                  : "bg-emerald/10 text-emerald border-emerald/30"
              )}
            >
              {liteMode ? "LITE ACTIVE" : "FULL QUALITY"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {LITE_OPTIONS.map((opt) => {
              const selected = liteModePreference === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    soundFx.play("tap");
                    setLiteModePreference(opt.value);
                  }}
                  className={cn(
                    "min-h-[44px] text-left p-3 rounded-xl border transition-colors cursor-pointer",
                    selected
                      ? "bg-brass/15 border-brass text-ink-primary"
                      : "bg-table-elevated/60 border-white/8 text-ink-secondary hover:bg-table-elevated"
                  )}
                >
                  <p className="text-sm font-semibold text-ink-primary">{opt.label}</p>
                  <p className="text-[11px] text-ink-secondary mt-1 leading-snug">
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5 rounded-xl bg-table-elevated/50 px-3.5 py-2.5 text-xs text-ink-secondary border border-white/6">
            <Cpu className="w-4 h-4 text-ink-muted shrink-0" />
            <span>{hardwareSummary}</span>
          </div>
        </div>
      </div>
    </Modal>
  );
}
