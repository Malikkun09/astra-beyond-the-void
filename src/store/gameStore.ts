import * as THREE from 'three';
import { create } from 'zustand';
import { POINTS_OF_INTEREST } from '../data/discoveries';
import { INITIAL_MISSIONS } from '../data/missions';
import { FLIGHT_CONFIG } from '../game/core/GameConfig';
import type { CameraMode, GameScreen, ShipLiveryId } from '../game/core/GameConfig';
import { gameEvents } from '../game/core/GameEvents';
import { resetShipRuntime, shipRuntime } from '../game/core/ShipTelemetry';
import { saveSystem } from '../game/systems/SaveSystem';
import type { DiscoveryRecord } from '../game/systems/SaveSystem';
import { useMissionStore } from './missionStore';

export type OverlayPanel =
  | null
  | 'map'
  | 'database'
  | 'settings'
  | 'controls'
  | 'about'
  | 'missions';

export interface HudNotification {
  id: string;
  title: string;
  detail?: string;
  tone: 'cyan' | 'amber' | 'violet';
  createdAt: number;
}

interface GameState {
  screen: GameScreen;
  activeOverlay: OverlayPanel;
  cameraMode: CameraMode;
  pointerLocked: boolean;
  hasSavedExpedition: boolean;
  currentSectorId: string;
  selectedWaypointId: string | null;
  credits: number;
  discoveries: Record<string, DiscoveryRecord>;
  detectedPoiIds: string[];
  unlockedLiveries: ShipLiveryId[];
  selectedLivery: ShipLiveryId;
  notifications: HudNotification[];
  dockedStationId: string | null;
  // Actions
  startNewExpedition: () => void;
  continueExpedition: () => void;
  returnToMenu: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  setActiveOverlay: (panel: OverlayPanel) => void;
  toggleOverlay: (panel: Exclude<OverlayPanel, null>) => void;
  toggleCameraMode: () => void;
  setCameraMode: (mode: CameraMode) => void;
  setPointerLocked: (locked: boolean) => void;
  setCurrentSector: (sectorId: string) => void;
  setSelectedWaypoint: (targetId: string | null) => void;
  registerDetectedPois: (ids: string[]) => void;
  recordDiscovery: (poiId: string) => boolean;
  dockAtStation: (stationId: string) => void;
  undockFromStation: () => void;
  selectLivery: (livery: ShipLiveryId) => void;
  pushNotification: (title: string, detail?: string, tone?: 'cyan' | 'amber' | 'violet') => void;
  dismissNotification: (id: string) => void;
  saveCurrentProgress: () => void;
}

function formatStardate(): string {
  const now = new Date();
  const year = 2421;
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86_400_000,
  );
  const tenths = Math.floor((now.getHours() * 60 + now.getMinutes()) / 144);
  return `${year}.${String(dayOfYear).padStart(3, '0')}.${tenths}`;
}

const tempEuler = new THREE.Euler(0, 0, 0, 'YXZ');

export const useGameStore = create<GameState>((set, get) => ({
  screen: 'menu',
  activeOverlay: null,
  cameraMode: 'cinematic',
  pointerLocked: false,
  hasSavedExpedition: saveSystem.hasProgress(),
  currentSectorId: 'sec-01',
  selectedWaypointId: 'poi-helios-buoy',
  credits: 0,
  discoveries: {},
  detectedPoiIds: [],
  unlockedLiveries: ['cerulean'],
  selectedLivery: 'cerulean',
  notifications: [],
  dockedStationId: null,

  startNewExpedition: () => {
    saveSystem.clearProgress();
    resetShipRuntime();
    useMissionStore.getState().resetMissions();
    set({
      screen: 'playing',
      activeOverlay: null,
      cameraMode: 'third-person',
      hasSavedExpedition: true,
      currentSectorId: 'sec-01',
      selectedWaypointId: INITIAL_MISSIONS[0].targetWaypointId ?? null,
      credits: 0,
      discoveries: {},
      detectedPoiIds: ['poi-helios-buoy'],
      unlockedLiveries: ['cerulean'],
      selectedLivery: 'cerulean',
      dockedStationId: null,
      notifications: [],
    });
    get().pushNotification(
      'Expedition Launched',
      'Departing Helios Orbital Station. Press C to pulse scanner or M for Galactic Map.',
      'cyan',
    );
    get().saveCurrentProgress();
  },

  continueExpedition: () => {
    const saved = saveSystem.loadProgress();
    if (!saved) {
      get().startNewExpedition();
      return;
    }
    resetShipRuntime(saved.shipPosition, saved.shipEuler);
    shipRuntime.distanceTravelled = saved.distanceTravelled;
    useMissionStore.getState().hydrateMissions(saved.completedMissionIds, saved.activeMissionId);
    set({
      screen: 'playing',
      activeOverlay: null,
      cameraMode: 'third-person',
      hasSavedExpedition: true,
      currentSectorId: saved.currentSectorId,
      selectedWaypointId: saved.selectedWaypointId,
      credits: saved.credits,
      discoveries: saved.discoveries,
      detectedPoiIds: Object.keys(saved.discoveries),
      unlockedLiveries: saved.unlockedLiveries,
      selectedLivery: saved.selectedLivery,
      dockedStationId: null,
    });
    get().pushNotification('Expedition Resumed', 'Flight telemetry restored from local archive.', 'cyan');
  },

  returnToMenu: () => {
    if (get().screen !== 'menu') {
      get().saveCurrentProgress();
    }
    set({
      screen: 'menu',
      activeOverlay: null,
      cameraMode: 'cinematic',
      pointerLocked: false,
      dockedStationId: null,
      hasSavedExpedition: saveSystem.hasProgress(),
    });
  },

  pauseGame: () => {
    const current = get().screen;
    if (current === 'playing') {
      get().saveCurrentProgress();
      set({ screen: 'paused', pointerLocked: false });
    }
  },

  resumeGame: () => {
    if (get().screen === 'paused') {
      set({ screen: 'playing', activeOverlay: null });
    }
  },

  setActiveOverlay: (panel) => {
    set({ activeOverlay: panel });
    if (panel !== null) {
      set({ pointerLocked: false });
    }
  },

  toggleOverlay: (panel) => {
    const current = get().activeOverlay;
    if (current === panel) {
      set({ activeOverlay: null });
    } else {
      set({ activeOverlay: panel, pointerLocked: false });
    }
  },

  toggleCameraMode: () => {
    const current = get().cameraMode;
    if (current === 'third-person') {
      set({ cameraMode: 'cockpit' });
      get().pushNotification('Cockpit Optical HUD', 'Forward canopy telemetry active.', 'cyan');
    } else {
      set({ cameraMode: 'third-person' });
      get().pushNotification('External Chase Camera', 'Third-person flight view active.', 'cyan');
    }
  },

  setCameraMode: (cameraMode) => set({ cameraMode }),

  setPointerLocked: (pointerLocked) => set({ pointerLocked }),

  setCurrentSector: (sectorId) => {
    if (get().currentSectorId === sectorId) return;
    set({ currentSectorId: sectorId });
    const completions = useMissionStore.getState().evaluateProgress({
      discoveredIds: Object.keys(get().discoveries),
      currentSectorId: sectorId,
    });
    if (completions.length > 0) {
      applyMissionRewards(completions, get, set);
    }
    get().saveCurrentProgress();
  },

  setSelectedWaypoint: (targetId) => {
    set({ selectedWaypointId: targetId });
    gameEvents.emit('navigation:waypoint', { targetId, label: targetId });
    if (get().screen !== 'menu') {
      get().saveCurrentProgress();
    }
  },

  registerDetectedPois: (ids) => {
    const existing = new Set(get().detectedPoiIds);
    let added = 0;
    for (const id of ids) {
      if (!existing.has(id)) {
        existing.add(id);
        added++;
      }
    }
    if (added > 0) {
      set({ detectedPoiIds: Array.from(existing) });
    }
  },

  recordDiscovery: (poiId) => {
    const state = get();
    if (state.discoveries[poiId]) return false;
    const poi = POINTS_OF_INTEREST.find((p) => p.id === poiId);
    if (!poi) return false;

    const record: DiscoveryRecord = {
      id: poi.id,
      discoveredAt: formatStardate(),
      scannedSectorId: poi.sectorId,
    };

    const nextDiscoveries = { ...state.discoveries, [poi.id]: record };
    const nextDetected = state.detectedPoiIds.includes(poi.id)
      ? state.detectedPoiIds
      : [...state.detectedPoiIds, poi.id];

    set({
      discoveries: nextDiscoveries,
      detectedPoiIds: nextDetected,
      credits: state.credits + poi.creditsReward,
    });

    gameEvents.emit('discovery:found', {
      id: poi.id,
      name: poi.name,
      category: poi.category,
    });

    get().pushNotification(
      `Discovery Logged: ${poi.name}`,
      `${poi.category} · +${poi.creditsReward} Credits`,
      'cyan',
    );

    const completions = useMissionStore.getState().evaluateProgress({
      discoveredIds: Object.keys(nextDiscoveries),
      currentSectorId: state.currentSectorId,
    });

    if (completions.length > 0) {
      applyMissionRewards(completions, get, set);
    }

    // Automatically advance waypoint to next active mission target if current waypoint was discovered
    const nextMissionId = useMissionStore.getState().activeMissionId;
    if (state.selectedWaypointId === poiId && nextMissionId) {
      const nextMission = INITIAL_MISSIONS.find((m) => m.id === nextMissionId);
      if (nextMission?.targetWaypointId) {
        set({ selectedWaypointId: nextMission.targetWaypointId });
      }
    }

    get().saveCurrentProgress();
    return true;
  },

  dockAtStation: (stationId) => {
    shipRuntime.velocity.set(0, 0, 0);
    shipRuntime.throttle = 0;
    shipRuntime.hullIntegrity = 100;
    shipRuntime.boostEnergy = 100;
    shipRuntime.shipEnergy = 100;
    set({
      screen: 'docked',
      dockedStationId: stationId,
      activeOverlay: null,
      cameraMode: 'cinematic',
      pointerLocked: false,
    });
    gameEvents.emit('station:dock', {
      stationId,
      stationName: 'Helios Orbital Station',
    });
    get().saveCurrentProgress();
  },

  undockFromStation: () => {
    const stationId = get().dockedStationId ?? 'helios-station';
    shipRuntime.position.set(...FLIGHT_CONFIG.spawnPosition);
    shipRuntime.velocity.set(0, 0, -10);
    shipRuntime.quaternion.setFromEuler(
      new THREE.Euler(...FLIGHT_CONFIG.spawnEuler, 'YXZ'),
    );
    set({
      screen: 'playing',
      dockedStationId: null,
      activeOverlay: null,
      cameraMode: 'third-person',
    });
    gameEvents.emit('station:undock', { stationId });
    get().pushNotification('Undocked from Helios Station', 'Flight control restored.', 'cyan');
    get().saveCurrentProgress();
  },

  selectLivery: (livery) => {
    if (!get().unlockedLiveries.includes(livery)) return;
    set({ selectedLivery: livery });
    get().saveCurrentProgress();
  },

  pushNotification: (title, detail, tone = 'cyan') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const next: HudNotification = {
      id,
      title,
      detail,
      tone,
      createdAt: Date.now(),
    };
    set((s) => ({
      notifications: [next, ...s.notifications].slice(0, 4),
    }));
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        get().dismissNotification(id);
      }, 5200);
    }
  },

  dismissNotification: (id) =>
    set((s) => ({
      notifications: s.notifications.filter((n) => n.id !== id),
    })),

  saveCurrentProgress: () => {
    const state = get();
    const missionState = useMissionStore.getState();
    tempEuler.setFromQuaternion(shipRuntime.quaternion, 'YXZ');
    const saved = saveSystem.saveProgress({
      version: 1,
      updatedAt: new Date().toISOString(),
      shipPosition: [
        Number(shipRuntime.position.x.toFixed(2)),
        Number(shipRuntime.position.y.toFixed(2)),
        Number(shipRuntime.position.z.toFixed(2)),
      ],
      shipEuler: [
        Number(tempEuler.x.toFixed(4)),
        Number(tempEuler.y.toFixed(4)),
        Number(tempEuler.z.toFixed(4)),
      ],
      currentSectorId: state.currentSectorId,
      selectedWaypointId: state.selectedWaypointId,
      credits: state.credits,
      distanceTravelled: Math.round(shipRuntime.distanceTravelled),
      discoveries: state.discoveries,
      completedMissionIds: missionState.completedMissionIds,
      activeMissionId: missionState.activeMissionId,
      unlockedLiveries: state.unlockedLiveries,
      selectedLivery: state.selectedLivery,
    });
    if (saved && !state.hasSavedExpedition) {
      set({ hasSavedExpedition: true });
    }
  },
}));

function applyMissionRewards(
  completions: { completedMissionId: string; title: string; rewardCredits: number; rewardLivery?: ShipLiveryId }[],
  get: () => GameState,
  set: (partial: Partial<GameState>) => void,
): void {
  let addedCredits = 0;
  const liveries = new Set<ShipLiveryId>(get().unlockedLiveries);
  for (const c of completions) {
    addedCredits += c.rewardCredits;
    if (c.rewardLivery) {
      liveries.add(c.rewardLivery);
    }
    get().pushNotification(
      `Mission Complete: ${c.title}`,
      c.rewardLivery
        ? `+${c.rewardCredits} Credits · Unlocked new ship livery!`
        : `+${c.rewardCredits} Credits`,
      'amber',
    );
  }
  set({
    credits: get().credits + addedCredits,
    unlockedLiveries: Array.from(liveries),
  });
}
