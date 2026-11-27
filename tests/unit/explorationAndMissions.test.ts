import { beforeEach, describe, expect, it } from 'vitest';
import { POINTS_OF_INTEREST } from '../../src/data/discoveries';
import { EXPLORATION_CONFIG } from '../../src/game/core/GameConfig';
import { resetShipRuntime, shipRuntime } from '../../src/game/core/ShipTelemetry';
import { DiscoverySystem } from '../../src/game/exploration/DiscoverySystem';
import { Scanner } from '../../src/game/exploration/Scanner';
import { planetRegistry } from '../../src/game/planets/PlanetRegistry';
import { useGameStore } from '../../src/store/gameStore';
import { useMissionStore } from '../../src/store/missionStore';

describe('Exploration Scanner, Discovery System, and Mission Progression', () => {
  beforeEach(() => {
    resetShipRuntime();
    useMissionStore.getState().resetMissions();
    useGameStore.getState().startNewExpedition();
  });

  it('detects nearby points of interest and enforces scanner cooldown', () => {
    const sc = new Scanner();
    const first = sc.triggerPulse(shipRuntime);
    expect(first.triggered).toBe(true);
    expect(first.detectedIds).toContain('poi-helios-buoy');

    // Immediate re-trigger is blocked by cooldown
    const blocked = sc.triggerPulse(shipRuntime);
    expect(blocked.triggered).toBe(false);

    // Advance cooldown fully
    for (let i = 0; i < 80; i++) {
      sc.update(shipRuntime, 0.05);
    }
    const second = sc.triggerPulse(shipRuntime);
    expect(second.triggered).toBe(true);
  });

  it('completes scan progression when holding interact near an undiscovered POI', () => {
    const disc = new DiscoverySystem();
    const target = POINTS_OF_INTEREST[0]; // poi-helios-buoy
    shipRuntime.position.set(target.position[0] + 10, target.position[1], target.position[2]);

    let completedId: string | null = null;
    const steps = Math.ceil(EXPLORATION_CONFIG.scanDurationSeconds / 0.05) + 4;
    for (let i = 0; i < steps; i++) {
      const res = disc.update(shipRuntime, 0.05, true, useGameStore.getState().discoveries);
      if (res.completedPoiId) {
        completedId = res.completedPoiId;
        break;
      }
    }
    expect(completedId).toBe('poi-helios-buoy');
  });

  it('logs discoveries, awards credits, completes missions, and unlocks ship liveries', () => {
    const store = useGameStore.getState();

    // Complete Mission 001
    expect(store.recordDiscovery('poi-helios-buoy')).toBe(true);
    expect(store.recordDiscovery('poi-helios-buoy')).toBe(false); // idempotent
    expect(useMissionStore.getState().completedMissionIds).toContain('mission-001');

    // Complete Mission 002 -> unlocks Solaris Gold livery
    expect(useGameStore.getState().recordDiscovery('poi-aegis-signal')).toBe(true);
    expect(useMissionStore.getState().completedMissionIds).toContain('mission-002');
    expect(useGameStore.getState().unlockedLiveries).toContain('solaris');

    // Third discovery completes Mission 003: Deep Scan
    expect(useGameStore.getState().recordDiscovery('poi-terranova-arch')).toBe(true);
    expect(useMissionStore.getState().completedMissionIds).toContain('mission-003');
    expect(useGameStore.getState().credits).toBeGreaterThan(1000);
  });

  it('resolves sectors accurately from 3D coordinates', () => {
    expect(planetRegistry.resolveSectorForPosition(0, 0, -100).id).toBe('sec-01');
    expect(planetRegistry.resolveSectorForPosition(210, 44, -920).id).toBe('sec-05');
    expect(planetRegistry.resolveSectorForPosition(-168, 68, -738).id).toBe('sec-04');
  });
});
