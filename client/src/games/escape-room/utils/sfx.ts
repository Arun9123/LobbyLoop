const MUTE_KEY = 'lobbyloop_escape_sfx_muted';

class EscapeSfxEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean;

  constructor() {
    if (typeof window !== 'undefined') {
      this.muted = window.localStorage.getItem(MUTE_KEY) === '1';
    } else {
      this.muted = false;
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    }
    if (!this.muted) this.click();
    return this.muted;
  }

  private tone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delaySec = 0,
    endFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + durationSec + 0.02);
  }

  /** Mechanical detent tick for dials, valves, mirrors, and keypad keys. */
  public click() {
    this.tone(920, 0.035, 'triangle', 0.055, 0, 320);
  }

  /** Soft muted thud when tapping a decoy or inspecting an object. */
  public tapDecoy() {
    this.tone(240, 0.06, 'sine', 0.05, 0, 140);
  }

  /** Bright two-note pickup chime for collecting inventory items. */
  public collect() {
    this.tone(587.33, 0.09, 'triangle', 0.075, 0);
    this.tone(880, 0.14, 'triangle', 0.075, 0.07);
  }

  /** Warm ascending triad when solving a puzzle or unlocking a mechanism. */
  public solve() {
    this.tone(523.25, 0.11, 'triangle', 0.075, 0);
    this.tone(659.25, 0.11, 'triangle', 0.075, 0.08);
    this.tone(783.99, 0.18, 'triangle', 0.08, 0.16);
  }

  /** Low mechanical double-buzz for wrong codes or locked objects. */
  public error() {
    this.tone(185, 0.11, 'sawtooth', 0.045, 0, 145);
    this.tone(155, 0.13, 'sawtooth', 0.045, 0.12, 120);
  }

  /** Authentic maritime CW tone synchronized with the Submarine Morse Beacon. */
  public morseBeep(durationMs = 190) {
    this.tone(740, Math.max(0.08, durationMs / 1000), 'sine', 0.055, 0);
  }

  /** Triumphant 4-note chord upon escaping the room. */
  public escape() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, idx === 3 ? 0.42 : 0.16, 'triangle', 0.085, idx * 0.09);
    });
  }
}

export const sfx = new EscapeSfxEngine();
