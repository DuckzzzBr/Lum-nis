/** Synthesised sound effects (prototype set; replaced in phase E). */

export interface SfxSettings {
  readonly sfx: boolean;
  readonly sfxVol: number;
}

export interface Sfx {
  tick(): void;
  place(): void;
  remove(): void;
  win(): void;
}

export function createSfx(settings: SfxSettings): Sfx {
  let ac: AudioContext | undefined;

  function context(): AudioContext | undefined {
    if (!ac) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      try {
        if (AC) ac = new AC();
      } catch {
        return undefined;
      }
    }
    if (ac?.state === 'suspended') void ac.resume();
    return ac;
  }

  function tone(freq: number, delay: number, dur: number, type: OscillatorType, vol: number) {
    const a = context();
    if (!a) return;
    const o = a.createOscillator();
    const g = a.createGain();
    const t = a.currentTime + delay;
    const v = Math.max(0.0002, (vol * settings.sfxVol) / 100);
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  const on = () => settings.sfx && settings.sfxVol > 0;

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && ac?.state === 'running') void ac.suspend();
  });

  return {
    tick: () => on() && tone(620, 0, 0.08, 'triangle', 0.25),
    place: () => {
      if (!on()) return;
      tone(523, 0, 0.28, 'sine', 0.28);
      tone(784, 0.07, 0.32, 'sine', 0.2);
    },
    remove: () => on() && tone(330, 0, 0.16, 'triangle', 0.22),
    win: () => {
      if (on()) [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.65, 'sine', 0.24));
    },
  };
}

/** Haptics, if the device supports them and the player allows them. */
export function vibrate(settings: { readonly vib: boolean }, pattern: number | number[]): void {
  if (!settings.vib || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Some browsers throw when vibration is blocked; it is never essential.
  }
}
