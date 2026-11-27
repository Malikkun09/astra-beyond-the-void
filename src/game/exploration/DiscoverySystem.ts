import { POINTS_OF_INTEREST } from '../../data/discoveries';
import type { PointOfInterestDefinition } from '../../data/discoveries';
import { SPACE_STATIONS } from '../../data/planets';
import { EXPLORATION_CONFIG } from '../core/GameConfig';
import type { ShipRuntimeState } from '../core/ShipTelemetry';

export interface DiscoveryFrameUpdate {
  completedPoiId: string | null;
  nearestPoi: PointOfInterestDefinition | null;
  nearestPoiDistance: number;
  canDockStationId: string | null;
}

/**
 * Evaluates spatial proximity to points of interest and dockable stations,
 * advancing scan progress when the player holds [E] near an undiscovered object.
 */
export class DiscoverySystem {
  update(
    state: ShipRuntimeState,
    delta: number,
    interactHeld: boolean,
    discoveredMap: Record<string, unknown>,
  ): DiscoveryFrameUpdate {
    const dt = Math.min(delta, 0.05);

    // 1. Find nearest POI
    let nearestPoi: PointOfInterestDefinition | null = null;
    let nearestDist = Infinity;

    for (const poi of POINTS_OF_INTEREST) {
      const dx = poi.position[0] - state.position.x;
      const dy = poi.position[1] - state.position.y;
      const dz = poi.position[2] - state.position.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestPoi = poi;
      }
    }

    state.nearestPoiId = nearestPoi ? nearestPoi.id : null;
    state.nearestPoiDistance = nearestDist;

    // 2. Find nearest dockable station
    let nearestStationId: string | null = null;
    let nearestStationDist = Infinity;
    for (const station of SPACE_STATIONS) {
      if (!station.dockable) continue;
      const dx = station.position[0] - state.position.x;
      const dy = station.position[1] - state.position.y;
      const dz = station.position[2] - state.position.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist < nearestStationDist) {
        nearestStationDist = dist;
        nearestStationId = station.id;
      }
    }
    state.nearestStationId = nearestStationId;
    state.nearestStationDistance = nearestStationDist;
    state.canDock = Boolean(nearestStationId && nearestStationDist <= EXPLORATION_CONFIG.dockingRange);

    // 3. Advance scan progression if holding [E] within interact range of an undiscovered POI
    let completedPoiId: string | null = null;
    const canScanNearest = Boolean(
      nearestPoi &&
        nearestDist <= EXPLORATION_CONFIG.interactRange &&
        !discoveredMap[nearestPoi.id],
    );

    if (canScanNearest && nearestPoi && interactHeld) {
      if (state.scanningPoiId !== nearestPoi.id) {
        state.scanningPoiId = nearestPoi.id;
        state.scanProgress = 0;
      }
      state.scanProgress = Math.min(
        1,
        state.scanProgress + dt / EXPLORATION_CONFIG.scanDurationSeconds,
      );
      if (state.scanProgress >= 1) {
        completedPoiId = nearestPoi.id;
        state.scanProgress = 0;
        state.scanningPoiId = null;
      }
    } else if (state.scanProgress > 0) {
      state.scanProgress = Math.max(0, state.scanProgress - dt * 1.4);
      if (state.scanProgress === 0) {
        state.scanningPoiId = null;
      }
    }

    return {
      completedPoiId,
      nearestPoi,
      nearestPoiDistance: nearestDist,
      canDockStationId: state.canDock ? nearestStationId : null,
    };
  }
}

export const discoverySystem = new DiscoverySystem();
