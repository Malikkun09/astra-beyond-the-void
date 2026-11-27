import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GRAPHICS_PRESETS } from '../core/GameConfig';
import type { GraphicsQuality } from '../core/GameConfig';
import { shipRuntime } from '../core/ShipTelemetry';
import { collisionSystem, getAsteroidInstances } from '../physics/CollisionSystem';
import type { AsteroidInstanceData } from '../physics/CollisionSystem';

interface AsteroidFieldProps {
  quality: GraphicsQuality;
  motionEffects: boolean;
}

/**
 * Sculpts deterministic rocky crags onto a low-poly icosahedron so asteroids
 * have distinctive silhouettes while keeping vertex count light for InstancedMesh.
 */
function createSculptedAsteroidGeometry(seedOffset: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n1 = Math.sin(v.x * 3.1 + seedOffset) * Math.cos(v.y * 2.7 - seedOffset);
    const n2 = Math.cos(v.z * 4.3 + seedOffset * 1.7) * Math.sin(v.x * 2.2 + v.y * 3.5);
    const stretchX = 1.0 + (seedOffset % 3 === 0 ? 0.25 : -0.1);
    const stretchY = 1.0 + (seedOffset % 3 === 1 ? -0.22 : 0.14);
    const factor = 0.78 + (n1 * 0.14 + n2 * 0.12);
    v.set(v.x * factor * stretchX, v.y * factor * stretchY, v.z * factor);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

const dummy = new THREE.Object3D();
const tempColor = new THREE.Color();

export function AsteroidField({ quality, motionEffects }: AsteroidFieldProps) {
  const targetCount = GRAPHICS_PRESETS[quality].asteroidCount;

  const { buckets, allInstances } = useMemo(() => {
    const instances = getAsteroidInstances(targetCount);
    const b0: AsteroidInstanceData[] = [];
    const b1: AsteroidInstanceData[] = [];
    const b2: AsteroidInstanceData[] = [];
    for (const item of instances) {
      if (item.variant === 0) b0.push(item);
      else if (item.variant === 1) b1.push(item);
      else b2.push(item);
    }
    return { buckets: [b0, b1, b2] as const, allInstances: instances };
  }, [targetCount]);

  useEffect(() => {
    collisionSystem.setActiveAsteroids(allInstances);
  }, [allInstances]);

  const geometries = useMemo(
    () => [
      createSculptedAsteroidGeometry(1.1),
      createSculptedAsteroidGeometry(4.7),
      createSculptedAsteroidGeometry(8.3),
    ],
    [],
  );

  const materials = useMemo(
    () => [
      new THREE.MeshStandardMaterial({ color: '#6E7785', roughness: 0.88, metalness: 0.18, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: '#7D746B', roughness: 0.82, metalness: 0.26, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: '#58677A', roughness: 0.72, metalness: 0.38, flatShading: true }),
    ],
    [],
  );

  useEffect(() => {
    return () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    };
  }, [geometries, materials]);

  const meshRefs = useRef<Array<THREE.InstancedMesh | null>>([null, null, null]);

  // Populate initial transforms and per-instance mineral color variations
  useEffect(() => {
    for (let b = 0; b < 3; b++) {
      const mesh = meshRefs.current[b];
      const list = buckets[b];
      if (!mesh) continue;
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        dummy.position.set(item.position[0], item.position[1], item.position[2]);
        dummy.rotation.set(item.rotation[0], item.rotation[1], item.rotation[2]);
        dummy.scale.setScalar(item.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        tempColor.setRGB(item.colorTint, item.colorTint * 0.96, item.colorTint * 0.94);
        mesh.setColorAt(i, tempColor);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [buckets]);

  useFrame((state) => {
    if (!motionEffects) return;
    // Skip per-instance GPU matrix uploads when the player is far outside the Aegis Belt
    const dx = shipRuntime.position.x - 45;
    const dz = shipRuntime.position.z + 280;
    if (dx * dx + dz * dz > 420 * 420) return;

    const t = state.clock.elapsedTime;
    for (let b = 0; b < 3; b++) {
      const mesh = meshRefs.current[b];
      const list = buckets[b];
      if (!mesh) continue;
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        dummy.position.set(item.position[0], item.position[1], item.position[2]);
        dummy.rotation.set(
          item.rotation[0] + item.rotationSpeed[0] * t,
          item.rotation[1] + item.rotationSpeed[1] * t,
          item.rotation[2] + item.rotationSpeed[2] * t,
        );
        dummy.scale.setScalar(item.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="aegis-asteroid-belt">
      {buckets.map((list, idx) => (
        <instancedMesh
          key={`${idx}-${list.length}`}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
          args={[geometries[idx], materials[idx], list.length]}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}
