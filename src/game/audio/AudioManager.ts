import { Howl, Howler } from 'howler';
import { useSettingsStore } from '../../store/settingsStore';

type CueName =
  | 'ui-click'
  | 'ui-open'
  | 'scanner-pulse'
  | 'discovery'
  | 'mission-complete'
  | 'dock'
  | 'collision';

/**
 * Encodes a mono Float32 PCM buffer into a compact WAV data URL for Howler playback,
 * keeping synthesis lightweight (<5ms) while avoiding broken external audio URLs.
 */
function encodeWavDataUrl(samples: Float32Array, sampleRate = 11025): string {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  const bytes = new Uint8Array(buffer);
  const parts: string[] = [];
  const chunkSize = 0x4000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)));
  }
  return `data:audio/wav;base64,${btoa(parts.join(''))}`;
}

function synthTone(
  durationSec: number,
  generator: (t: number, progress: number) => number,
  sampleRate = 11025,
): string {
  const count = Math.floor(durationSec * sampleRate);
  const samples = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const t = i / sampleRate;
    const p = i / count;
    samples[i] = generator(t, p);
  }
  return encodeWavDataUrl(samples, sampleRate);
}

function createCueHowl(name: CueName): Howl {
  switch (name) {
    case 'ui-click':
      return new Howl({
        src: [
          synthTone(0.07, (t, p) => {
            const env = (1 - p) * (1 - p);
            return Math.sin(2 * Math.PI * (680 + p * 180) * t) * env * 0.28;
          }),
        ],
      });
    case 'ui-open':
      return new Howl({
        src: [
          synthTone(0.15, (t, p) => {
            const env = Math.sin(p * Math.PI) * (1 - p * 0.4);
            return (
              (Math.sin(2 * Math.PI * (420 + p * 260) * t) * 0.6 +
                Math.sin(2 * Math.PI * (630 + p * 320) * t) * 0.4) *
              env *
              0.24
            );
          }),
        ],
      });
    case 'scanner-pulse':
      return new Howl({
        src: [
          synthTone(0.65, (t, p) => {
            const env = Math.pow(1 - p, 1.5) * Math.min(1, p * 18);
            const freq = 260 + 540 * Math.pow(1 - p, 1.4);
            return (
              (Math.sin(2 * Math.PI * freq * t) * 0.65 +
                Math.sin(2 * Math.PI * freq * 1.5 * t) * 0.35) *
              env *
              0.35
            );
          }),
        ],
      });
    case 'discovery':
      return new Howl({
        src: [
          synthTone(0.85, (t, p) => {
            const env = Math.pow(1 - p, 1.2) * Math.min(1, p * 15);
            const n1 = Math.sin(2 * Math.PI * 523.25 * t);
            const n2 = p > 0.14 ? Math.sin(2 * Math.PI * 659.25 * t) : 0;
            const n3 = p > 0.28 ? Math.sin(2 * Math.PI * 783.99 * t) : 0;
            const n4 = p > 0.42 ? Math.sin(2 * Math.PI * 1046.5 * t) : 0;
            return (n1 * 0.35 + n2 * 0.3 + n3 * 0.28 + n4 * 0.24) * env * 0.38;
          }),
        ],
      });
    case 'mission-complete':
      return new Howl({
        src: [
          synthTone(1.0, (t, p) => {
            const env = Math.pow(1 - p, 1.1) * Math.min(1, p * 14);
            const chord =
              Math.sin(2 * Math.PI * 440 * t) * 0.3 +
              (p > 0.16 ? Math.sin(2 * Math.PI * 554.37 * t) * 0.3 : 0) +
              (p > 0.32 ? Math.sin(2 * Math.PI * 659.25 * t) * 0.3 : 0) +
              (p > 0.48 ? Math.sin(2 * Math.PI * 880 * t) * 0.32 : 0);
            return chord * env * 0.42;
          }),
        ],
      });
    case 'dock':
      return new Howl({
        src: [
          synthTone(0.5, (t, p) => {
            const env = Math.sin(p * Math.PI);
            const freq = 180 + (p > 0.5 ? 240 : 120);
            return (
              (Math.sin(2 * Math.PI * freq * t) + Math.sin(2 * Math.PI * freq * 0.5 * t) * 0.6) *
              env *
              0.26
            );
          }),
        ],
      });
    case 'collision':
      return new Howl({
        src: [
          synthTone(0.24, (t, p) => {
            const env = Math.pow(1 - p, 2.2);
            const rumble = Math.sin(2 * Math.PI * (95 - p * 45) * t);
            const noise = (Math.sin(t * 9431.2) * 43758.5453) % 1;
            return (rumble * 0.75 + noise * 0.25) * env * 0.4;
          }),
        ],
      });
  }
}

/**
 * Modular atmospheric AudioManager built on Howler + Web Audio engine synth.
 * Synthesizes cues lazily to keep click/launch interactions instantaneous
 * and strictly honors browser autoplay rules.
 */
export class AudioManager {
  private initialized = false;
  private cues = new Map<CueName, Howl>();
  private ambientMusic: Howl | null = null;
  private audioCtx: AudioContext | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private unsubscribeSettings: (() => void) | null = null;

  unlockAndStart(): void {
    if (typeof window === 'undefined') return;
    if (this.initialized) {
      if (this.audioCtx?.state === 'suspended') {
        void this.audioCtx.resume();
      }
      if (this.ambientMusic && !this.ambientMusic.playing()) {
        this.ambientMusic.play();
      }
      return;
    }

    this.initialized = true;
    this.initEngineSynth();
    this.applyVolumes();

    this.unsubscribeSettings = useSettingsStore.subscribe(() => {
      this.applyVolumes();
    });

    // Defer ambient pad synthesis slightly so UI button clicks stay instant
    window.setTimeout(() => {
      if (!this.initialized || this.ambientMusic) return;
      const ambientUrl = synthTone(
        2.8,
        (t, p) => {
          const env = Math.sin(p * Math.PI);
          const pad =
            Math.sin(2 * Math.PI * 65.41 * t) * 0.28 +
            Math.sin(2 * Math.PI * 98.0 * t + 0.6) * 0.2 +
            Math.sin(2 * Math.PI * 130.81 * t) * 0.14;
          return pad * (0.45 + 0.55 * env) * 0.34;
        },
        8000,
      );
      this.ambientMusic = new Howl({
        src: [ambientUrl],
        loop: true,
        volume: useSettingsStore.getState().musicVolume * 0.45,
      });
      this.ambientMusic.play();
    }, 60);
  }

  private initEngineSynth(): void {
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      const ctx = new AudioCtor();
      this.audioCtx = ctx;

      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 54;

      const subOsc = ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.value = 36;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      filter.Q.value = 2.2;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      osc.connect(filter);
      subOsc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      subOsc.start();

      this.engineOsc = osc;
      this.engineSubOsc = subOsc;
      this.engineFilter = filter;
      this.engineGain = gain;
    } catch {
      // Skip Web Audio engine synth when unsupported
    }
  }

  playCue(name: CueName): void {
    if (!this.initialized) return;
    let howl = this.cues.get(name);
    if (!howl) {
      howl = createCueHowl(name);
      this.cues.set(name, howl);
    }
    const { masterVolume, sfxVolume } = useSettingsStore.getState();
    howl.volume(masterVolume * sfxVolume * 0.65);
    howl.play();
  }

  updateEngine(speedNormalized: number, isBoosting: boolean, active: boolean): void {
    if (
      !this.audioCtx ||
      !this.engineGain ||
      !this.engineOsc ||
      !this.engineSubOsc ||
      !this.engineFilter
    ) {
      return;
    }
    const { masterVolume, sfxVolume } = useSettingsStore.getState();
    const now = this.audioCtx.currentTime;
    const baseVol = active
      ? masterVolume * sfxVolume * (0.025 + speedNormalized * 0.065 + (isBoosting ? 0.04 : 0))
      : 0;
    const targetFreq = 48 + speedNormalized * 58 + (isBoosting ? 36 : 0);
    const targetCutoff = 160 + speedNormalized * 340 + (isBoosting ? 320 : 0);

    this.engineGain.gain.setTargetAtTime(baseVol, now, 0.08);
    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
    this.engineSubOsc.frequency.setTargetAtTime(targetFreq * 0.5, now, 0.08);
    this.engineFilter.frequency.setTargetAtTime(targetCutoff, now, 0.08);
  }

  applyVolumes(): void {
    const { masterVolume, musicVolume, sfxVolume } = useSettingsStore.getState();
    Howler.volume(masterVolume);
    if (this.ambientMusic) {
      this.ambientMusic.volume(musicVolume * 0.45);
    }
    for (const cue of this.cues.values()) {
      cue.volume(sfxVolume * 0.65);
    }
  }

  dispose(): void {
    this.unsubscribeSettings?.();
    this.ambientMusic?.unload();
    for (const cue of this.cues.values()) {
      cue.unload();
    }
    this.cues.clear();
    try {
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
      void this.audioCtx?.close();
    } catch {
      // ignore
    }
    this.initialized = false;
  }
}

export const audioManager = new AudioManager();
