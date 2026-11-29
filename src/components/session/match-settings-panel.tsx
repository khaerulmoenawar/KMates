"use client";

import { Clock, Flag, Hash, Target, Trophy } from "lucide-react";
import { useSettings } from "@/context/settings-context";
import { TIMER_PRESETS } from "@/lib/constants";
import { soundFx } from "@/lib/engines/audio";
import { cn } from "@/lib/utils";
import type { GameCatalogEntry, RoomSettings } from "@/types/game";

interface MatchSettingsPanelProps {
  game: GameCatalogEntry;
  settings: RoomSettings;
  editable: boolean;
  onChange: (patch: Partial<RoomSettings>) => void;
  showTimer?: boolean;
}

export function MatchSettingsPanel({
  game,
  settings,
  editable,
  onChange,
  showTimer = true,
}: MatchSettingsPanelProps) {
  const { locale } = useSettings();
  const isId = locale === "id";
  const schema = game.matchSettings;

  const isBoardBestOf = schema.kind === "best_of";
  const roundPresets = schema.roundPresets ?? [3, 5, 7, 10];
  const scorePresets = schema.scorePresets ?? [5, 8, 10, 15];
  const bestOfPresets = schema.bestOfPresets ?? [1, 3];

  return (
    <div className="space-y-3">
      {/* Match Format / Round Count Controls */}
      <div className="surface-inset rounded-2xl p-3.5 space-y-3">
        {isBoardBestOf ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink-secondary">
              <Trophy className="w-4 h-4 text-brass" />
              <span>{isId ? "Format Pertandingan" : "Match Format"}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {bestOfPresets.map((bo) => {
                const selected = settings.bestOf === bo;
                return (
                  <button
                    key={bo}
                    type="button"
                    disabled={!editable}
                    onClick={() => {
                      soundFx.play("tap");
                      onChange({ winCondition: "best_of", bestOf: bo });
                    }}
                    className={cn(
                      "min-h-[40px] px-3.5 rounded-xl text-xs font-mono font-bold transition-colors cursor-pointer disabled:cursor-default",
                      selected
                        ? "bg-brass text-[#12161D]"
                        : "bg-table-elevated text-ink-secondary hover:text-ink-primary border border-white/8"
                    )}
                  >
                    Best of {bo}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            {/* Win Condition Toggle: Fixed Rounds vs Target Score */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-ink-secondary">
                <Flag className="w-4 h-4 text-brass" />
                <span>{isId ? "Kondisi Menang" : "Win Condition"}</span>
              </div>
              <div className="flex rounded-xl bg-table-base p-1 border border-white/8">
                <button
                  type="button"
                  disabled={!editable}
                  onClick={() => {
                    soundFx.play("tap");
                    onChange({ winCondition: "fixed_rounds" });
                  }}
                  className={cn(
                    "min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:cursor-default inline-flex items-center gap-1.5",
                    settings.winCondition === "fixed_rounds"
                      ? "bg-brass text-[#12161D]"
                      : "text-ink-secondary hover:text-ink-primary"
                  )}
                >
                  <Hash className="w-3.5 h-3.5" />
                  {isId ? "Jumlah Ronde" : "Fixed Rounds"}
                </button>
                <button
                  type="button"
                  disabled={!editable}
                  onClick={() => {
                    soundFx.play("tap");
                    onChange({ winCondition: "target_score" });
                  }}
                  className={cn(
                    "min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:cursor-default inline-flex items-center gap-1.5",
                    settings.winCondition === "target_score"
                      ? "bg-brass text-[#12161D]"
                      : "text-ink-secondary hover:text-ink-primary"
                  )}
                >
                  <Target className="w-3.5 h-3.5" />
                  {isId ? "Target Poin" : "Target Score"}
                </button>
              </div>
            </div>

            {/* Round Presets + Custom Input OR Target Score Presets + Custom Input */}
            {settings.winCondition === "fixed_rounds" ? (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <span className="text-xs text-ink-secondary">
                  {isId ? "Jumlah Ronde" : "Rounds to Play"}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {roundPresets.map((n) => {
                    const active = settings.roundCount === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        disabled={!editable}
                        onClick={() => {
                          soundFx.play("tap");
                          onChange({ roundCount: n });
                        }}
                        className={cn(
                          "min-h-[38px] min-w-[44px] px-2.5 rounded-xl text-xs font-mono font-bold transition-colors cursor-pointer disabled:cursor-default",
                          active
                            ? "bg-brass text-[#12161D]"
                            : "bg-table-elevated text-ink-secondary hover:text-ink-primary border border-white/8"
                        )}
                      >
                        {n}
                      </button>
                    );
                  })}
                  <input
                    type="number"
                    min={1}
                    max={20}
                    disabled={!editable}
                    aria-label={isId ? "Jumlah ronde kustom" : "Custom round count"}
                    value={settings.roundCount}
                    onChange={(e) => {
                      const val = Math.max(1, Math.min(20, Number(e.target.value) || 1));
                      onChange({ roundCount: val });
                    }}
                    className="w-16 min-h-[38px] px-2 rounded-xl bg-table-base border border-white/14 font-mono text-xs font-bold text-center text-ink-primary focus:outline-none focus:border-brass disabled:opacity-60"
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <span className="text-xs text-ink-secondary">
                  {isId ? "Poin untuk Menang" : "Points to Win"}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {scorePresets.map((pts) => {
                    const active = settings.targetScore === pts;
                    return (
                      <button
                        key={pts}
                        type="button"
                        disabled={!editable}
                        onClick={() => {
                          soundFx.play("tap");
                          onChange({ targetScore: pts });
                        }}
                        className={cn(
                          "min-h-[38px] min-w-[44px] px-2.5 rounded-xl text-xs font-mono font-bold transition-colors cursor-pointer disabled:cursor-default",
                          active
                            ? "bg-brass text-[#12161D]"
                            : "bg-table-elevated text-ink-secondary hover:text-ink-primary border border-white/8"
                        )}
                      >
                        {pts}
                      </button>
                    );
                  })}
                  <input
                    type="number"
                    min={2}
                    max={50}
                    disabled={!editable}
                    aria-label={isId ? "Target poin kustom" : "Custom target score"}
                    value={settings.targetScore}
                    onChange={(e) => {
                      const val = Math.max(2, Math.min(50, Number(e.target.value) || 5));
                      onChange({ targetScore: val });
                    }}
                    className="w-16 min-h-[38px] px-2 rounded-xl bg-table-base border border-white/14 font-mono text-xs font-bold text-center text-ink-primary focus:outline-none focus:border-brass disabled:opacity-60"
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Turn / Thinking Timer Row */}
      {showTimer && (
        <div className="surface-inset rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink-secondary">
            <Clock className="w-4 h-4 text-brass" />
            <span>
              {isBoardBestOf
                ? isId
                  ? "Timer Berpikir per Giliran"
                  : "Per-Turn Thinking Timer"
                : isId
                  ? "Timer Giliran / Ronde"
                  : "Turn / Round Timer"}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {TIMER_PRESETS.map((preset) => {
              const selected = settings.roundTimerSeconds === preset.seconds;
              return (
                <button
                  key={preset.label}
                  type="button"
                  disabled={!editable}
                  onClick={() => {
                    soundFx.play("tap");
                    onChange({ roundTimerSeconds: preset.seconds });
                  }}
                  className={cn(
                    "min-h-[38px] min-w-[44px] px-3 rounded-xl text-xs font-mono font-semibold transition-colors cursor-pointer disabled:cursor-default",
                    selected
                      ? "bg-brass text-[#12161D]"
                      : "bg-table-elevated text-ink-secondary hover:text-ink-primary border border-white/8"
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
