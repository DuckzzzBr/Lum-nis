/**
 * PLACEHOLDER MUSIC. A small generative ambient pad synthesised with Web Audio, written
 * for this project, so it carries no third-party rights. It stands in until the game
 * has a licensed or original soundtrack (see CREDITS.md). Nothing is downloaded.
 *
 * The interface (start/stop/setVolume) is what the real soundtrack player will keep.
 */

type Chord = readonly number[];

// D major: Dmaj9, Bm7, Gmaj7, A6sus. MIDI note numbers.
const PROGRESSION: readonly Chord[] = [
  [50, 57, 61, 64, 66],
  [47, 54, 57, 62, 66],
  [43, 54, 59, 62, 66],
  [45, 52, 57, 62, 64],
];
const CHORD_SECONDS = 6;
const LOOKAHEAD = 1.5;

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export interface MusicPlayer {
  start(): void;
  stop(): void;
  setVolume(v: number): void;
  readonly playing: boolean;
}

export function createPlaceholderMusic(): MusicPlayer {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let bus: BiquadFilterNode | null = null;
  let timer = 0;
  let nextAt = 0;
  let index = 0;
  let volume = 0.55;
  let playing = false;

  function ensure(): AudioContext | null {
    if (ctx) return ctx;
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    bus = ctx.createBiquadFilter();
    bus.type = 'lowpass';
    bus.frequency.value = 1400;
    bus.Q.value = 0.4;
    bus.connect(master);
    master.connect(ctx.destination);
    return ctx;
  }

  function voice(freq: number, at: number, dur: number, gain: number, type: OscillatorType, detune = 0) {
    const c = ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gain, at + dur * 0.3);
    g.gain.setTargetAtTime(0.0001, at + dur * 0.75, dur * 0.12);
    o.connect(g).connect(bus!);
    o.start(at);
    o.stop(at + dur * 1.4);
  }

  function chime(freq: number, at: number) {
    const c = ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.05, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 2.4);
    o.connect(g).connect(master!);
    o.start(at);
    o.stop(at + 2.5);
  }

  function schedule() {
    const c = ctx!;
    while (nextAt < c.currentTime + LOOKAHEAD) {
      const chord = PROGRESSION[index % PROGRESSION.length]!;
      const dur = CHORD_SECONDS * 1.25; // overlap so chords cross-fade
      chord.forEach((n, i) => {
        voice(hz(n), nextAt, dur, i === 0 ? 0.07 : 0.035, i === 0 ? 'sine' : 'triangle');
        if (i > 0) voice(hz(n), nextAt, dur, 0.02, 'sine', 7);
      });
      // A few soft chimes from the chord, an octave up, on a fixed pattern.
      const top = chord.slice(1);
      [0.5, 2.25, 3.5].forEach((t, k) => {
        if ((index + k) % 2 === 0) chime(hz(top[(index + k) % top.length]! + 12), nextAt + t);
      });
      nextAt += CHORD_SECONDS;
      index++;
    }
  }

  function onVisibility() {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend();
    else if (playing) void ctx.resume();
  }
  document.addEventListener('visibilitychange', onVisibility);

  return {
    start() {
      if (playing) return;
      const c = ensure();
      if (!c) return;
      playing = true;
      void c.resume();
      nextAt = Math.max(nextAt, c.currentTime + 0.05);
      schedule();
      timer = window.setInterval(schedule, 500);
      master!.gain.cancelScheduledValues(c.currentTime);
      master!.gain.setTargetAtTime(volume, c.currentTime, 0.6);
    },
    stop() {
      if (!playing || !ctx) return;
      playing = false;
      window.clearInterval(timer);
      const c = ctx;
      master!.gain.cancelScheduledValues(c.currentTime);
      master!.gain.setTargetAtTime(0, c.currentTime, 0.15);
      window.setTimeout(() => {
        if (!playing) void c.suspend();
      }, 900);
    },
    setVolume(v: number) {
      volume = Math.max(0, Math.min(1, v));
      if (playing && ctx && master) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.1);
    },
    get playing() {
      return playing;
    },
  };
}
