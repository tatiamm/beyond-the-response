/**
 * Optional ambient music for one section: a seamless Web Audio loop with gentle fades.
 *
 * - Nothing is created or loaded until the visitor turns sound on (`toggle`, from a click or key
 *   press). The AudioContext is created and unlocked inside that gesture, as Safari requires, and
 *   is kept running while the music loads. Where Safari supports the Audio Session API, sound that
 *   the visitor turned on plays as media ("playback"), so the iPhone's Silent Mode does not mute it.
 * - The control shows "On" only once the audio clock is seen advancing; if the browser refuses or
 *   stalls playback, it reports "blocked" and the next tap or key press resumes it.
 * - The music is audible only while sound is on, the section is in view and the page is visible.
 *   Every change of those three re-plans one gain ramp from the current level, so rapid toggling
 *   never stacks fades or jumps in volume. After a fade-out the context is suspended (no CPU use).
 * - The loop is sample-accurate (`loopStart`/`loopEnd` on an AudioBufferSourceNode), so the
 *   composition's 72 s cycle repeats without a gap; padding around it absorbs MP3 encoder delay.
 * - A failed load turns sound off and reports an error; the next toggle tries again.
 * - `dispose()` stops and releases everything; results that arrive later are discarded.
 *
 * The controller knows nothing about React or the DOM layout; loading and the context are injected
 * so that it can be tested without a browser audio stack. It keeps no state beyond the page visit.
 */

/**
 * - `loading`: turned on; the music is loading or just starting (not yet confirmed to play).
 * - `on`: confirmed playing, or turned on and silent only because the section is not in view.
 * - `blocked`: turned on, but the browser is not playing it (for example Safari kept the audio
 *   suspended after the page came back from the background). The next tap or key press resumes it.
 */
export type AmbientStatus = 'off' | 'loading' | 'on' | 'blocked' | 'error' | 'unsupported';

export interface AmbientSnapshot {
  status: AmbientStatus;
  /** The visitor's choice for this visit. */
  enabled: boolean;
  /** Whether the music is currently meant to be heard (on, in view, page visible, loaded). */
  audible: boolean;
  /** Failed loads so far in this visit. */
  failures: number;
}

export interface AmbientLoopOptions {
  /** Returns the encoded audio file. Called on first use, and again after a failure. */
  load: () => Promise<ArrayBuffer>;
  /** Loop points within the decoded file, in seconds. */
  loopStart: number;
  loopEnd: number;
  /** Target gain while audible (0 to 1). */
  volume: number;
  /** Full fade durations, in seconds. A partial fade takes a proportional share. */
  fadeIn: number;
  fadeOut: number;
  /** Fade-out when the page is hidden (switching tabs, locking the phone). */
  fadeOutHidden: number;
  /** How long after starting to check that audio is really playing (the context clock advances). */
  verifyAfterMs?: number;
  /** Creates the audio context; returns null where Web Audio is unavailable. */
  createContext?: () => AudioContext | null;
  onChange?: (snapshot: AmbientSnapshot) => void;
}

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };
type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };

/** The browser's AudioContext constructor, including Safari's prefixed one, or null. */
export function audioContextConstructor(): (typeof AudioContext) | null {
  if (typeof window === 'undefined') return null;
  return window.AudioContext ?? (window as WebkitWindow).webkitAudioContext ?? null;
}

const defaultCreateContext = (): AudioContext | null => {
  const Ctor = audioContextConstructor();
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
};

/** Converts a base64 data URI (as produced by a `?inline` asset import) to its bytes. */
export function dataUriToArrayBuffer(uri: string): ArrayBuffer {
  const comma = uri.indexOf(',');
  if (comma < 0 || !/;base64$/.test(uri.slice(0, comma))) throw new Error('expected a base64 data URI');
  const binary = atob(uri.slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

interface Ramp {
  from: number;
  to: number;
  t0: number;
  t1: number;
}

const GESTURES = ['pointerdown', 'keydown', 'touchend'] as const;

function audioSession(): { type: string } | undefined {
  return typeof navigator !== 'undefined' ? (navigator as AudioSessionNavigator).audioSession : undefined;
}

/** Sets the Audio Session API type where Safari supports it; a no-op elsewhere. */
function setAudioSession(type: 'playback' | 'auto'): void {
  const session = audioSession();
  if (!session) return;
  try {
    if (session.type !== type) session.type = type;
  } catch {
    /* not supported */
  }
}

export class AmbientLoop {
  private readonly o: Required<Omit<AmbientLoopOptions, 'onChange'>> & Pick<AmbientLoopOptions, 'onChange'>;
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private buffer: AudioBuffer | null = null;
  private pending: Promise<void> | null = null;
  private ramp: Ramp = { from: 0, to: 0, t0: 0, t1: 0 };
  private suspendTimer: ReturnType<typeof setTimeout> | undefined;
  private gestureArmed = false;
  private disposed = false;
  private enabled = false;
  private inView = false;
  private pageVisible = true;
  private status: AmbientStatus;
  private failures = 0;
  /** The context clock was seen advancing while the music was wanted. */
  private verified = false;
  /** The music is wanted but the browser is not playing it. */
  private blocked = false;
  private verifyTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(options: AmbientLoopOptions) {
    this.o = { createContext: defaultCreateContext, verifyAfterMs: 800, ...options };
    this.status = options.createContext || audioContextConstructor() ? 'off' : 'unsupported';
  }

  snapshot(): AmbientSnapshot {
    return { status: this.visibleStatus(), enabled: this.enabled, audible: this.audible(), failures: this.failures };
  }

  /** What the Sound control shows: "On" only once the music is confirmed to be playing. */
  private visibleStatus(): AmbientStatus {
    if (!this.enabled) return this.status;
    if (!this.buffer) return 'loading';
    if (!this.audible()) return 'on';
    if (this.blocked) return 'blocked';
    return this.verified ? 'on' : 'loading';
  }

  /** For the owner-review build's browser tests only. */
  inspect() {
    return {
      ...this.snapshot(),
      inView: this.inView,
      pageVisible: this.pageVisible,
      context: this.ctx ? this.ctx.state : 'none',
      gain: this.gain ? this.gain.gain.value : null,
      playing: !!this.source,
      verified: this.verified,
      blocked: this.blocked,
      session: audioSession()?.type ?? null,
    };
  }

  /** Turn sound on or off. Call from a click or key handler: Safari unlocks audio only there. */
  toggle(): void {
    // Blocked: the visitor wants sound but the browser paused it; this gesture resumes it.
    if (this.enabled && !this.blocked) this.disable();
    else this.enable();
  }

  enable(): void {
    if (this.disposed || this.status === 'unsupported') return;
    if (!this.ensureContext()) {
      this.set('unsupported');
      return;
    }
    this.enabled = true;
    this.blocked = false;
    this.verified = false;
    this.set('on');
    this.ensureBuffer();
    this.apply();
  }

  disable(): void {
    if (this.disposed) return;
    this.enabled = false;
    this.set('off');
    this.apply();
  }

  setInView(inView: boolean): void {
    if (this.inView === inView) return;
    this.inView = inView;
    this.apply();
  }

  setPageVisible(visible: boolean): void {
    if (this.pageVisible === visible) return;
    this.pageVisible = visible;
    this.apply();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    clearTimeout(this.suspendTimer);
    clearTimeout(this.verifyTimer);
    if (this.ctx) setAudioSession('auto');
    this.disarmGestureResume();
    try {
      this.source?.stop();
    } catch {
      /* already stopped */
    }
    this.source?.disconnect();
    this.gain?.disconnect();
    this.ctx?.close().catch(() => {});
    this.source = null;
    this.gain = null;
    this.ctx = null;
    this.buffer = null;
    this.pending = null;
  }

  /* --------------------------------------------------------------------------------------- */

  private audible(): boolean {
    return this.enabled && this.inView && this.pageVisible && !!this.buffer && !!this.ctx;
  }

  private set(status: AmbientStatus): void {
    this.status = status;
    this.emit();
  }

  private lastEmitted = '';

  private emit(): void {
    if (this.disposed) return;
    const snap = this.snapshot();
    const key = `${snap.status}|${snap.enabled}|${snap.audible}|${snap.failures}`;
    if (key === this.lastEmitted) return;
    this.lastEmitted = key;
    this.o.onChange?.(snap);
  }

  /** Creates and unlocks the context inside the visitor's gesture. */
  private ensureContext(): boolean {
    if (this.ctx) {
      setAudioSession('playback');
      // Resuming inside the gesture keeps Safari's unlock valid on later visits to the section.
      this.ctx.resume().catch(() => {});
      return true;
    }
    const ctx = this.o.createContext();
    if (!ctx) return false;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(ctx.destination);
    this.ctx = ctx;
    this.gain = gain;
    this.ramp = { from: 0, to: 0, t0: 0, t1: 0 };
    // Safari's default audio session for web audio is "ambient", which the iPhone's Silent Mode
    // mutes. The visitor asked for sound, so play it as media ("playback"), as video does.
    setAudioSession('playback');
    ctx.resume().catch(() => {});
    // Older iOS versions unlock audio only once a sound starts inside the gesture: play one silent sample.
    try {
      const silent = ctx.createBufferSource();
      silent.buffer = ctx.createBuffer(1, 1, ctx.sampleRate || 44100);
      silent.connect(ctx.destination);
      silent.start(0);
    } catch {
      /* not needed */
    }
    ctx.onstatechange = () => {
      // iOS can interrupt audio (a call, Siri, the background). Pick it up again at the next gesture.
      if (this.audible() && ctx.state !== 'running') this.markBlocked();
      else if (this.audible()) this.scheduleVerify();
    };
    return true;
  }

  private ensureBuffer(): void {
    if (this.buffer || this.pending || !this.ctx) return;
    const ctx = this.ctx;
    this.pending = this.o
      .load()
      .then((data) => decode(ctx, data))
      .then(
        (buffer) => {
          this.pending = null;
          if (this.disposed) return;
          this.buffer = buffer;
          this.apply();
        },
        () => {
          this.pending = null;
          if (this.disposed) return;
          // Turn off and say so; the visitor can try again with the same control.
          this.failures++;
          this.enabled = false;
          this.set('error');
          this.apply();
        },
      );
  }

  private gainAt(t: number): number {
    const r = this.ramp;
    if (t >= r.t1) return r.to;
    if (t <= r.t0) return r.from;
    return r.from + ((r.to - r.from) * (t - r.t0)) / (r.t1 - r.t0);
  }

  /** One linear ramp from the current level to `target`, taking a proportional share of `full` seconds. */
  private rampTo(target: number, full: number): number {
    const ctx = this.ctx!;
    const g = this.gain!.gain;
    const now = ctx.currentTime;
    const from = this.gainAt(now);
    const share = Math.abs(target - from) / Math.max(this.o.volume, 1e-6);
    const duration = share < 0.002 ? 0 : Math.max(0.05, full * Math.min(1, share));
    g.cancelScheduledValues(now);
    g.setValueAtTime(from, now);
    if (duration > 0) g.linearRampToValueAtTime(target, now + duration);
    else g.setValueAtTime(target, now);
    this.ramp = { from, to: target, t0: now, t1: now + duration };
    return duration;
  }

  private startSource(): void {
    if (this.source || !this.ctx || !this.buffer || !this.gain) return;
    const s = this.ctx.createBufferSource();
    s.buffer = this.buffer;
    s.loop = true;
    const end = Math.min(this.o.loopEnd, this.buffer.duration);
    s.loopStart = Math.min(this.o.loopStart, end);
    s.loopEnd = end;
    s.connect(this.gain);
    s.start(0, s.loopStart);
    this.source = s;
  }

  private apply(): void {
    if (this.disposed || !this.ctx) {
      this.emit();
      return;
    }
    clearTimeout(this.suspendTimer);
    const ctx = this.ctx;
    if (this.audible()) {
      this.startSource();
      if (ctx.state !== 'running') {
        // Outside a gesture Safari may refuse, or leave the promise pending: the check below catches both.
        ctx.resume().then(
          () => ctx.state !== 'running' && this.markBlocked(),
          () => this.markBlocked(),
        );
      }
      this.rampTo(this.o.volume, this.o.fadeIn);
      this.scheduleVerify();
    } else {
      clearTimeout(this.verifyTimer);
      this.blocked = false;
      this.verified = false;
      this.disarmGestureResume();
      const duration = this.gain ? this.rampTo(0, this.pageVisible ? this.o.fadeOut : this.o.fadeOutHidden) : 0;
      // While the music is still loading for a visitor who just turned it on, keep the context
      // running: it was unlocked by their tap, and Safari may not let it resume without another.
      const waitingForMusic = this.enabled && this.inView && this.pageVisible && !this.buffer;
      if (!waitingForMusic) {
        // Suspend once silent; cancelled if the music is wanted again before then.
        this.suspendTimer = setTimeout(() => {
          if (this.disposed || this.audible()) return;
          if (ctx.state === 'running') ctx.suspend().catch(() => {});
          // Turned off: hand the audio session back, so other audio is not held.
          if (!this.enabled) setAudioSession('auto');
        }, duration * 1000 + 150);
      }
    }
    this.emit();
  }

  /** Confirms after a moment that the context clock really advances; otherwise reports "blocked". */
  private scheduleVerify(): void {
    clearTimeout(this.verifyTimer);
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const wait = this.o.verifyAfterMs;
    this.verifyTimer = setTimeout(() => {
      if (this.disposed || !this.audible() || this.ctx !== ctx) return;
      const advanced = ctx.currentTime - t0;
      if (ctx.state === 'running' && advanced >= (wait / 1000) * 0.4) {
        this.blocked = false;
        this.verified = true;
        this.disarmGestureResume();
        this.emit();
      } else {
        this.markBlocked();
      }
    }, wait);
  }

  private markBlocked(): void {
    if (this.disposed || !this.audible()) return;
    this.blocked = true;
    this.verified = false;
    this.armGestureResume();
    this.emit();
  }

  private armGestureResume(): void {
    if (this.gestureArmed || typeof document === 'undefined') return;
    this.gestureArmed = true;
    GESTURES.forEach((type) => document.addEventListener(type, this.onGesture, { capture: true, passive: true }));
  }

  private disarmGestureResume(): void {
    if (!this.gestureArmed || typeof document === 'undefined') return;
    this.gestureArmed = false;
    GESTURES.forEach((type) => document.removeEventListener(type, this.onGesture, { capture: true }));
  }

  private onGesture = (): void => {
    this.disarmGestureResume();
    if (this.ctx && this.audible()) this.ctx.resume().then(() => this.apply(), () => this.markBlocked());
  };
}

/** decodeAudioData with both the promise form and Safari's older callback form. */
function decode(ctx: AudioContext, data: ArrayBuffer): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    try {
      const result = ctx.decodeAudioData(data, resolve, reject) as Promise<AudioBuffer> | undefined;
      if (result && typeof result.then === 'function') result.then(resolve, reject);
    } catch (error) {
      reject(error);
    }
  });
}
