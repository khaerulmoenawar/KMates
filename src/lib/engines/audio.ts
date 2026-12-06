export type SoundEffect =
  | "tap"
  | "cardDeal"
  | "cardFlip"
  | "diceRoll"
  | "turnAlert"
  | "timerTick"
  | "voteLock"
  | "ladderClimb"
  | "snakeSlide"
  | "capture"
  | "winFanfare"
  | "correctChime"
  | "streakUp"
  | "roundReveal"
  | "error";

class TabletopAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    ctx: AudioContext,
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType = "triangle",
    gainPeak = 0.08,
    endFreq?: number
  ): void {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(
    ctx: AudioContext,
    startOffset: number,
    duration: number,
    filterFreq: number,
    gainPeak = 0.05
  ): void {
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    const now = ctx.currentTime + startOffset;
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
  }

  public play(effect: SoundEffect): void {
    const ctx = this.getContext();
    if (!ctx) return;

    switch (effect) {
      case "tap":
        this.tone(ctx, 520, 0, 0.045, "sine", 0.05, 360);
        break;
      case "cardDeal":
        this.noiseBurst(ctx, 0, 0.075, 1900, 0.07);
        this.tone(ctx, 310, 0.02, 0.06, "triangle", 0.04, 460);
        break;
      case "cardFlip":
        this.noiseBurst(ctx, 0, 0.06, 2400, 0.06);
        this.tone(ctx, 420, 0.01, 0.08, "triangle", 0.055, 620);
        break;
      case "diceRoll":
        for (let i = 0; i < 5; i++) {
          this.noiseBurst(ctx, i * 0.045, 0.032, 1100 + i * 240, 0.055);
          this.tone(ctx, 220 + (i % 3) * 85, i * 0.045, 0.035, "square", 0.025);
        }
        break;
      case "turnAlert":
        this.tone(ctx, 523.25, 0, 0.11, "sine", 0.06);
        this.tone(ctx, 659.25, 0.09, 0.16, "sine", 0.07);
        break;
      case "timerTick":
        this.tone(ctx, 880, 0, 0.04, "sine", 0.045, 760);
        break;
      case "voteLock":
        this.tone(ctx, 392, 0, 0.07, "triangle", 0.06);
        this.tone(ctx, 523.25, 0.06, 0.1, "triangle", 0.065);
        break;
      case "ladderClimb":
        [440, 523.25, 659.25, 783.99].forEach((freq, i) => {
          this.tone(ctx, freq, i * 0.065, 0.11, "triangle", 0.065);
        });
        break;
      case "snakeSlide":
        this.tone(ctx, 580, 0, 0.28, "sawtooth", 0.045, 165);
        break;
      case "capture":
        this.tone(ctx, 620, 0, 0.08, "triangle", 0.075, 290);
        this.tone(ctx, 740, 0.07, 0.13, "triangle", 0.07);
        break;
      case "winFanfare":
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          this.tone(ctx, freq, i * 0.09, 0.28, "triangle", 0.08);
        });
        break;
      case "correctChime":
        this.tone(ctx, 523.25, 0, 0.09, "triangle", 0.065);
        this.tone(ctx, 659.25, 0.055, 0.11, "triangle", 0.07);
        this.tone(ctx, 783.99, 0.11, 0.18, "sine", 0.075);
        break;
      case "streakUp":
        [587.33, 739.99, 880, 1174.66].forEach((freq, i) => {
          this.tone(ctx, freq, i * 0.055, 0.16, "triangle", 0.075);
        });
        break;
      case "roundReveal":
        this.noiseBurst(ctx, 0, 0.09, 1400, 0.045);
        this.tone(ctx, 330, 0, 0.14, "sine", 0.055, 523.25);
        break;
      case "error":
        this.tone(ctx, 240, 0, 0.12, "sawtooth", 0.045, 180);
        break;
    }
  }
}

export const soundFx = new TabletopAudioEngine();
