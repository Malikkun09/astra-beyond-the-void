import * as THREE from 'three';
import { ASTEROID_BELTS, INITIAL_PLANETS, SPACE_STATIONS } from '../../data/planets';

export interface AsteroidInstanceData {
  position: [number, number, number];
  rotation: [number, number, number];
  rotationSpeed: [number, number, number];
  scale: number;
  variant: 0 | 1 | 2;
  colorTint: number;
}

export interface CollisionResult {
  collided: boolean;
  source: string;
  severity: number; // 0..1
}

/**
 * Deterministic PRNG (Mulberry32) so instanced asteroids and collision radii match identically.
 */
function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let cachedAsteroids: AsteroidInstanceData[] | null = null;
let cachedCount = 0;

/**
 * Generates deterministic asteroid clusters along the Aegis Asteroid Belt.
 */
export function getAsteroidInstances(count: number): AsteroidInstanceData[] {
  if (cachedAsteroids && cachedCount === count) {
    return cachedAsteroids;
  }
  const belt = ASTEROID_BELTS[0];
  const rand = createSeededRandom(242107);
  const items: AsteroidInstanceData[] = [];

  for (let i = 0; i < count; i++) {
    // Cluster asteroids along 4 dense pockets + distributed arc
    const clusterBias = i % 5 === 0 ? Math.floor(rand() * 4) / 4 : rand();
    const angle = belt.arcStart + (belt.arcEnd - belt.arcStart) * clusterBias + (rand() - 0.5) * 0.12;
    const radius = belt.innerRadius + rand() * (belt.outerRadius - belt.innerRadius);
    const yOffset = (rand() - 0.5) * belt.thickness * (0.65 + rand() * 0.6);

    const x = belt.center[0] + Math.cos(angle) * radius;
    const y = belt.center[1] + yOffset;
    const z = belt.center[2] + Math.sin(angle) * radius;

    // Keep clear corridor directly around the Echo-7 signal POI at [134, 15, -252]
    const dxPoi = x - 134;
    const dyPoi = y - 15;
    const dzPoi = z - -252;
    if (dxPoi * dxPoi + dyPoi * dyPoi + dzPoi * dzPoi < 22 * 22) {
      continue;
    }

    const sizeRoll = rand();
    const scale =
      sizeRoll > 0.92
        ? 4.2 + rand() * 3.8
        : sizeRoll > 0.65
          ? 2.0 + rand() * 2.2
          : 0.75 + rand() * 1.35;

    items.push({
      position: [x, y, z],
      rotation: [rand() * Math.PI * 2, rand() * Math.PI * 2, rand() * Math.PI * 2],
      rotationSpeed: [
        (rand() - 0.5) * 0.28,
        (rand() - 0.5) * 0.28,
        (rand() - 0.5) * 0.22,
      ],
      scale,
      variant: (i % 3) as 0 | 1 | 2,
      colorTint: 0.65 + rand() * 0.45,
    });
  }

  cachedAsteroids = items;
  cachedCount = count;
  return items;
}

const tempDiff = new THREE.Vector3();
const tempNormal = new THREE.Vector3();

/**
 * Lightweight, zero-allocation deterministic sphere collision & atmosphere boundary solver.
 */
export class CollisionSystem {
  private shipRadius = 2.6;
  private activeAsteroids: AsteroidInstanceData[] = [];

  setActiveAsteroids(asteroids: AsteroidInstanceData[]): void {
    this.activeAsteroids = asteroids;
  }

  resolve(position: THREE.Vector3, velocity: THREE.Vector3): CollisionResult {
    // 1. Planetary upper-atmosphere deflection boundaries
    for (const planet of INITIAL_PLANETS) {
      const minDist = planet.radius + 7.5 + this.shipRadius;
      tempDiff.set(
        position.x - planet.position[0],
        position.y - planet.position[1],
        position.z - planet.position[2],
      );
      const distSq = tempDiff.lengthSq();
      if (distSq < minDist * minDist && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        tempNormal.copy(tempDiff).divideScalar(dist);
        position.set(
          planet.position[0] + tempNormal.x * minDist,
          planet.position[1] + tempNormal.y * minDist,
          planet.position[2] + tempNormal.z * minDist,
        );
        const vn = velocity.dot(tempNormal);
        if (vn < 0) {
          velocity.addScaledVector(tempNormal, -vn * 1.35);
          return {
            collided: true,
            source: `${planet.name} Upper Atmosphere`,
            severity: Math.min(1, Math.abs(vn) / 60),
          };
        }
      }
    }

    // 2. Orbital Station central structural core (generous clearance outside hub)
    for (const station of SPACE_STATIONS) {
      const coreRadius = station.dockable ? 8.5 : 6.5;
      const minDist = coreRadius + this.shipRadius;
      tempDiff.set(
        position.x - station.position[0],
        position.y - station.position[1],
        position.z - station.position[2],
      );
      const distSq = tempDiff.lengthSq();
      if (distSq < minDist * minDist && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        tempNormal.copy(tempDiff).divideScalar(dist);
        position.set(
          station.position[0] + tempNormal.x * minDist,
          station.position[1] + tempNormal.y * minDist,
          station.position[2] + tempNormal.z * minDist,
        );
        const vn = velocity.dot(tempNormal);
        if (vn < 0) {
          velocity.addScaledVector(tempNormal, -vn * 1.25);
          return {
            collided: true,
            source: station.name,
            severity: Math.min(1, Math.abs(vn) / 50),
          };
        }
      }
    }

    // 3. Asteroid belt deflection (broad-phase bounding check around Aegis Belt)
    const belt = ASTEROID_BELTS[0];
    const bx = position.x - belt.center[0];
    const by = position.y - belt.center[1];
    const bz = position.z - belt.center[2];
    const beltDistSq = bx * bx + by * by + bz * bz;
    const outerLimit = belt.outerRadius + 30;
    if (beltDistSq < outerLimit * outerLimit) {
      for (let i = 0; i < this.activeAsteroids.length; i++) {
        const ast = this.activeAsteroids[i];
        const minDist = ast.scale * 1.08 + this.shipRadius;
        const dx = position.x - ast.position[0];
        const dy = position.y - ast.position[1];
        const dz = position.z - ast.position[2];
        const dSq = dx * dx + dy * dy + dz * dz;
        if (dSq < minDist * minDist && dSq > 0.0001) {
          const dist = Math.sqrt(dSq);
          tempNormal.set(dx / dist, dy / dist, dz / dist);
          position.set(
            ast.position[0] + tempNormal.x * minDist,
            ast.position[1] + tempNormal.y * minDist,
            ast.position[2] + tempNormal.z * minDist,
          );
          const vn = velocity.dot(tempNormal);
          if (vn < 0) {
            velocity.addScaledVector(tempNormal, -vn * 1.45);
            return {
              collided: true,
              source: 'Aegis Belt Asteroid',
              severity: Math.min(1, Math.abs(vn) / 55),
            };
          }
        }
      }
    }

    return { collided: false, source: '', severity: 0 };
  }
}

export const collisionSystem = new CollisionSystem();
