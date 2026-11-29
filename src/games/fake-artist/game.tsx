"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { motion } from "motion/react";
import {
  Check,
  Download,
  Eye,
  EyeOff,
  Paintbrush,
  RotateCcw,
  Send,
  SkipForward,
  Sparkles,
  Vote,
} from "lucide-react";
import { PrivacyShield } from "@/components/session/privacy-shield";
import { ScoreboardOverlay } from "@/components/session/scoreboard-overlay";
import { AvatarBadge } from "@/components/ui/avatar-badge";
import { Button } from "@/components/ui/button";
import { CountdownPill } from "@/components/ui/countdown-pill";
import { useSettings } from "@/context/settings-context";
import { soundFx } from "@/lib/engines/audio";
import {
  createStrokeBatcher,
  extractCoalescedNormalizedPoints,
  renderCanvasScene,
  type CanvasStroke,
} from "@/lib/engines/canvas";
import { cardFlipTransition } from "@/lib/motion";
import { cn, createId } from "@/lib/utils";
import type { GameComponentProps, LiveStrokePoint } from "@/types/game";
import type { FakeArtistPrivateState, FakeArtistPublicState } from "./engine";

const BRUSH_WIDTHS = [
  { label: "Fine", size: 4 },
  { label: "Medium", size: 7 },
  { label: "Bold", size: 12 },
];

export default function FakeArtistGame({ session }: GameComponentProps) {
  const { liteMode, locale } = useSettings();
  const isId = locale === "id";
  const state = session.publicState as FakeArtistPublicState | null;
  const mySecret = session.myPrivateState as FakeArtistPrivateState | null;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const draftStrokeRef = useRef<CanvasStroke | null>(null);
  const remoteLiveStrokeRef = useRef<CanvasStroke | null>(null);
  const batcherRef = useRef<ReturnType<typeof createStrokeBatcher> | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const strokesRef = useRef<readonly CanvasStroke[]>([]);

  const [onlineHolding, setOnlineHolding] = useState(false);
  const [brushWidth, setBrushWidth] = useState(7);
  const [draftTurnKey, setDraftTurnKey] = useState<string | null>(null);
  const [selectedSuspectId, setSelectedSuspectId] = useState<string | null>(null);
  const [localVoteMode, setLocalVoteMode] = useState<"group" | "secret">("group");
  const [localSecretVoterReady, setLocalSecretVoterReady] = useState(false);
  const [guessInput, setGuessInput] = useState("");

  const strokes = state?.strokes ?? [];
  const currentTurnKey = state
    ? `${session.phase}_${state.round}_${state.currentTurnIndex}`
    : "";
  const hasDraftStroke = Boolean(draftTurnKey && draftTurnKey === currentTurnKey);

  const activeDrawerId =
    state && session.phase === "drawing"
      ? state.drawOrder[state.currentTurnIndex]
      : null;

  const redrawNow = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const active = draftStrokeRef.current ?? remoteLiveStrokeRef.current;
    renderCanvasScene(canvas, strokesRef.current, active, liteMode);
  };

  const scheduleRedraw = () => {
    if (rafIdRef.current !== null) return;
    rafIdRef.current = window.requestAnimationFrame(() => {
      rafIdRef.current = null;
      redrawNow();
    });
  };

  // Keep latest committed strokes in ref for zero-stale rAF redraws
  useEffect(() => {
    strokesRef.current = strokes;
    scheduleRedraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes, liteMode, session.phase]);

  // Clear local draft refs whenever turn changes
  useEffect(() => {
    draftStrokeRef.current = null;
    remoteLiveStrokeRef.current = null;
    isDrawingRef.current = false;
  }, [currentTurnKey]);

  // Resize listener & rAF cleanup
  useEffect(() => {
    const onResize = () => scheduleRedraw();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liteMode]);

  // Subscribe to ~40ms throttled live remote strokes
  useEffect(() => {
    return session.onLiveStroke((packet) => {
      if (packet.isComplete && packet.points.length === 0) {
        remoteLiveStrokeRef.current = null;
        scheduleRedraw();
        return;
      }

      const current = remoteLiveStrokeRef.current;
      if (!current || current.id !== packet.strokeId) {
        remoteLiveStrokeRef.current = {
          id: packet.strokeId,
          playerId: packet.playerId,
          color: packet.color,
          width: packet.width,
          points: [...packet.points],
        };
      } else {
        current.points = [...current.points, ...packet.points];
      }
      scheduleRedraw();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, liteMode]);

  if (!state) return null;

  const playerMap = new Map(session.players.map((p) => [p.id, p]));
  const activeDrawer = activeDrawerId ? playerMap.get(activeDrawerId) : null;
  const canDrawNow =
    session.phase === "drawing" &&
    (session.mode === "local" || session.me?.id === activeDrawerId);

  const getNormalizedPoint = (e: PointerEvent<HTMLCanvasElement>): LiveStrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!canDrawNow || hasDraftStroke || !activeDrawer) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    const pt = getNormalizedPoint(e);
    const strokeId = createId("stroke");
    const nextStroke: CanvasStroke = {
      id: strokeId,
      playerId: activeDrawer.id,
      color: activeDrawer.color,
      width: brushWidth,
      points: [pt],
    };

    isDrawingRef.current = true;
    draftStrokeRef.current = nextStroke;
    scheduleRedraw();

    // ~40ms real-time stroke batcher for smooth online streaming on slow mobile networks
    batcherRef.current = createStrokeBatcher((batchedPoints) => {
      session.broadcastStroke({
        strokeId,
        playerId: activeDrawer.id,
        color: activeDrawer.color,
        width: brushWidth,
        points: batchedPoints,
        isComplete: false,
      });
    }, 40);
    batcherRef.current.push(pt);
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !draftStrokeRef.current) return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const coalesced = extractCoalescedNormalizedPoints(e.nativeEvent, rect);
    const pts = draftStrokeRef.current.points;
    let added = false;

    for (let i = 0; i < coalesced.length; i++) {
      const pt = coalesced[i];
      const prev = pts[pts.length - 1];
      // Filter micro-jitter points while preserving smooth high-speed Bezier curves
      if (prev && Math.hypot(pt.x - prev.x, pt.y - prev.y) < 0.0035) continue;
      pts.push(pt);
      batcherRef.current?.push(pt);
      added = true;
    }

    if (added) {
      scheduleRedraw();
    }
  };

  const finishPointerStroke = () => {
    if (!isDrawingRef.current || !draftStrokeRef.current) return;
    isDrawingRef.current = false;
    batcherRef.current?.flushNow();
    batcherRef.current = null;
    setDraftTurnKey(currentTurnKey);
    soundFx.play("tap");
  };

  const undoDraftStroke = () => {
    if (!activeDrawer) return;
    draftStrokeRef.current = null;
    setDraftTurnKey(null);
    session.broadcastStroke({
      strokeId: "clear",
      playerId: activeDrawer.id,
      color: activeDrawer.color,
      width: brushWidth,
      points: [],
      isComplete: true,
    });
    scheduleRedraw();
  };

  const commitDraftStroke = () => {
    const stroke = draftStrokeRef.current;
    if (!stroke || stroke.points.length === 0) return;
    soundFx.play("turnAlert");
    void session.dispatch({
      type: "COMMIT_STROKE",
      payload: { stroke },
    });
    draftStrokeRef.current = null;
    setDraftTurnKey(null);
  };

  const downloadArtwork = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `kmates-fake-artist-${state.category.toLowerCase()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  // ====================== PHASE 1: SECRET PROMPT REVEAL ======================
  if (session.phase === "reveal") {
    if (session.mode === "local") {
      const nextId = state.drawOrder.find(
        (id) => !state.revealedPlayerIds.includes(id)
      );
      const nextPlayer = nextId ? playerMap.get(nextId) : null;
      if (nextPlayer) {
        const secret = session.getLocalPrivateState(
          nextPlayer.id
        ) as FakeArtistPrivateState | null;

        return (
          <div className="h-full overflow-y-auto flex items-center justify-center">
            <PrivacyShield
              key={nextPlayer.id}
              player={nextPlayer}
              subtitle={`Artist ${state.revealedPlayerIds.length + 1} of ${state.drawOrder.length} — hold to see the drawing prompt.`}
              onConfirm={() => {
                soundFx.play("cardDeal");
                void session.dispatch({
                  type: "CONFIRM_REVEAL",
                  payload: { playerId: nextPlayer.id },
                });
              }}
              renderSecret={() =>
                secret?.isFakeArtist ? (
                  <div className="space-y-3 py-2">
                    <span className="font-mono text-xs uppercase px-2.5 py-1 rounded-md bg-table-elevated text-ink-secondary">
                      Category: {secret.category}
                    </span>
                    <p className="font-display text-2xl font-bold text-crimson">
                      You are the Fake Artist!
                    </p>
                    <p className="text-sm text-ink-secondary max-w-xs mx-auto">
                      You only know the category ({secret.category}). Study the strokes and fake knowing the word!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 py-2">
                    <span className="font-mono text-xs uppercase px-2.5 py-1 rounded-md bg-table-elevated text-teal">
                      Category: {secret?.category ?? state.category}
                    </span>
                    <p className="font-display text-3xl font-bold text-brass">
                      {secret?.secretWord ?? "—"}
                    </p>
                    <p className="text-xs text-ink-secondary max-w-xs mx-auto">
                      Draw 1 subtle stroke per round. Don&apos;t make it too obvious for the Fake Artist!
                    </p>
                  </div>
                )
              }
            />
          </div>
        );
      }
    }

    const alreadyConfirmed = Boolean(
      session.me && state.revealedPlayerIds.includes(session.me.id)
    );

    return (
      <div className="h-full overflow-y-auto px-4 py-6 flex flex-col items-center justify-between max-w-md mx-auto">
        <div className="text-center space-y-2">
          <span className="font-mono text-xs uppercase px-3 py-1 rounded-full bg-table-elevated text-teal border border-white/10">
            Category: {state.category} • {state.revealedPlayerIds.length}/{state.drawOrder.length} Ready
          </span>
          <h2 className="font-display text-2xl font-bold">Your Artist Prompt</h2>
          <p className="text-sm text-ink-secondary">
            Hold the card below to check whether you&apos;re a Real Artist or the Fake Artist.
          </p>
        </div>

        <div className="w-full my-5 perspective-1000">
          <div
            role="button"
            tabIndex={0}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              soundFx.play("cardFlip");
              setOnlineHolding(true);
            }}
            onPointerUp={() => setOnlineHolding(false)}
            onPointerCancel={() => setOnlineHolding(false)}
            onPointerLeave={() => setOnlineHolding(false)}
            className="touch-surface relative w-full min-h-[230px] cursor-pointer rounded-3xl"
          >
            <motion.div
              animate={{ rotateY: onlineHolding ? 180 : 0 }}
              transition={cardFlipTransition(liteMode)}
              className="preserve-3d relative w-full min-h-[230px]"
            >
              <div className="backface-hidden surface-card absolute inset-0 rounded-3xl p-6 flex flex-col items-center justify-center text-center gap-3">
                <EyeOff className="w-8 h-8 text-teal" />
                <p className="font-display text-xl font-bold">Hold to Reveal Prompt</p>
              </div>
              <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-3xl p-6 flex flex-col items-center justify-center text-center border-2 border-teal bg-[#161E28]">
                {onlineHolding &&
                  (mySecret?.isFakeArtist ? (
                    <div className="space-y-2">
                      <p className="font-display text-2xl font-bold text-crimson">
                        You are the Fake Artist!
                      </p>
                      <p className="text-xs text-ink-secondary">
                        Category: {state.category}. Blend in with your strokes!
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs font-mono uppercase text-teal">
                        {state.category}
                      </p>
                      <p className="font-display text-3xl font-bold text-brass">
                        {mySecret?.secretWord ?? "Loading..."}
                      </p>
                    </div>
                  ))}
              </div>
            </motion.div>
          </div>
        </div>

        <Button
          variant={alreadyConfirmed ? "secondary" : "primary"}
          size="lg"
          disabled={alreadyConfirmed || session.isBusy}
          onClick={() => {
            soundFx.play("voteLock");
            void session.dispatch({ type: "CONFIRM_REVEAL" });
          }}
          className="w-full"
        >
          {alreadyConfirmed ? "Waiting for Other Artists..." : "Ready to Draw"}
        </Button>
      </div>
    );
  }

  // ====================== GAME OVER WITH MASTERPIECE ======================
  if (session.phase === "gameover" && session.outcome) {
    const fakePlayer = state.revealSummary
      ? playerMap.get(state.revealSummary.fakeArtistId)
      : null;

    return (
      <div className="h-full overflow-y-auto">
        <ScoreboardOverlay
          outcome={session.outcome}
          players={session.players}
          isHost={session.isHost}
          onPlayAgain={() => void session.startGame("fake-artist")}
          onReturnToLobby={() => void session.returnToLobby()}
          extraContent={
            <div className="surface-card rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-ink-primary">
                    Finished Gallery Artwork
                  </h3>
                  <p className="text-xs text-ink-secondary">
                    Fake Artist:{" "}
                    <span className="font-semibold text-crimson">
                      {fakePlayer?.nickname ?? "Unknown"}
                    </span>
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={downloadArtwork}>
                  <Download className="w-4 h-4" />
                  Save PNG
                </Button>
              </div>
              <canvas
                ref={canvasRef}
                className="w-full aspect-[4/3] rounded-xl border border-white/12 block"
              />
            </div>
          }
        />
      </div>
    );
  }

  // ====================== DRAWING / VOTING / FAKE GUESS CANVAS LAYOUT ======================
  const isVoting = session.phase === "voting";
  const isFakeGuess = session.phase === "fake_guess";
  const accusedPlayer = state.accusedPlayerId
    ? playerMap.get(state.accusedPlayerId)
    : null;

  const isLocalSecretVote = isVoting && session.mode === "local" && localVoteMode === "secret";
  const nextLocalVoterId = isLocalSecretVote
    ? state.drawOrder.find((id) => !state.votedPlayerIds.includes(id))
    : null;
  const nextLocalVoter = nextLocalVoterId ? playerMap.get(nextLocalVoterId) : null;

  if (isLocalSecretVote && nextLocalVoter && !localSecretVoterReady) {
    return (
      <div className="h-full flex flex-col items-center justify-center px-4 py-6 max-w-md mx-auto text-center gap-5">
        <AvatarBadge
          avatar={nextLocalVoter.avatar}
          color={nextLocalVoter.color}
          size="lg"
        />
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase text-teal">
            Ballot {state.votedPlayerIds.length + 1}/{state.drawOrder.length}
          </p>
          <h2 className="font-display text-2xl font-bold">
            Pass to {nextLocalVoter.nickname}
          </h2>
          <p className="text-sm text-ink-secondary">
            Pick who you think is the Fake Artist privately.
          </p>
        </div>
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          onClick={() => setLocalSecretVoterReady(true)}
        >
          Open Ballot
        </Button>
      </div>
    );
  }

  const activeVoterId = isLocalSecretVote ? nextLocalVoter?.id : session.me?.id;
  const myAlreadyVoted = Boolean(
    isVoting &&
      session.mode === "online" &&
      session.me &&
      state.votedPlayerIds.includes(session.me.id)
  );
  const canFakeGuess =
    isFakeGuess &&
    (session.mode === "local" ||
      session.me?.id === state.accusedPlayerId ||
      session.isHost);

  return (
    <div className="h-full flex flex-col max-w-3xl mx-auto w-full px-3 sm:px-4 py-2.5 gap-2.5">
      {/* Top Status Bar */}
      <div className="surface-card rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {activeDrawer && session.phase === "drawing" ? (
            <AvatarBadge
              avatar={activeDrawer.avatar}
              color={activeDrawer.color}
              size="sm"
              isActiveTurn
              statusPill={isId ? "Gambar..." : "Drawing..."}
              statusTone="brass"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-teal/20 text-teal flex items-center justify-center shrink-0">
              {isVoting ? <Vote className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase text-teal">
              <span>{state.category}</span>
              {session.phase === "drawing" && <span>• Round {state.round}/2</span>}
            </div>
            <p className="font-display text-sm sm:text-base font-bold text-ink-primary truncate">
              {session.phase === "drawing"
                ? `${activeDrawer?.nickname ?? "Artist"}'s single stroke`
                : isVoting
                  ? "Vote out the Fake Artist!"
                  : `${accusedPlayer?.nickname ?? "Fake Artist"} — Final Word Guess`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {session.mode === "online" && mySecret && !mySecret.isFakeArtist && mySecret.secretWord && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brass/15 text-brass text-xs font-semibold">
              <Eye className="w-3.5 h-3.5" />
              {mySecret.secretWord}
            </span>
          )}
          <CountdownPill endsAt={state.turnEndsAt} />
        </div>
      </div>

      {/* Artist Ink Color Legend with Live Micro-Statuses */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 shrink-0">
        {state.drawOrder.map((id, idx) => {
          const p = playerMap.get(id);
          if (!p) return null;
          const isTurn = session.phase === "drawing" && idx === state.currentTurnIndex;
          const hasVoted = isVoting && state.votedPlayerIds.includes(id);
          return (
            <div
              key={id}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border shrink-0",
                isTurn
                  ? "bg-white/10 border-brass text-ink-primary font-semibold"
                  : hasVoted
                    ? "bg-emerald/10 border-emerald/30 text-emerald"
                    : "bg-table-elevated/50 border-white/8 text-ink-secondary"
              )}
            >
              <span
                className="w-3 h-3 rounded-full shrink-0 border border-white/30"
                style={{ backgroundColor: p.color }}
              />
              <span>{p.nickname}</span>
              {isTurn && (
                <span className="font-mono text-[10px] text-brass">
                  {isId ? "Menggambar..." : "Drawing..."}
                </span>
              )}
              {hasVoted && (
                <span className="font-mono text-[10px] font-bold text-emerald inline-flex items-center gap-0.5">
                  <span>{isId ? "Pilih" : "Voted"}</span>
                  <Check className="w-3 h-3" />
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Main Responsive Drawing Canvas (touch-action: none, DPR clamped <= 2) */}
      <div
        className={cn(
          "relative flex-1 min-h-0 flex items-center justify-center",
          isVoting && "max-h-[38dvh]"
        )}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishPointerStroke}
          onPointerCancel={finishPointerStroke}
          className={cn(
            "touch-surface w-full h-full max-w-[680px] aspect-[4/3] max-h-full rounded-2xl border-2 shadow-lg block",
            canDrawNow && !hasDraftStroke
              ? "border-brass cursor-crosshair"
              : "border-white/12 cursor-default"
          )}
        />
      </div>

      {/* Bottom Interactive Dock by Phase */}
      {session.phase === "drawing" && (
        <div className="shrink-0 surface-card rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
          {canDrawNow ? (
            hasDraftStroke ? (
              <>
                <Button
                  variant="secondary"
                  onClick={undoDraftStroke}
                  className="flex-1 sm:flex-initial"
                >
                  <RotateCcw className="w-4 h-4" />
                  Redo Stroke
                </Button>
                <Button
                  variant="primary"
                  disabled={session.isBusy}
                  onClick={commitDraftStroke}
                  className="flex-1 sm:flex-initial"
                >
                  <Send className="w-4 h-4" />
                  Submit Stroke
                </Button>
              </>
            ) : (
              <>
                <div className="flex items-center gap-1.5">
                  <Paintbrush className="w-4 h-4 text-ink-secondary mr-1" />
                  {BRUSH_WIDTHS.map((b) => (
                    <button
                      key={b.label}
                      type="button"
                      onClick={() => {
                        soundFx.play("tap");
                        setBrushWidth(b.size);
                      }}
                      className={cn(
                        "min-h-[40px] px-3 rounded-xl text-xs font-semibold border cursor-pointer transition-colors",
                        brushWidth === b.size
                          ? "bg-brass text-[#12161D] border-brass"
                          : "bg-table-elevated text-ink-secondary border-white/8"
                      )}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-ink-secondary hidden sm:inline">
                  Draw 1 continuous line in your color
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void session.dispatch({ type: "SKIP_TURN" })}
                >
                  <SkipForward className="w-4 h-4" />
                  Skip
                </Button>
              </>
            )
          ) : (
            <p className="w-full text-center text-sm text-ink-secondary py-1.5">
              Watching{" "}
              <span className="font-semibold text-ink-primary">
                {activeDrawer?.nickname}
              </span>{" "}
              draw live...
            </p>
          )}
        </div>
      )}

      {isVoting && (
        <div className="shrink-0 surface-card rounded-2xl p-3.5 space-y-3 max-h-[42dvh] overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-ink-primary">
              {isLocalSecretVote && nextLocalVoter
                ? `${nextLocalVoter.nickname}, pick the Fake Artist:`
                : "Accuse the Fake Artist:"}
            </p>
            {session.mode === "local" ? (
              <div className="flex rounded-lg bg-table-inset p-0.5 border border-white/8">
                <button
                  type="button"
                  onClick={() => {
                    setLocalVoteMode("group");
                    setSelectedSuspectId(null);
                  }}
                  className={cn(
                    "px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer",
                    localVoteMode === "group" ? "bg-brass text-[#12161D]" : "text-ink-secondary"
                  )}
                >
                  Group
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLocalVoteMode("secret");
                    setSelectedSuspectId(null);
                    setLocalSecretVoterReady(false);
                  }}
                  className={cn(
                    "px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer",
                    localVoteMode === "secret" ? "bg-brass text-[#12161D]" : "text-ink-secondary"
                  )}
                >
                  Secret
                </button>
              </div>
            ) : (
              <span className="font-mono text-xs text-ink-secondary">
                {state.votedPlayerIds.length}/{state.drawOrder.length} voted
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {state.drawOrder.map((id) => {
              const p = playerMap.get(id);
              if (!p) return null;
              const isSelf =
                (session.mode === "online" || isLocalSecretVote) && id === activeVoterId;
              const selected = selectedSuspectId === id;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={isSelf || myAlreadyVoted || session.isBusy}
                  onClick={() => {
                    soundFx.play("tap");
                    setSelectedSuspectId(id);
                  }}
                  className={cn(
                    "min-h-[48px] px-3 py-2 rounded-xl border flex items-center gap-2 text-left cursor-pointer disabled:opacity-45",
                    selected
                      ? "bg-crimson/15 border-crimson text-ink-primary"
                      : "bg-table-elevated border-white/8 text-ink-secondary hover:text-ink-primary"
                  )}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="text-xs font-semibold truncate flex-1">
                    {p.nickname}
                  </span>
                  {selected && <Check className="w-4 h-4 text-crimson shrink-0" />}
                </button>
              );
            })}
          </div>

          <div className="flex gap-2">
            {myAlreadyVoted ? (
              <p className="text-xs text-ink-secondary py-2 w-full text-center">
                Vote locked — waiting for the gallery...
              </p>
            ) : (
              <Button
                variant="danger"
                disabled={!selectedSuspectId || session.isBusy}
                onClick={() => {
                  if (!selectedSuspectId) return;
                  soundFx.play("voteLock");
                  if (session.mode === "local" && localVoteMode === "group") {
                    void session.dispatch({
                      type: "GROUP_ACCUSE",
                      payload: { targetId: selectedSuspectId },
                    });
                  } else {
                    void session.dispatch({
                      type: "CAST_VOTE",
                      payload: {
                        voterId: activeVoterId,
                        targetId: selectedSuspectId,
                      },
                    });
                  }
                  setSelectedSuspectId(null);
                  setLocalSecretVoterReady(false);
                }}
                className="flex-1"
              >
                Confirm Accusation
              </Button>
            )}
            {session.mode === "online" && session.isHost && state.votedPlayerIds.length > 0 && (
              <Button
                variant="secondary"
                onClick={() => void session.dispatch({ type: "FORCE_RESOLVE_VOTE" })}
              >
                Tally
              </Button>
            )}
          </div>
        </div>
      )}

      {isFakeGuess && (
        <div className="shrink-0 surface-card rounded-2xl p-4 space-y-3">
          <p className="text-sm font-semibold text-ink-primary text-center">
            {accusedPlayer?.nickname} was caught as the Fake Artist! Guess the exact{" "}
            <span className="text-teal">{state.category}</span> word to steal victory:
          </p>
          {canFakeGuess ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                soundFx.play("voteLock");
                void session.dispatch({
                  type: "FAKE_GUESS",
                  payload: { guess: guessInput.trim() },
                });
                setGuessInput("");
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={guessInput}
                onChange={(e) => setGuessInput(e.target.value)}
                placeholder="Type secret word..."
                className="flex-1 min-h-[46px] px-3.5 rounded-xl bg-table-base border border-white/15 text-sm text-ink-primary focus:outline-none focus:border-brass"
              />
              <Button
                type="submit"
                variant="primary"
                disabled={!guessInput.trim() || session.isBusy}
              >
                Guess
              </Button>
            </form>
          ) : (
            <p className="text-xs text-ink-secondary text-center">
              Waiting for {accusedPlayer?.nickname} to guess...
            </p>
          )}
        </div>
      )}
    </div>
  );
}
