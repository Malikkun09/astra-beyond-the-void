import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GRAPHICS_PRESETS } from '../core/GameConfig';
import type { GraphicsQuality } from '../core/GameConfig';
import { shipRuntime } from '../core/ShipTelemetry';

interface StarfieldProps {
  quality: GraphicsQuality;
  motionEffects: boolean;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STAR_PALETTE = [
  new THREE.Color('#EAF3FA'),
  new THREE.Color('#CBE8FF'),
  new THREE.Color('#67DDF5'),
  new THREE.Color('#FFE2B8'),
  new THREE.Color('#C4BAFF'),
];

const DUST_CELL_SIZE = 140;
const DUST_COUNT = 260;

export function Starfield({ quality, motionEffects }: StarfieldProps) {
  const starCount = GRAPHICS_PRESETS[quality].starCount;
  const starPointsRef = useRef<THREE.Points>(null);
  const dustPointsRef = useRef<THREE.Points>(null);

  const { starGeometry, starMaterial } = useMemo(() => {
    const rand = seededRand(90421);
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    const phases = new Float32Array(starCount);

    for (let i = 0; i < starCount; i++) {
      // Distribute across a deep spherical shell from 750u to 2200u
      const u = rand();
      const v = rand();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const radius = 820 + Math.pow(rand(), 0.7) * 1450;

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi);
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta) - 320;

      const tint = STAR_PALETTE[Math.floor(rand() * STAR_PALETTE.length)];
      const brightness = 0.45 + Math.pow(rand(), 1.8) * 0.75;
      colors[i * 3] = tint.r * brightness;
      colors[i * 3 + 1] = tint.g * brightness;
      colors[i * 3 + 2] = tint.b * brightness;

      sizes[i] = 1.2 + Math.pow(rand(), 3.0) * 5.2;
      phases[i] = rand() * Math.PI * 2;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      uniforms: {
        uTime: { value: 0 },
        uTwinkle: { value: 1 },
        uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 2) : 1 },
      },
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        uniform float uTwinkle;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vColor = color;
          float twinkle = mix(1.0, 0.72 + 0.28 * sin(uTime * 1.4 + aPhase), uTwinkle);
          vAlpha = twinkle;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          float dist = max(120.0, -mvPosition.z);
          gl_PointSize = clamp(aSize * uPixelRatio * (520.0 / dist), 1.0, 7.5);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c) * 2.0;
          if (r > 1.0) discard;
          float glow = pow(1.0 - r, 2.2);
          gl_FragColor = vec4(vColor * (0.8 + glow * 0.7), glow * vAlpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    return { starGeometry: geometry, starMaterial: material };
  }, [starCount]);

  // Local parallax cosmic dust motes that wrap seamlessly around the ship to convey flight velocity
  const { dustGeometry, dustMaterial, dustBaseOffsets } = useMemo(() => {
    const rand = seededRand(44199);
    const baseOffsets = new Float32Array(DUST_COUNT * 3);
    const positions = new Float32Array(DUST_COUNT * 3);
    const sizes = new Float32Array(DUST_COUNT);

    for (let i = 0; i < DUST_COUNT; i++) {
      const ox = (rand() - 0.5) * DUST_CELL_SIZE;
      const oy = (rand() - 0.5) * DUST_CELL_SIZE;
      const oz = (rand() - 0.5) * DUST_CELL_SIZE;
      baseOffsets[i * 3] = ox;
      baseOffsets[i * 3 + 1] = oy;
      baseOffsets[i * 3 + 2] = oz;
      positions[i * 3] = ox;
      positions[i * 3 + 1] = oy;
      positions[i * 3 + 2] = oz;
      sizes[i] = 1.0 + rand() * 2.2;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color('#9EDEF7') },
        uOpacity: { value: 0.42 },
      },
      vertexShader: /* glsl */ `
        attribute float aSize;
        varying float vFade;
        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          float dist = max(1.0, -mvPosition.z);
          vFade = smoothstep(70.0, 14.0, dist) * smoothstep(2.0, 8.0, dist);
          gl_PointSize = clamp(aSize * (120.0 / dist), 1.0, 4.5);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vFade;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          if (r > 1.0) discard;
          float alpha = (1.0 - r * r) * vFade * uOpacity;
          gl_FragColor = vec4(uColor, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    return { dustGeometry: geometry, dustMaterial: material, dustBaseOffsets: baseOffsets };
  }, []);

  useEffect(() => {
    return () => {
      starGeometry.dispose();
      starMaterial.dispose();
    };
  }, [starGeometry, starMaterial]);

  useEffect(() => {
    return () => {
      dustGeometry.dispose();
      dustMaterial.dispose();
    };
  }, [dustGeometry, dustMaterial]);

  useFrame((state, delta) => {
    starMaterial.uniforms.uTime.value = state.clock.elapsedTime;
    starMaterial.uniforms.uTwinkle.value = motionEffects ? 1.0 : 0.0;

    if (starPointsRef.current && motionEffects) {
      starPointsRef.current.rotation.y += delta * 0.0018;
    }

    // Wrap local dust motes around the ship in a toroidal volume
    if (dustPointsRef.current) {
      const posAttr = dustGeometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const half = DUST_CELL_SIZE * 0.5;
      const sx = shipRuntime.position.x;
      const sy = shipRuntime.position.y;
      const sz = shipRuntime.position.z;

      for (let i = 0; i < DUST_COUNT; i++) {
        const idx = i * 3;
        const wx = ((((dustBaseOffsets[idx] - sx) % DUST_CELL_SIZE) + DUST_CELL_SIZE * 1.5) % DUST_CELL_SIZE) - half;
        const wy = ((((dustBaseOffsets[idx + 1] - sy) % DUST_CELL_SIZE) + DUST_CELL_SIZE * 1.5) % DUST_CELL_SIZE) - half;
        const wz = ((((dustBaseOffsets[idx + 2] - sz) % DUST_CELL_SIZE) + DUST_CELL_SIZE * 1.5) % DUST_CELL_SIZE) - half;
        arr[idx] = sx + wx;
        arr[idx + 1] = sy + wy;
        arr[idx + 2] = sz + wz;
      }
      posAttr.needsUpdate = true;
      dustMaterial.uniforms.uOpacity.value = motionEffects
        ? 0.22 + Math.min(0.42, (shipRuntime.speed / 120) * 0.42)
        : 0.14;
    }
  });

  return (
    <group name="starfield">
      <points ref={starPointsRef} geometry={starGeometry} material={starMaterial} frustumCulled={false} />
      <points ref={dustPointsRef} geometry={dustGeometry} material={dustMaterial} frustumCulled={false} />
    </group>
  );
}
