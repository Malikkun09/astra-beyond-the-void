import { create } from 'zustand';
import type { GraphicsQuality } from '../game/core/GameConfig';
import { DEFAULT_SETTINGS, saveSystem } from '../game/systems/SaveSystem';
import type { SavedSettings } from '../game/systems/SaveSystem';

interface SettingsState extends SavedSettings {
  setMasterVolume: (value: number) => void;
  setMusicVolume: (value: number) => void;
  setSfxVolume: (value: number) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  setMotionEffects: (enabled: boolean) => void;
  setMouseSensitivity: (value: number) => void;
  setCameraDistance: (value: number) => void;
  setInvertY: (invert: boolean) => void;
  resetSettings: () => void;
}

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = String(
      ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    );
    const loseExt = gl.getExtension('WEBGL_lose_context');
    loseExt?.loseContext();
    return /swiftshader|llvmpipe|software|basic render driver/i.test(renderer);
  } catch {
    return false;
  }
}

function detectInitialSettings(): SavedSettings {
  const loaded = saveSystem.loadSettings();
  if (typeof window !== 'undefined') {
    try {
      const hasSaved = window.localStorage.getItem('astra_beyond_the_void_settings_v1') !== null;
      if (!hasSaved) {
        const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
        const softwareGpu = detectSoftwareWebGL();
        return {
          ...loaded,
          motionEffects: reduced ? false : loaded.motionEffects,
          graphicsQuality: softwareGpu ? 'low' : loaded.graphicsQuality,
        };
      }
    } catch {
      // ignore
    }
  }
  return loaded;
}

const initial = detectInitialSettings();

function persist(next: SettingsState): void {
  saveSystem.saveSettings({
    version: next.version,
    masterVolume: next.masterVolume,
    musicVolume: next.musicVolume,
    sfxVolume: next.sfxVolume,
    graphicsQuality: next.graphicsQuality,
    motionEffects: next.motionEffects,
    mouseSensitivity: next.mouseSensitivity,
    cameraDistance: next.cameraDistance,
    invertY: next.invertY,
  });
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...initial,
  setMasterVolume: (value) => {
    set({ masterVolume: Math.min(1, Math.max(0, value)) });
    persist(get());
  },
  setMusicVolume: (value) => {
    set({ musicVolume: Math.min(1, Math.max(0, value)) });
    persist(get());
  },
  setSfxVolume: (value) => {
    set({ sfxVolume: Math.min(1, Math.max(0, value)) });
    persist(get());
  },
  setGraphicsQuality: (graphicsQuality) => {
    set({ graphicsQuality });
    persist(get());
  },
  setMotionEffects: (motionEffects) => {
    set({ motionEffects });
    persist(get());
  },
  setMouseSensitivity: (value) => {
    set({ mouseSensitivity: Math.min(2.5, Math.max(0.3, value)) });
    persist(get());
  },
  setCameraDistance: (value) => {
    set({ cameraDistance: Math.min(22, Math.max(7, value)) });
    persist(get());
  },
  setInvertY: (invertY) => {
    set({ invertY });
    persist(get());
  },
  resetSettings: () => {
    set({ ...DEFAULT_SETTINGS });
    persist(get());
  },
}));
