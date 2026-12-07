import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AmbientLoop, dataUriToArrayBuffer, type AmbientLoopOptions } from '../src/lib/ambientLoop';

/* A minimal fake of the Web Audio pieces the controller uses. */
class FakeParam {
  value = 0;
  calls: [string, number, number?][] = [];
  cancelScheduledValues(t: number) {
    this.calls.push(['cancel', t]);
  }
  setValueAtTime(v: number, t: number) {
    this.calls.push(['set', v, t]);
    this.value = v;
  }
  linearRampToValueAtTime(v: number, t: number) {
    this.calls.push(['ramp', v, t]);
  }
  lastRamp() {
    return [...this.calls].reverse().find((c) => c[0] === 'ramp');
  }
}
class FakeContext {
  state: 'suspended' | 'running' | 'closed' = 'suspended';
  currentTime = 0;
  sampleRate = 48000;
  destination = {};
  onstatechange: (() => void) | null = null;
  gains: { gain: FakeParam }[] = [];
  sources: { started?: [number, number]; stopped: boolean; loop?: boolean; loopStart?: number; loopEnd?: number; buffer?: unknown }[] = [];
  resumeFails = false;
  resume = vi.fn(() => {
    if (this.resumeFails) return Promise.reject(new Error('not allowed'));
    this.state = 'running';
    return Promise.resolve();
  });
  suspend = vi.fn(() => {
    this.state = 'suspended';
    return Promise.resolve();
  });
  close = vi.fn(() => {
    this.state = 'closed';
    return Promise.resolve();
  });
  createGain() {
    const g = { gain: new FakeParam(), connect: vi.fn(), disconnect: vi.fn() };
    this.gains.push(g);
    return g;
  }
  createBuffer() {
    return {};
  }
  createBufferSource() {
    const s: FakeContext['sources'][number] & Record<string, unknown> = {
      stopped: false,
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: (when: number, offset: number) => {
        s.started = [when, offset];
      },
      stop: () => {
        s.stopped = true;
      },
    };
    this.sources.push(s);
    return s;
  }
  decodeAudioData = vi.fn((_data: ArrayBuffer) => Promise.resolve({ duration: 74.057 }));
}

const flush = async () => {
  for (let i = 0; i < 8; i++) await Promise.resolve();
};
/** Lets time pass on the page and on the (fake) audio clock together, as in a running context. */
async function play(ctx: FakeContext, ms: number) {
  if (ctx.state === 'running') ctx.currentTime += ms / 1000;
  await vi.advanceTimersByTimeAsync(ms);
}

function setup(over: Partial<AmbientLoopOptions> = {}) {
  const ctx = new FakeContext();
  const createContext = vi.fn(() => ctx as unknown as AudioContext);
  let resolveLoad: (b: ArrayBuffer) => void = () => {};
  let rejectLoad: (e: Error) => void = () => {};
  const load = vi.fn(
    () =>
      new Promise<ArrayBuffer>((res, rej) => {
        resolveLoad = res;
        rejectLoad = rej;
      }),
  );
  const changes: string[] = [];
  const loop = new AmbientLoop({
    load,
    loopStart: 1,
    loopEnd: 73,
    volume: 0.8,
    fadeIn: 2.5,
    fadeOut: 2.5,
    fadeOutHidden: 1.2,
    createContext,
    onChange: (s) => changes.push(s.status),
    ...over,
  });
  // The page gain node is the first one created (the silent unlock source goes straight to the destination).
  const gain = () => ctx.gains[0].gain;
  const music = () => ctx.sources.filter((s) => s.loop);
  return { ctx, createContext, load, loop, gain, music, changes, resolve: () => resolveLoad(new ArrayBuffer(8)), reject: () => rejectLoad(new Error('offline')) };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('AmbientLoop', () => {
  it('is off by default and creates nothing before the visitor turns it on', () => {
    const t = setup();
    t.loop.setInView(true);
    expect(t.loop.snapshot()).toMatchObject({ status: 'off', enabled: false, audible: false });
    expect(t.createContext).not.toHaveBeenCalled();
    expect(t.load).not.toHaveBeenCalled();
  });

  it('creates and unlocks the context inside the gesture, loads once, then fades in over 2.5 s and loops 1–73 s', async () => {
    const t = setup();
    t.loop.setInView(true);
    t.loop.toggle();
    expect(t.createContext).toHaveBeenCalledTimes(1);
    expect(t.ctx.resume).toHaveBeenCalled(); // synchronously, inside the gesture
    expect(t.loop.snapshot().status).toBe('loading');
    t.resolve();
    await flush();
    // Starting: not shown as "On" until the audio clock is seen advancing.
    expect(t.loop.snapshot()).toMatchObject({ status: 'loading', enabled: true, audible: true });
    const [src] = t.music();
    expect(src).toMatchObject({ loop: true, loopStart: 1, loopEnd: 73, started: [0, 1] });
    expect(t.gain().lastRamp()).toEqual(['ramp', 0.8, 2.5]);
    expect(t.load).toHaveBeenCalledTimes(1);
    await play(t.ctx, 800);
    expect(t.loop.snapshot().status).toBe('on');
  });

  it('waits for the section: on, but silent and not playing, until it is in view', async () => {
    const t = setup();
    t.loop.toggle();
    t.resolve();
    await flush();
    expect(t.loop.snapshot()).toMatchObject({ status: 'on', audible: false });
    expect(t.music()).toHaveLength(0);
    t.loop.setInView(true);
    expect(t.music()).toHaveLength(1);
    expect(t.gain().lastRamp()?.[1]).toBe(0.8);
  });

  it('survives rapid toggling while loading: one load, and no playback if it ends switched off', async () => {
    const t = setup();
    t.loop.setInView(true);
    t.loop.toggle();
    t.loop.toggle();
    t.loop.toggle();
    t.loop.toggle();
    expect(t.load).toHaveBeenCalledTimes(1);
    t.resolve();
    await flush();
    expect(t.loop.snapshot()).toMatchObject({ status: 'off', enabled: false, audible: false });
    expect(t.music()).toHaveLength(0);
  });

  it('re-plans fades from the current level, with proportional durations', async () => {
    const t = setup();
    t.loop.setInView(true);
    t.loop.toggle();
    t.resolve();
    await flush();
    t.ctx.currentTime = 1.0; // 40% into the 2.5 s fade-in: level 0.32
    t.loop.toggle(); // off
    const calls = t.gain().calls.slice(-3);
    expect(calls[0]).toEqual(['cancel', 1]);
    expect(calls[1][0]).toBe('set');
    expect(calls[1][1]).toBeCloseTo(0.32, 5);
    expect(calls[2][0]).toBe('ramp');
    expect(calls[2][1]).toBe(0);
    expect(calls[2][2]).toBeCloseTo(1 + 1.0, 5); // 0.32 / 0.8 of the 2.5 s fade-out
    t.ctx.currentTime = 1.5; // halfway down: 0.16
    t.loop.toggle(); // on again
    const back = t.gain().calls.slice(-2);
    expect(back[0][1]).toBeCloseTo(0.16, 5);
    expect(back[1][1]).toBe(0.8);
    expect(back[1][2]).toBeCloseTo(1.5 + 2.5 * (0.64 / 0.8), 5);
    expect(t.music()).toHaveLength(1); // the same loop continues; it is never restarted
  });

  it('fades out when the section leaves the view, then suspends; resumes on return', async () => {
    const t = setup();
    t.loop.setInView(true);
    t.loop.toggle();
    t.resolve();
    await flush();
    t.ctx.currentTime = 5;
    t.loop.setInView(false);
    expect(t.gain().lastRamp()).toEqual(['ramp', 0, 7.5]);
    expect(t.loop.snapshot()).toMatchObject({ status: 'on', enabled: true, audible: false });
    await vi.advanceTimersByTimeAsync(2700);
    expect(t.ctx.suspend).toHaveBeenCalledTimes(1);
    expect(t.ctx.state).toBe('suspended');
    t.ctx.currentTime = 7.6; // a suspended context's clock stops just after the fade
    t.loop.setInView(true);
    expect(t.ctx.resume).toHaveBeenCalled();
    expect(t.gain().lastRamp()?.[1]).toBe(0.8);
  });

  it('cancels a pending suspend when the music is wanted again before the fade ends', async () => {
    const t = setup();
    t.loop.setInView(true);
    t.loop.toggle();
    t.resolve();
    await flush();
    t.ctx.currentTime = 3; // fully faded in
    t.loop.setInView(false);
    await vi.advanceTimersByTimeAsync(1000);
    t.ctx.currentTime = 4;
    t.loop.setInView(true);
    await vi.advanceTimersByTimeAsync(5000);
    expect(t.ctx.suspend).not.toHaveBeenCalled();
  });

  it('goes quiet faster when the page is hidden, and comes back only if sound is still on', async () => {
    const t = setup();
    t.loop.setInView(true);
    t.loop.toggle();
    t.resolve();
    await flush();
    t.ctx.currentTime = 10;
    t.loop.setPageVisible(false);
    expect(t.gain().lastRamp()).toEqual(['ramp', 0, 11.2]);
    await vi.advanceTimersByTimeAsync(1500);
    expect(t.ctx.state).toBe('suspended');
    t.loop.setPageVisible(true);
    expect(t.loop.snapshot().audible).toBe(true);
    t.loop.toggle(); // the visitor turns it off
    t.loop.setPageVisible(false);
    t.loop.setPageVisible(true);
    expect(t.loop.snapshot()).toMatchObject({ status: 'off', enabled: false, audible: false });
  });

  it('turns off and reports an error when loading fails; the next toggle retries', async () => {
    const t = setup();
    t.loop.setInView(true);
    t.loop.toggle();
    t.reject();
    await flush();
    expect(t.loop.snapshot()).toMatchObject({ status: 'error', enabled: false, audible: false, failures: 1 });
    t.loop.toggle();
    expect(t.load).toHaveBeenCalledTimes(2);
    expect(t.createContext).toHaveBeenCalledTimes(1); // the context is reused
    t.resolve();
    await flush();
    await play(t.ctx, 800);
    expect(t.loop.snapshot()).toMatchObject({ status: 'on', enabled: true, audible: true });
  });

  it('also reports an error when the file cannot be decoded', async () => {
    const t = setup();
    t.ctx.decodeAudioData = vi.fn(() => Promise.reject(new Error('EncodingError')));
    t.loop.setInView(true);
    t.loop.toggle();
    t.resolve();
    await flush();
    expect(t.loop.snapshot().status).toBe('error');
  });

  it('supports Safari’s callback-only decodeAudioData', async () => {
    const t = setup();
    t.ctx.decodeAudioData = vi.fn(((_d: ArrayBuffer, ok: (b: unknown) => void) => {
      ok({ duration: 74 });
      return undefined;
    }) as unknown as FakeContext['decodeAudioData']);
    t.loop.setInView(true);
    t.loop.toggle();
    t.resolve();
    await flush();
    await play(t.ctx, 800);
    expect(t.loop.snapshot().status).toBe('on');
  });

  it('reports "unsupported" where Web Audio is missing, and the toggle does nothing', () => {
    const t = setup({ createContext: () => null });
    t.loop.toggle();
    expect(t.loop.snapshot()).toMatchObject({ status: 'unsupported', enabled: false, audible: false });
    expect(t.load).not.toHaveBeenCalled();
  });

  it('waits for the next tap or key when the browser refuses to resume outside a gesture', async () => {
    const t = setup();
    t.loop.setInView(true);
    t.loop.toggle();
    t.resolve();
    await flush();
    t.loop.setInView(false);
    await vi.advanceTimersByTimeAsync(3000);
    t.ctx.resumeFails = true;
    t.loop.setInView(true);
    await flush();
    expect(t.ctx.state).toBe('suspended');
    t.ctx.resumeFails = false;
    document.dispatchEvent(new Event('pointerdown'));
    await flush();
    expect(t.ctx.state).toBe('running');
  });

  it('releases everything on dispose and ignores a load that finishes afterwards', async () => {
    const t = setup();
    t.loop.setInView(true);
    t.loop.toggle();
    t.loop.dispose();
    t.resolve();
    await flush();
    expect(t.ctx.close).toHaveBeenCalled();
    expect(t.music()).toHaveLength(0);
    t.loop.toggle();
    expect(t.load).toHaveBeenCalledTimes(1);
  });

  it('stops the loop and closes the context when disposed while playing', async () => {
    const t = setup();
    t.loop.setInView(true);
    t.loop.toggle();
    t.resolve();
    await flush();
    t.loop.dispose();
    expect(t.music()[0].stopped).toBe(true);
    expect(t.ctx.state).toBe('closed');
  });
});

describe('dataUriToArrayBuffer', () => {
  it('decodes a base64 data URI to its bytes, and refuses anything else', () => {
    const bytes = new Uint8Array(dataUriToArrayBuffer(['data:audio/mpeg;base64', btoa('\xff\xfbAB')].join(',')));
    expect([...bytes]).toEqual([0xff, 0xfb, 0x41, 0x42]);
    expect(() => dataUriToArrayBuffer('data:audio/mpeg,plain')).toThrow();
  });
});

describe('AmbientLoop on Safari (iOS behaviours, emulated)', () => {
  const nav = navigator as Navigator & { audioSession?: { type: string } };
  afterEach(() => {
    delete nav.audioSession;
  });

  it('plays as media ("playback") once the visitor turns sound on, so Silent Mode does not mute it; hands the session back when off', async () => {
    nav.audioSession = { type: 'auto' };
    const t = setup();
    t.loop.setInView(true);
    expect(nav.audioSession.type).toBe('auto'); // nothing changes before the visitor asks
    t.loop.toggle();
    expect(nav.audioSession.type).toBe('playback'); // set inside the gesture
    t.resolve();
    await flush();
    await play(t.ctx, 800);
    t.loop.toggle(); // off
    expect(nav.audioSession.type).toBe('playback'); // still fading out
    await play(t.ctx, 2700);
    expect(t.ctx.state).toBe('suspended');
    expect(nav.audioSession.type).toBe('auto');
  });

  it('keeps the context it unlocked running while the music loads, instead of suspending it before playback', async () => {
    const t = setup();
    t.loop.setInView(true);
    t.loop.toggle();
    await play(t.ctx, 3000); // a slow phone connection
    expect(t.ctx.suspend).not.toHaveBeenCalled();
    expect(t.ctx.state).toBe('running');
    t.resolve();
    await flush();
    await play(t.ctx, 800);
    expect(t.loop.snapshot().status).toBe('on');
    expect(t.ctx.resume).toHaveBeenCalledTimes(1); // only the one inside the tap
  });

  it('shows "blocked" (Off) when the audio clock does not advance, and the next press resumes instead of turning off', async () => {
    const t = setup();
    t.loop.setInView(true);
    t.loop.toggle();
    t.resolve();
    await flush();
    await vi.advanceTimersByTimeAsync(800); // the clock stood still
    expect(t.loop.snapshot()).toMatchObject({ status: 'blocked', enabled: true });
    const resumes = t.ctx.resume.mock.calls.length;
    t.loop.toggle(); // the visitor presses Sound again
    expect(t.ctx.resume.mock.calls.length).toBeGreaterThan(resumes); // resumed inside this gesture
    expect(t.loop.snapshot().enabled).toBe(true);
    await play(t.ctx, 800);
    expect(t.loop.snapshot().status).toBe('on');
  });

  it('shows "blocked" when Safari leaves a resume pending after the page returns, and any tap resumes it', async () => {
    const t = setup();
    t.loop.setInView(true);
    t.loop.toggle();
    t.resolve();
    await flush();
    await play(t.ctx, 800);
    t.loop.setPageVisible(false);
    await play(t.ctx, 1500);
    expect(t.ctx.state).toBe('suspended');
    const original = t.ctx.resume;
    t.ctx.resume = vi.fn(() => new Promise<void>(() => {})); // never settles, stays suspended
    t.loop.setPageVisible(true);
    await vi.advanceTimersByTimeAsync(800);
    expect(t.loop.snapshot().status).toBe('blocked');
    t.ctx.resume = original;
    document.dispatchEvent(new Event('pointerdown'));
    await flush();
    await play(t.ctx, 800);
    expect(t.loop.snapshot().status).toBe('on');
  });

  it('reports an interruption (a call, Siri) as "blocked" rather than "On"', async () => {
    const t = setup();
    t.loop.setInView(true);
    t.loop.toggle();
    t.resolve();
    await flush();
    await play(t.ctx, 800);
    (t.ctx as unknown as { state: string }).state = 'interrupted';
    t.ctx.onstatechange?.();
    expect(t.loop.snapshot().status).toBe('blocked');
  });
});
