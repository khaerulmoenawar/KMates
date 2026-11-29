"use client";

import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { Eye, EyeOff, Hand, ShieldCheck } from "lucide-react";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import type { Player } from "@/types/game";

interface PrivacyShieldProps {
  player: Player;
  subtitle?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  /** Rendered ONLY while the player is actively holding down the reveal card */
  renderSecret: () => ReactNode;
}

/**
 * Full-screen Local Pass-and-Play Privacy Shield.
 * Guarantees shoulder-surf protection: secret content is mounted ONLY while
 * the player actively holds down the card and flips immediately face-down on release.
 */
export function PrivacyShield({
  player,
  subtitle = "Make sure nobody else is peeking at the screen.",
  confirmLabel = "Got It — Hide & Pass",
  onConfirm,
  renderSecret,
}: PrivacyShieldProps) {
  const { liteMode } = useSettings();
  const [isHolding, setIsHolding] = useState(false);
  const [hasPeeked, setHasPeeked] = useState(false);

  const startHold = () => {
    if (!isHolding) {
      soundFx.play("cardFlip");
    }
    setIsHolding(true);
    setHasPeeked(true);
  };

  const endHold = () => {
    setIsHolding(false);
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-between px-4 py-5 sm:py-8 max-w-md mx-auto">
      {/* Top Recipient Banner */}
      <div className="text-center space-y-2.5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-table-elevated border border-white/10 text-xs font-medium text-ink-secondary">
          <ShieldCheck className="w-3.5 h-3.5 text-brass" />
          <span>Private Hand-off</span>
        </div>
        <div className="flex flex-col items-center gap-2">
          <AvatarBadge avatar={player.avatar} color={player.color} size="lg" />
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink-primary">
            Pass the device to{" "}
            <span style={{ color: player.color }}>{player.nickname}</span>
          </h2>
          <p className="text-sm text-ink-secondary max-w-xs">{subtitle}</p>
        </div>
      </div>

      {/* Center Hold-to-Reveal 3D Card */}
      <div className="w-full my-5 perspective-1000">
        <div
          role="button"
          tabIndex={0}
          aria-label="Hold to reveal secret card"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            startHold();
          }}
          onPointerUp={endHold}
          onPointerCancel={endHold}
          onPointerLeave={endHold}
          onKeyDown={(e) => {
            if (e.key === " " || e.key === "Enter") {
              e.preventDefault();
              startHold();
            }
          }}
          onKeyUp={(e) => {
            if (e.key === " " || e.key === "Enter") {
              e.preventDefault();
              endHold();
            }
          }}
          onContextMenu={(e) => e.preventDefault()}
          className="touch-surface relative w-full min-h-[250px] sm:min-h-[280px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brass rounded-3xl"
        >
          <motion.div
            animate={{ rotateY: isHolding ? 180 : 0 }}
            transition={
              liteMode
                ? { duration: 0.08 }
                : { type: "spring", stiffness: 280, damping: 24 }
            }
            className="preserve-3d relative w-full min-h-[250px] sm:min-h-[280px]"
          >
            {/* Card Back (Face Down) */}
            <div className="backface-hidden surface-card absolute inset-0 rounded-3xl p-6 flex flex-col items-center justify-center text-center gap-4">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center border border-white/12"
                style={{ backgroundColor: `${player.color}20`, color: player.color }}
              >
                <Hand className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <p className="font-display text-xl font-bold text-ink-primary">
                  Hold to Reveal
                </p>
                <p className="text-xs text-ink-secondary max-w-[230px]">
                  Press and hold anywhere on this card. Release to hide instantly.
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-mono text-ink-muted">
                <EyeOff className="w-3.5 h-3.5" />
                <span>HIDDEN</span>
              </div>
            </div>

            {/* Card Front (Face Up — Secret Rendered ONLY While Holding) */}
            <div
              className="backface-hidden rotate-y-180 absolute inset-0 rounded-3xl p-6 flex flex-col items-center justify-center text-center border-2"
              style={{
                backgroundColor: "#161E28",
                borderColor: player.color,
              }}
            >
              {isHolding ? (
                <div className="w-full space-y-3">
                  <div className="inline-flex items-center gap-1.5 text-xs font-mono text-brass">
                    <Eye className="w-3.5 h-3.5" />
                    <span>KEEP HOLDING TO VIEW</span>
                  </div>
                  {renderSecret()}
                </div>
              ) : null}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Bottom Thumb-Reachable Confirm Action */}
      <div className="w-full space-y-2 pb-1">
        <Button
          variant={hasPeeked ? "primary" : "secondary"}
          size="lg"
          disabled={!hasPeeked}
          onClick={() => {
            setIsHolding(false);
            setHasPeeked(false);
            onConfirm();
          }}
          className="w-full"
        >
          {hasPeeked ? confirmLabel : "Hold the Card Above to Peek First"}
        </Button>
      </div>
    </div>
  );
}
