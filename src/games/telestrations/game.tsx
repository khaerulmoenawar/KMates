"use client";

import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";
import { motion } from "motion/react";
import {
  Check,
  ChevronRight,
  Eraser,
  Heart,
  Pencil,
  Send,
  ShieldCheck,
  Sparkles,
  Trophy,
  Undo2,
} from "lucide-react";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { CountdownPill } from "@/components/ui/countdown-pill";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import {
  extractCoalescedNormalizedPoints,
  renderCanvasScene,
  type CanvasStroke,
} from "@/lib/engines/canvas";
import { cn } from "@/lib/utils";
import type { GameComponentProps, LiveStrokePoint } from "@/types/game";
import type {
  TelestrationsPrivateState,
  TelestrationsPublicState,
} from "./engine";

const INK_PALETTE = ["#141A22", "#E05252", "#2F6FD6", "#2A9D6B", "#D98A1A", "#8B5A2B"];

function SketchCanvasPreview({
  strokes,
  liteMode,
}: {
  strokes: readonly CanvasStroke[];
  liteMode: boolean;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const draw = () => renderCanvasScene(canvas, strokes, null, liteMode);
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [strokes, liteMode]);

  return (
    <canvas
      ref={ref}
      className="w-full aspect-[4/3] rounded-2xl border border-white/15 bg-[#F7F3EA] shadow-inner block"
    />
  );
}

function SketchPad({
  authorId,
  liteMode,
  isId,
  disabled,
  onSubmit,
}: {
  authorId: string;
  liteMode: boolean;
  isId: boolean;
  disabled: boolean;
  onSubmit: (strokes: CanvasStroke[]) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [strokes, setStrokes] = useState<CanvasStroke[]>([]);
  const [inkColor, setInkColor] = useState(INK_PALETTE[0]);
  const [brushWidth, setBrushWidth] = useState(5);
  const activeStrokeRef = useRef<CanvasStroke | null>(null);
  const strokesRef = useRef<CanvasStroke[]>([]);
  const rafIdRef = useRef<number | null>(null);

  const scheduleRedraw = () => {
    if (rafIdRef.current !== null) return;
    rafIdRef.current = window.requestAnimationFrame(() => {
      rafIdRef.current = null;
      if (canvasRef.current) {
        renderCanvasScene(
          canvasRef.current,
          strokesRef.current,
          activeStrokeRef.current,
          liteMode
        );
      }
    });
  };

  useEffect(() => {
    strokesRef.current = strokes;
    scheduleRedraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes, liteMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const redraw = () => scheduleRedraw();
    redraw();
    const ro = new ResizeObserver(redraw);
    ro.observe(canvas);
    return () => {
      ro.disconnect();
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liteMode]);

  const toNormPoint = (e: PointerEvent<HTMLCanvasElement>): LiveStrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toNormPoint(e);
    activeStrokeRef.current = {
      id: `ts_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      playerId: authorId,
      color: inkColor,
      width: brushWidth,
      points: [pt],
    };
    scheduleRedraw();
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const active = activeStrokeRef.current;
    if (!active) return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const coalesced = extractCoalescedNormalizedPoints(e.nativeEvent, rect);
    let added = false;

    for (let i = 0; i < coalesced.length; i++) {
      const pt = coalesced[i];
      const prev = active.points[active.points.length - 1];
      if (prev && Math.hypot(pt.x - prev.x, pt.y - prev.y) < 0.005) continue;
      if (active.points.length < 180) {
        active.points.push(pt);
        added = true;
      }
    }

    if (added) {
      scheduleRedraw();
    }
  };

  const finishStroke = () => {
    const active = activeStrokeRef.current;
    if (!active) return;
    activeStrokeRef.current = null;
    setStrokes((prev) => [...prev.slice(-38), active]);
  };

  return (
    <div className="space-y-2.5 w-full">
      <div className="relative w-full aspect-[4/3] max-h-[46vh] rounded-2xl overflow-hidden border-2 border-brass/40 bg-[#F7F3EA] shadow-xl">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          className="touch-surface w-full h-full block cursor-crosshair"
        />
      </div>

      {/* Palette + Undo/Clear + Submit */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {INK_PALETTE.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => setInkColor(hex)}
              style={{ backgroundColor: hex }}
              aria-label={`Ink ${hex}`}
              className={cn(
                "w-8 h-8 rounded-full border-2 cursor-pointer transition-transform",
                inkColor === hex
                  ? "border-brass scale-110"
                  : "border-white/20 hover:scale-105"
              )}
            />
          ))}
          <button
            type="button"
            onClick={() => setBrushWidth((w) => (w === 5 ? 9 : 5))}
            className="min-h-[36px] px-2.5 rounded-lg bg-table-elevated border border-white/10 font-mono text-[11px] text-ink-secondary cursor-pointer"
          >
            {brushWidth === 5 ? "M" : "L"}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            disabled={strokes.length === 0}
            onClick={() => setStrokes((prev) => prev.slice(0, -1))}
          >
            <Undo2 className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={strokes.length === 0}
            onClick={() => setStrokes([])}
          >
            <Eraser className="w-4 h-4" />
          </Button>
          <Button
            variant="primary"
            size="md"
            disabled={disabled || strokes.length === 0}
            onClick={() => {
              soundFx.play("voteLock");
              onSubmit(strokes);
            }}
          >
            <Send className="w-4 h-4" />
            {isId ? "Kirim Gambar" : "Send Sketch"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function TelestrationsGame({ session }: GameComponentProps) {
  const { liteMode, locale } = useSettings();
  const isId = locale === "id";
  const state = session.publicState as TelestrationsPublicState | null;
  const myOnlineSecret = session.myPrivateState as TelestrationsPrivateState | null;

  const [unlockedKey, setUnlockedKey] = useState<string | null>(null);
  const [guessText, setGuessText] = useState("");

  if (!state) return null;

  const playerMap = new Map(session.players.map((p) => [p.id, p]));

  if (session.phase === "gameover" && session.outcome) {
    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("telestrations")}
          onReturnToLobby={() => void session.returnToLobby()}
        />
      </div>
    );
  }

  // ====================== GALLERY CAROUSEL REVEAL ======================
  if (session.phase === "gallery" && state.revealedBooks) {
    const book = state.revealedBooks[state.galleryBookIndex] ?? state.revealedBooks[0];
    const owner = playerMap.get(book.ownerId);
    const shownEntries = book.entries.slice(0, state.galleryRevealCount);
    const hasMorePages = state.galleryRevealCount < book.entries.length;
    const voteCounts: Record<string, number> = {};
    for (const votedOwner of Object.values(state.favoriteVotes)) {
      voteCounts[votedOwner] = (voteCounts[votedOwner] ?? 0) + 1;
    }

    return (
      <div className="h-full flex flex-col max-w-3xl mx-auto w-full px-3 sm:px-4 py-3 gap-3">
        {/* Book Switcher Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 shrink-0">
          {state.revealedBooks.map((b, idx) => {
            const p = playerMap.get(b.ownerId);
            const active = idx === state.galleryBookIndex;
            const likes = voteCounts[b.ownerId] ?? 0;
            return (
              <button
                key={b.ownerId}
                type="button"
                onClick={() => {
                  soundFx.play("tap");
                  void session.dispatch({
                    type: "GALLERY_SELECT_BOOK",
                    payload: { bookIndex: idx },
                  });
                }}
                className={cn(
                  "min-h-[40px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer",
                  active
                    ? "bg-brass text-[#12161D] border-brass"
                    : "bg-table-elevated text-ink-secondary border-white/10"
                )}
              >
                <span>{p?.nickname ?? `Book ${idx + 1}`}</span>
                {likes > 0 && (
                  <span className="inline-flex items-center gap-0.5 font-mono text-[10px]">
                    <Heart className="w-3 h-3 text-crimson fill-crimson" />
                    {likes}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Chain Showcase */}
        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-0.5">
          <div className="surface-card rounded-2xl px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {owner && (
                <AvatarBadge avatar={owner.avatar} color={owner.color} size="sm" />
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-mono uppercase text-brass">
                  {isId ? "Buku Sketsa Milik" : "Sketchbook Chain"}
                </p>
                <h2 className="font-display text-base font-bold truncate">
                  {owner?.nickname}
                </h2>
              </div>
            </div>
            <Button
              variant={
                state.favoriteVotes[session.me?.id ?? ""] === book.ownerId
                  ? "primary"
                  : "secondary"
              }
              size="sm"
              onClick={() => {
                soundFx.play("voteLock");
                void session.dispatch({
                  type: "VOTE_FAVORITE",
                  payload: { ownerId: book.ownerId },
                });
              }}
            >
              <Heart className="w-3.5 h-3.5" />
              {isId ? "Favorit" : "Favorite"}
            </Button>
          </div>

          {shownEntries.map((entry, idx) => {
            const author = playerMap.get(entry.authorId);
            return (
              <motion.div
                key={`${book.ownerId}_${idx}`}
                initial={liteMode ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="surface-card rounded-2xl p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between text-xs text-ink-secondary">
                  <div className="flex items-center gap-2">
                    {author && (
                      <AvatarBadge avatar={author.avatar} color={author.color} size="xs" />
                    )}
                    <span className="font-semibold text-ink-primary">
                      {author?.nickname}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] uppercase text-brass">
                    {entry.kind === "prompt"
                      ? isId
                        ? "Kalimat Awal"
                        : "Starting Prompt"
                      : entry.kind === "drawing"
                        ? isId
                          ? "Sketsa"
                          : "Sketch"
                        : isId
                          ? "Tebakan"
                          : "Guess"}
                  </span>
                </div>

                {entry.kind === "prompt" && (
                  <p className="font-display text-xl font-bold text-brass text-center py-2">
                    &ldquo;{isId ? entry.textId : entry.textEn}&rdquo;
                  </p>
                )}

                {entry.kind === "guess" && (
                  <p className="font-display text-lg font-bold text-ink-primary text-center py-2">
                    &ldquo;{entry.text}&rdquo;
                  </p>
                )}

                {entry.kind === "drawing" && (
                  <div className="max-w-md mx-auto">
                    <SketchCanvasPreview strokes={entry.strokes} liteMode={liteMode} />
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Gallery Controls */}
        <div className="shrink-0 surface-card rounded-2xl p-3 flex flex-wrap gap-2">
          <Button
            variant="primary"
            size="lg"
            className="flex-1"
            onClick={() => {
              soundFx.play("cardFlip");
              void session.dispatch({ type: "GALLERY_STEP" });
            }}
          >
            <ChevronRight className="w-4 h-4" />
            {hasMorePages
              ? isId
                ? "Buka Halaman Berikutnya"
                : "Reveal Next Page"
              : isId
                ? "Buku Berikutnya"
                : "Next Sketchbook"}
          </Button>
          {(session.mode === "local" || session.isHost) && (
            <Button
              variant="emerald"
              size="lg"
              onClick={() => {
                soundFx.play("winFanfare");
                void session.dispatch({ type: "FINISH_GALLERY" });
              }}
            >
              <Trophy className="w-4 h-4" />
              {isId ? "Selesai" : "Finish Round"}
            </Button>
          )}
        </div>
      </div>
    );
  }

  // ====================== ACTIVE STEP: LOCAL PASS-THE-DEVICE ======================
  const nextLocalId =
    session.mode === "local"
      ? state.playerOrder.find((id) => !state.submittedPlayerIds.includes(id)) ?? null
      : null;
  const activeLocalPlayer = nextLocalId ? playerMap.get(nextLocalId) : null;
  const stepKey = `${state.step}_${nextLocalId ?? session.me?.id ?? "p"}`;

  if (session.mode === "local" && activeLocalPlayer && unlockedKey !== stepKey) {
    return (
      <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-table-elevated border border-white/10 text-xs text-ink-secondary">
          <ShieldCheck className="w-3.5 h-3.5 text-brass" />
          <span>
            {isId
              ? `Langkah ${state.step + 1} / ${state.totalSteps}`
              : `Step ${state.step + 1} / ${state.totalSteps}`}
          </span>
        </div>
        <AvatarBadge
          avatar={activeLocalPlayer.avatar}
          color={activeLocalPlayer.color}
          size="lg"
          isActiveTurn
        />
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold">
            {isId ? "Berikan perangkat ke" : "Pass the device to"}{" "}
            <span style={{ color: activeLocalPlayer.color }}>
              {activeLocalPlayer.nickname}
            </span>
          </h2>
          <p className="text-sm text-ink-secondary">
            {state.stepKind === "draw"
              ? isId
                ? "Saatnya menggambar diam-diam!"
                : "Time to sketch secretly!"
              : isId
                ? "Lihat gambar sebelumnya lalu ketik tebakanmu!"
                : "Inspect the sketch and type what you think it is!"}
          </p>
        </div>
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          onClick={() => {
            soundFx.play("cardFlip");
            setUnlockedKey(stepKey);
            setGuessText("");
          }}
        >
          {isId
            ? `Saya ${activeLocalPlayer.nickname} — Mulai`
            : `I'm ${activeLocalPlayer.nickname} — Begin`}
        </Button>
      </div>
    );
  }

  const actingId = session.mode === "local" ? nextLocalId : session.me?.id ?? null;
  const activeSecret: TelestrationsPrivateState | null =
    session.mode === "local"
      ? ((actingId ? session.getLocalPrivateState(actingId) : null) as TelestrationsPrivateState | null)
      : myOnlineSecret;

  const alreadySubmitted = Boolean(activeSecret?.alreadySubmitted);
  const promptText = isId
    ? activeSecret?.promptToDrawId ?? activeSecret?.promptToDrawEn
    : activeSecret?.promptToDrawEn;

  const handleGuessSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!guessText.trim() || !actingId) return;
    soundFx.play("voteLock");
    void session.dispatch({
      type: "SUBMIT_STEP",
      payload: { playerId: actingId, guess: guessText.trim() },
    });
    setGuessText("");
    setUnlockedKey(null);
  };

  return (
    <div className="h-full flex flex-col max-w-2xl mx-auto w-full px-3 sm:px-4 py-2.5 gap-2.5">
      {/* Header Progress */}
      <div className="surface-card rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-brass/18 text-brass font-mono text-xs font-bold inline-flex items-center gap-1">
            <Pencil className="w-3.5 h-3.5" />
            {isId
              ? `LANGKAH ${state.step + 1}/${state.totalSteps}`
              : `STEP ${state.step + 1}/${state.totalSteps}`}
          </span>
          <span className="text-xs font-mono text-ink-secondary">
            {state.submittedPlayerIds.length}/{state.playerOrder.length}{" "}
            {isId ? "selesai" : "done"}
          </span>
        </div>
        <CountdownPill endsAt={state.turnEndsAt} />
      </div>

      {/* Main Step Stage */}
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-center gap-3">
        {alreadySubmitted ? (
          <div className="surface-card rounded-3xl p-6 max-w-md w-full text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald/20 text-emerald flex items-center justify-center">
              <Check className="w-6 h-6" />
            </div>
            <h3 className="font-display text-xl font-bold">
              {isId ? "Terkirim! Menunggu Pemain Lain..." : "Submitted! Waiting for Others..."}
            </h3>
            <p className="text-xs text-ink-secondary">
              {state.submittedPlayerIds.length} / {state.playerOrder.length}{" "}
              {isId ? "buku sketsa siap dioper." : "sketchbooks ready to pass."}
            </p>
          </div>
        ) : state.stepKind === "draw" ? (
          <div className="w-full space-y-2.5">
            <div className="surface-card rounded-2xl px-4 py-3 text-center space-y-1">
              <p className="text-[11px] font-mono uppercase text-brass">
                {isId ? "Gambar Kalimat Ini:" : "Sketch This Prompt:"}
              </p>
              <p className="font-display text-lg sm:text-xl font-bold text-ink-primary">
                &ldquo;{promptText ?? "..."}&rdquo;
              </p>
            </div>
            <SketchPad
              key={stepKey}
              authorId={actingId ?? "player"}
              liteMode={liteMode}
              isId={isId}
              disabled={session.isBusy}
              onSubmit={(strokes) => {
                void session.dispatch({
                  type: "SUBMIT_STEP",
                  payload: { playerId: actingId, strokes },
                });
                setUnlockedKey(null);
              }}
            />
          </div>
        ) : (
          <div className="w-full space-y-3">
            <div className="surface-inset rounded-xl px-3.5 py-2 text-xs text-ink-secondary flex items-center justify-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-brass" />
              <span>
                {isId
                  ? "Menurutmu apa yang sedang digambar ini?"
                  : "What on earth is this sketch supposed to be?"}
              </span>
            </div>
            <div className="max-w-lg mx-auto">
              <SketchCanvasPreview
                strokes={activeSecret?.strokesToGuess ?? []}
                liteMode={liteMode}
              />
            </div>
            <form onSubmit={handleGuessSubmit} className="flex gap-2">
              <input
                type="text"
                value={guessText}
                onChange={(e) => setGuessText(e.target.value)}
                maxLength={64}
                placeholder={isId ? "Tulis tebakan lucumu..." : "Type your best guess..."}
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-table-base border border-white/15 text-sm font-medium text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brass"
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={!guessText.trim() || session.isBusy}
              >
                <Send className="w-4 h-4" />
                {isId ? "Kirim" : "Lock"}
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
