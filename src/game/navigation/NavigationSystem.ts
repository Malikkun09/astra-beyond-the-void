import * as THREE from 'three';
import { POINTS_OF_INTEREST } from '../../data/discoveries';
import { ASTEROID_BELTS, INITIAL_PLANETS, SPACE_STATIONS } from '../../data/planets';
import type { ProjectedMarker } from '../core/ShipTelemetry';

export type NavTargetKind = 'planet' | 'station' | 'belt' | 'poi';

export interface NavigationTarget {
  id: string;
  name: string;
  kind: NavTargetKind;
  sectorId: string;
  position: [number, number, number];
  accentColor: string;
  subtitle: string;
  summary: string;
}

const projVec = new THREE.Vector3();
const camForward = new THREE.Vector3();
const toTarget = new THREE.Vector3();

class NavigationSystem {
  getAllTargets(): NavigationTarget[] {
    const targets: NavigationTarget[] = [];

    for (const station of SPACE_STATIONS) {
      targets.push({
        id: station.id,
        name: station.name,
        kind: 'station',
        sectorId: station.sectorId,
        position: station.position,
        accentColor: station.dockable ? '#67DDF5' : '#4B8CFF',
        subtitle: station.dockable ? 'Orbital Station · Dockable' : 'Derelict Outpost',
        summary: station.summary,
      });
    }

    for (const planet of INITIAL_PLANETS) {
      targets.push({
        id: planet.id,
        name: planet.name,
        kind: 'planet',
        sectorId: planet.sectorId,
        position: planet.position,
        accentColor: planet.accentColor,
        subtitle: planet.classification,
        summary: planet.summary,
      });
    }

    for (const belt of ASTEROID_BELTS) {
      targets.push({
        id: belt.id,
        name: belt.name,
        kind: 'belt',
        sectorId: belt.sectorId,
        position: [142, 12, -258],
        accentColor: '#FFBE69',
        subtitle: 'Dense Mineral Asteroid Field',
        summary: 'Curved debris arc rich in crystalline formations and anomalous signals.',
      });
    }

    for (const poi of POINTS_OF_INTEREST) {
      targets.push({
        id: poi.id,
        name: poi.name,
        kind: 'poi',
        sectorId: poi.sectorId,
        position: poi.position,
        accentColor: poi.signalColor,
        subtitle: poi.category,
        summary: poi.shortDescription,
      });
    }

    return targets;
  }

  getTargetById(id: string | null): NavigationTarget | null {
    if (!id) return null;
    return this.getAllTargets().find((t) => t.id === id) ?? null;
  }

  computeDistance(from: THREE.Vector3, target: [number, number, number]): number {
    const dx = target[0] - from.x;
    const dy = target[1] - from.y;
    const dz = target[2] - from.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  /**
   * Projects a 3D world point onto normalized screen space (0..1) and computes
   * off-screen edge angle for peripheral navigation chevrons.
   */
  projectToScreen(
    id: string,
    label: string,
    worldPos: [number, number, number],
    kind: ProjectedMarker['kind'],
    camera: THREE.Camera,
    shipPos: THREE.Vector3,
    discovered?: boolean,
  ): ProjectedMarker {
    projVec.set(worldPos[0], worldPos[1], worldPos[2]);
    const distance = shipPos.distanceTo(projVec);

    camera.getWorldDirection(camForward);
    toTarget.copy(projVec).sub(camera.position);
    const inFront = camForward.dot(toTarget) > 0;

    projVec.project(camera);

    let ndcX = projVec.x;
    let ndcY = projVec.y;
    if (!inFront) {
      ndcX = -ndcX;
      ndcY = -ndcY;
    }

    const onScreen = inFront && Math.abs(ndcX) <= 0.94 && Math.abs(ndcY) <= 0.9;

    // Screen-space angle from viewport center for perimeter guidance chevron
    const screenDx = ndcX;
    const screenDy = -ndcY;
    const edgeAngle = Math.atan2(screenDy, screenDx);

    let x = (ndcX + 1) * 0.5;
    let y = (1 - ndcY) * 0.5;

    if (!onScreen) {
      // Clamp cleanly onto an inset ellipse/box around the viewport border
      const maxComp = Math.max(Math.abs(screenDx), Math.abs(screenDy), 0.0001);
      const clampedX = (screenDx / maxComp) * 0.44;
      const clampedY = (screenDy / maxComp) * 0.42;
      x = 0.5 + clampedX;
      y = 0.5 + clampedY;
    }

    return {
      id,
      label,
      x,
      y,
      inFront,
      onScreen,
      edgeAngle,
      distance,
      kind,
      discovered,
    };
  }
}

export const navigationSystem = new NavigationSystem();
