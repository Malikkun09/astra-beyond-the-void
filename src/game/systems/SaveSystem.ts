import type { GraphicsQuality, ShipLiveryId } from '../core/GameConfig';

export const SAVE_SCHEMA_VERSION = 1;
const PROGRESS_STORAGE_KEY = 'astra_beyond_the_void_progress_v1';
const SETTINGS_STORAGE_KEY = 'astra_beyond_the_void_settings_v1';

export interface DiscoveryRecord {
  id: string;
  discoveredAt: string; // In-game stardate string
  scannedSectorId: string;
}

export interface SavedProgress {
  version: number;
  updatedAt: string;
  shipPosition: [number, number, number];
  shipEuler: [number, number, number];
  currentSectorId: string;
  selectedWaypointId: string | null;
  credits: number;
  distanceTravelled: number;
  discoveries: Record<string, DiscoveryRecord>;
  completedMissionIds: string[];
  activeMissionId: string | null;
  unlockedLiveries: ShipLiveryId[];
  selectedLivery: ShipLiveryId;
}

export interface SavedSettings {
  version: number;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  graphicsQuality: GraphicsQuality;
  motionEffects: boolean;
  mouseSensitivity: number;
  cameraDistance: number;
  invertY: boolean;
}

export const DEFAULT_SETTINGS: SavedSettings = {
  version: SAVE_SCHEMA_VERSION,
  masterVolume: 0.72,
  musicVolume: 0.58,
  sfxVolume: 0.8,
  graphicsQuality: 'medium',
  motionEffects: true,
  mouseSensitivity: 1.0,
  cameraDistance: 12.5,
  invertY: false,
};

function isFiniteTuple3(value: unknown): value is [number, number, number] {
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    value.every((n) => typeof n === 'number' && Number.isFinite(n))
  );
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function isValidQuality(q: unknown): q is GraphicsQuality {
  return q === 'low' || q === 'medium' || q === 'high';
}

function isValidLivery(l: unknown): l is ShipLiveryId {
  return l === 'cerulean' || l === 'solaris' || l === 'void-violet' || l === 'aurora';
}

export function validateProgress(raw: unknown): SavedProgress | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.version !== 'number' || obj.version > SAVE_SCHEMA_VERSION) return null;
  if (!isFiniteTuple3(obj.shipPosition) || !isFiniteTuple3(obj.shipEuler)) return null;
  if (typeof obj.currentSectorId !== 'string') return null;

  const discoveries: Record<string, DiscoveryRecord> = {};
  if (obj.discoveries && typeof obj.discoveries === 'object') {
    for (const [key, entry] of Object.entries(obj.discoveries as Record<string, unknown>)) {
      if (
        entry &&
        typeof entry === 'object' &&
        typeof (entry as DiscoveryRecord).id === 'string' &&
        typeof (entry as DiscoveryRecord).discoveredAt === 'string' &&
        typeof (entry as DiscoveryRecord).scannedSectorId === 'string'
      ) {
        discoveries[key] = entry as DiscoveryRecord;
      }
    }
  }

  const completedMissionIds = Array.isArray(obj.completedMissionIds)
    ? obj.completedMissionIds.filter((x): x is string => typeof x === 'string')
    : [];

  const unlockedLiveriesRaw = Array.isArray(obj.unlockedLiveries)
    ? obj.unlockedLiveries.filter(isValidLivery)
    : [];
  const unlockedLiveries: ShipLiveryId[] = unlockedLiveriesRaw.includes('cerulean')
    ? unlockedLiveriesRaw
    : ['cerulean', ...unlockedLiveriesRaw];

  const selectedLivery: ShipLiveryId =
    isValidLivery(obj.selectedLivery) && unlockedLiveries.includes(obj.selectedLivery)
      ? obj.selectedLivery
      : 'cerulean';

  return {
    version: SAVE_SCHEMA_VERSION,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    shipPosition: obj.shipPosition,
    shipEuler: obj.shipEuler,
    currentSectorId: obj.currentSectorId,
    selectedWaypointId: typeof obj.selectedWaypointId === 'string' ? obj.selectedWaypointId : null,
    credits: typeof obj.credits === 'number' && Number.isFinite(obj.credits) ? Math.max(0, obj.credits) : 0,
    distanceTravelled:
      typeof obj.distanceTravelled === 'number' && Number.isFinite(obj.distanceTravelled)
        ? Math.max(0, obj.distanceTravelled)
        : 0,
    discoveries,
    completedMissionIds,
    activeMissionId: typeof obj.activeMissionId === 'string' ? obj.activeMissionId : null,
    unlockedLiveries,
    selectedLivery,
  };
}

export function validateSettings(raw: unknown): SavedSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const obj = raw as Record<string, unknown>;
  return {
    version: SAVE_SCHEMA_VERSION,
    masterVolume:
      typeof obj.masterVolume === 'number' && Number.isFinite(obj.masterVolume)
        ? clamp(obj.masterVolume, 0, 1)
        : DEFAULT_SETTINGS.masterVolume,
    musicVolume:
      typeof obj.musicVolume === 'number' && Number.isFinite(obj.musicVolume)
        ? clamp(obj.musicVolume, 0, 1)
        : DEFAULT_SETTINGS.musicVolume,
    sfxVolume:
      typeof obj.sfxVolume === 'number' && Number.isFinite(obj.sfxVolume)
        ? clamp(obj.sfxVolume, 0, 1)
        : DEFAULT_SETTINGS.sfxVolume,
    graphicsQuality: isValidQuality(obj.graphicsQuality)
      ? obj.graphicsQuality
      : DEFAULT_SETTINGS.graphicsQuality,
    motionEffects:
      typeof obj.motionEffects === 'boolean' ? obj.motionEffects : DEFAULT_SETTINGS.motionEffects,
    mouseSensitivity:
      typeof obj.mouseSensitivity === 'number' && Number.isFinite(obj.mouseSensitivity)
        ? clamp(obj.mouseSensitivity, 0.3, 2.5)
        : DEFAULT_SETTINGS.mouseSensitivity,
    cameraDistance:
      typeof obj.cameraDistance === 'number' && Number.isFinite(obj.cameraDistance)
        ? clamp(obj.cameraDistance, 7, 22)
        : DEFAULT_SETTINGS.cameraDistance,
    invertY: typeof obj.invertY === 'boolean' ? obj.invertY : DEFAULT_SETTINGS.invertY,
  };
}

class SaveSystem {
  private getStorage(): Storage | null {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage;
      }
    } catch {
      return null;
    }
    return null;
  }

  hasProgress(): boolean {
    return this.loadProgress() !== null;
  }

  loadProgress(): SavedProgress | null {
    const storage = this.getStorage();
    if (!storage) return null;
    try {
      const text = storage.getItem(PROGRESS_STORAGE_KEY);
      if (!text) return null;
      const parsed: unknown = JSON.parse(text);
      return validateProgress(parsed);
    } catch {
      return null;
    }
  }

  saveProgress(progress: SavedProgress): boolean {
    const storage = this.getStorage();
    if (!storage) return false;
    try {
      const payload: SavedProgress = {
        ...progress,
        version: SAVE_SCHEMA_VERSION,
        updatedAt: new Date().toISOString(),
      };
      storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  clearProgress(): void {
    const storage = this.getStorage();
    if (!storage) return;
    try {
      storage.removeItem(PROGRESS_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }

  loadSettings(): SavedSettings {
    const storage = this.getStorage();
    if (!storage) return { ...DEFAULT_SETTINGS };
    try {
      const text = storage.getItem(SETTINGS_STORAGE_KEY);
      if (!text) return { ...DEFAULT_SETTINGS };
      const parsed: unknown = JSON.parse(text);
      return validateSettings(parsed);
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  saveSettings(settings: SavedSettings): boolean {
    const storage = this.getStorage();
    if (!storage) return false;
    try {
      storage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({ ...settings, version: SAVE_SCHEMA_VERSION }),
      );
      return true;
    } catch {
      return false;
    }
  }
}

export const saveSystem = new SaveSystem();
