import * as THREE from 'three';
import { POINTS_OF_INTEREST } from '../../data/discoveries';
import { EXPLORATION_CONFIG } from '../core/GameConfig';
import { gameEvents } from '../core/GameEvents';
import type { ShipRuntimeState } from '../core/ShipTelemetry';

export interface ScannerPulseResult {
  triggered: boolean;
  detectedIds: string[];
  closestDetectedId: string | null;
  closestDistance: number;
}

/**
 * Spatial exploration scanner that emits an expanding pulse and identifies nearby POIs.
 */
export class Scanner {
  triggerPulse(state: ShipRuntimeState): ScannerPulseResult {
    if (state.scannerCooldownRemaining > 0) {
      return {
        triggered: false,
        detectedIds: [],
        closestDetectedId: null,
        closestDistance: Infinity,
      };
    }

    state.scannerPulseActive = true;
    state.scannerPulseTime = 0;
    state.scannerCooldownRemaining = EXPLORATION_CONFIG.scannerCooldown;
    state.scannerPulseOrigin.copy(state.position);

    const detectedIds: string[] = [];
    let closestId: string | null = null;
    let closestDist = Infinity;

    for (const poi of POINTS_OF_INTEREST) {
      const dx = poi.position[0] - state.position.x;
      const dy = poi.position[1] - state.position.y;
      const dz = poi.position[2] - state.position.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist <= EXPLORATION_CONFIG.scannerRange) {
        detectedIds.push(poi.id);
        if (dist < closestDist) {
          closestDist = dist;
          closestId = poi.id;
        }
      }
    }

    gameEvents.emit('scanner:pulse', {
      origin: [state.position.x, state.position.y, state.position.z],
      detectedIds,
    });

    return {
      triggered: true,
      detectedIds,
      closestDetectedId: closestId,
      closestDistance: closestDist,
    };
  }

  update(state: ShipRuntimeState, delta: number): void {
    const dt = Math.min(delta, 0.05);
    if (state.scannerCooldownRemaining > 0) {
      state.scannerCooldownRemaining = Math.max(0, state.scannerCooldownRemaining - dt);
    }
    if (state.scannerPulseActive) {
      state.scannerPulseTime += dt;
      if (state.scannerPulseTime >= EXPLORATION_CONFIG.scannerPulseDuration) {
        state.scannerPulseActive = false;
        state.scannerPulseTime = 0;
      }
    }
  }

  getPulseRadius(state: ShipRuntimeState): number {
    if (!state.scannerPulseActive) return 0;
    const progress = Math.min(1, state.scannerPulseTime / EXPLORATION_CONFIG.scannerPulseDuration);
    return progress * EXPLORATION_CONFIG.scannerRange;
  }

  getPulseProgress(state: ShipRuntimeState): number {
    if (!state.scannerPulseActive) return 0;
    return Math.min(1, state.scannerPulseTime / EXPLORATION_CONFIG.scannerPulseDuration);
  }

  static distanceToPoint(origin: THREE.Vector3, target: [number, number, number]): number {
    const dx = target[0] - origin.x;
    const dy = target[1] - origin.y;
    const dz = target[2] - origin.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
}

export const scanner = new Scanner();
