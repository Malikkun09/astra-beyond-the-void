import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GRAPHICS_PRESETS } from '../core/GameConfig';
import type { GraphicsQuality } from '../core/GameConfig';
import { shipRuntime } from '../core/ShipTelemetry';

interface EngineEffectsProps {
  quality: GraphicsQuality;
  glowColor: string;
  motionEffects: boolean;
}

interface ParticleSlot {
  age: number;
  life: number;
  vx: number;
  vy: number;
  vz: number;
  nozzleSide: number;
}

export function EngineEffects({ quality, glowColor, motionEffects }: EngineEffectsProps) {
  const count = GRAPHICS_PRESETS[quality].engineParticles;
  const pointsRef = useRef<THREE.Points>(null);
  const leftConeRef = useRef<THREE.Mesh>(null);
  const rightConeRef = useRef<THREE.Mesh>(null);

  const slotsRef = useRef<ParticleSlot[]>([]);

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const alphas = new Float32Array(count);
    const sizes = new Float32Array(count);

    const slots: ParticleSlot[] = [];
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const t = i / count;
      slots.push({
        age: t * 0.45,
        life: 0.25 + (i % 7) * 0.04,
        vx: ((i * 19) % 11 - 5) * 0.04,
        vy: ((i * 23) % 11 - 5) * 0.04,
        vz: 4.5 + (i % 5) * 1.1,
        nozzleSide: side,
      });
      positions[i * 3] = side * 0.92;
      positions[i * 3 + 1] = -0.08;
      positions[i * 3 + 2] = 2.4 + t * 3.0;
      alphas[i] = 1 - t;
      sizes[i] = 5.0 * (1 - t * 0.6);
    }
    slotsRef.current = slots;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(glowColor) },
        uHotColor: { value: new THREE.Color('#EAF8FF') },
        uBoost: { value: 0 },
      },
      vertexShader: /* glsl */ `
        attribute float aAlpha;
        attribute float aSize;
        varying float vAlpha;
        void main() {
          vAlpha = aAlpha;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(aSize * (160.0 / max(1.0, -mvPosition.z)), 1.5, 22.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform vec3 uHotColor;
        uniform float uBoost;
        varying float vAlpha;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          if (r > 1.0) discard;
          float falloff = pow(1.0 - r, 2.0);
          vec3 col = mix(uColor, uHotColor, clamp(vAlpha * 0.65 + uBoost * 0.35, 0.0, 1.0));
          gl_FragColor = vec4(col * (1.2 + uBoost * 0.8), falloff * vAlpha * 0.85);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    return { geometry: geo, material: mat };
  }, [count, glowColor]);

  useEffect(() => {
    material.uniforms.uColor.value.set(glowColor);
  }, [glowColor, material]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const boostAmt = shipRuntime.isBoosting ? 1.0 : 0.0;
    const thrustLevel = Math.max(0.22, Math.abs(shipRuntime.throttle) * 0.9 + boostAmt * 0.7);
    const flicker = motionEffects ? 0.9 + Math.sin(state.clock.elapsedTime * 34) * 0.1 : 1.0;

    // Update volumetric exhaust cones
    const coneLength = (0.85 + thrustLevel * 1.45 + boostAmt * 1.2) * flicker;
    const coneRadius = 0.28 + boostAmt * 0.1;
    if (leftConeRef.current) {
      leftConeRef.current.scale.set(coneRadius, coneLength, coneRadius);
      leftConeRef.current.position.z = 2.38 + coneLength * 0.45;
    }
    if (rightConeRef.current) {
      rightConeRef.current.scale.set(coneRadius, coneLength, coneRadius);
      rightConeRef.current.position.z = 2.38 + coneLength * 0.45;
    }

    // Update pooled exhaust particle buffer
    const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
    const alphaAttr = geometry.getAttribute('aAlpha') as THREE.BufferAttribute;
    const sizeAttr = geometry.getAttribute('aSize') as THREE.BufferAttribute;
    const posArr = posAttr.array as Float32Array;
    const alphaArr = alphaAttr.array as Float32Array;
    const sizeArr = sizeAttr.array as Float32Array;

    const slots = slotsRef.current;
    const speedScale = 1.0 + thrustLevel * 2.2 + boostAmt * 1.8;

    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      slot.age += dt * (motionEffects ? 1.0 : 0.35);
      if (slot.age >= slot.life) {
        slot.age = slot.age % slot.life;
        posArr[i * 3] = slot.nozzleSide * 0.94;
        posArr[i * 3 + 1] = -0.06;
        posArr[i * 3 + 2] = 2.35;
      } else {
        posArr[i * 3] += slot.vx * dt;
        posArr[i * 3 + 1] += slot.vy * dt;
        posArr[i * 3 + 2] += slot.vz * speedScale * dt;
      }

      const normAge = slot.age / slot.life;
      alphaArr[i] = (1 - normAge) * (0.45 + thrustLevel * 0.55);
      sizeArr[i] = (3.4 + boostAmt * 2.2) * (1 - normAge * 0.65);
    }

    posAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    material.uniforms.uBoost.value = boostAmt;
  });

  return (
    <group name="EngineEffects">
      <mesh ref={leftConeRef} position={[-0.94, -0.06, 2.8]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[1, 1, 14, 1, true]} />
        <meshBasicMaterial
          color={glowColor}
          transparent
          opacity={0.72}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={rightConeRef} position={[0.94, -0.06, 2.8]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[1, 1, 14, 1, true]} />
        <meshBasicMaterial
          color={glowColor}
          transparent
          opacity={0.72}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <points ref={pointsRef} geometry={geometry} material={material} frustumCulled={false} />
    </group>
  );
}
