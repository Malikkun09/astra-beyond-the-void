import * as THREE from 'three';
import { FLIGHT_CONFIG } from './GameConfig';

export interface ProjectedMarker {
  id: string;
  label: string;
  x: number; // normalized 0..1 screen X
  y: number; // normalized 0..1 screen Y
  inFront: boolean;
  onScreen: boolean;
  edgeAngle: number; // radians for off-screen chevron
  distance: number;
  kind: 'waypoint' | 'poi' | 'station' | 'planet';
  discovered?: boolean;
}

/**
 * High-frequency mutable simulation state read/written inside R3F useFrame.
 * Kept intentionally outside React/Zustand to prevent 60 FPS React re-renders.
 */
export interface ShipRuntimeState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  quaternion: THREE.Quaternion;
  angularVelocity: THREE.Vector3;
  forwardSpeed: number;
  speed: number;
  throttle: number; // -1..1
  boostEnergy: number; // 0..100
  shipEnergy: number; // 0..100
  hullIntegrity: number; // 0..100
  isBoosting: boolean;
  isBraking: boolean;
  isThrusting: boolean;
  distanceTravelled: number;
  // Scanner & interaction
  scannerPulseActive: boolean;
  scannerPulseTime: number;
  scannerCooldownRemaining: number;
  scannerPulseOrigin: THREE.Vector3;
  nearestPoiId: string | null;
  nearestPoiDistance: number;
  nearestStationId: string | null;
  nearestStationDistance: number;
  canDock: boolean;
  scanningPoiId: string | null;
  scanProgress: number; // 0..1
  // Orientation telemetry (degrees)
  headingDeg: number;
  pitchDeg: number;
  rollDeg: number;
  // Screen projections updated in frame loop
  waypointMarker: ProjectedMarker | null;
  highlightedPois: ProjectedMarker[];
  // Collision flash feedback
  collisionFlash: number;
  // Current FPS sample
  fps: number;
}

function createInitialRuntime(): ShipRuntimeState {
  const spawnEuler = new THREE.Euler(
    FLIGHT_CONFIG.spawnEuler[0],
    FLIGHT_CONFIG.spawnEuler[1],
    FLIGHT_CONFIG.spawnEuler[2],
    'YXZ',
  );
  return {
    position: new THREE.Vector3(...FLIGHT_CONFIG.spawnPosition),
    velocity: new THREE.Vector3(0, 0, 0),
    quaternion: new THREE.Quaternion().setFromEuler(spawnEuler),
    angularVelocity: new THREE.Vector3(0, 0, 0),
    forwardSpeed: 0,
    speed: 0,
    throttle: 0,
    boostEnergy: 100,
    shipEnergy: 100,
    hullIntegrity: 100,
    isBoosting: false,
    isBraking: false,
    isThrusting: false,
    distanceTravelled: 0,
    scannerPulseActive: false,
    scannerPulseTime: 0,
    scannerCooldownRemaining: 0,
    scannerPulseOrigin: new THREE.Vector3(...FLIGHT_CONFIG.spawnPosition),
    nearestPoiId: null,
    nearestPoiDistance: Infinity,
    nearestStationId: null,
    nearestStationDistance: Infinity,
    canDock: false,
    scanningPoiId: null,
    scanProgress: 0,
    headingDeg: 0,
    pitchDeg: 0,
    rollDeg: 0,
    waypointMarker: null,
    highlightedPois: [],
    collisionFlash: 0,
    fps: 60,
  };
}

export const shipRuntime: ShipRuntimeState = createInitialRuntime();

export function resetShipRuntime(
  position: [number, number, number] = FLIGHT_CONFIG.spawnPosition,
  euler: [number, number, number] = FLIGHT_CONFIG.spawnEuler,
): void {
  shipRuntime.position.set(position[0], position[1], position[2]);
  shipRuntime.velocity.set(0, 0, 0);
  shipRuntime.quaternion.setFromEuler(new THREE.Euler(euler[0], euler[1], euler[2], 'YXZ'));
  shipRuntime.angularVelocity.set(0, 0, 0);
  shipRuntime.forwardSpeed = 0;
  shipRuntime.speed = 0;
  shipRuntime.throttle = 0;
  shipRuntime.boostEnergy = 100;
  shipRuntime.shipEnergy = 100;
  shipRuntime.hullIntegrity = 100;
  shipRuntime.isBoosting = false;
  shipRuntime.isBraking = false;
  shipRuntime.isThrusting = false;
  shipRuntime.scannerPulseActive = false;
  shipRuntime.scannerPulseTime = 0;
  shipRuntime.scannerCooldownRemaining = 0;
  shipRuntime.nearestPoiId = null;
  shipRuntime.nearestPoiDistance = Infinity;
  shipRuntime.nearestStationId = null;
  shipRuntime.nearestStationDistance = Infinity;
  shipRuntime.canDock = false;
  shipRuntime.scanningPoiId = null;
  shipRuntime.scanProgress = 0;
  shipRuntime.collisionFlash = 0;
}
