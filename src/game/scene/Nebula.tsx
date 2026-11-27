import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GRAPHICS_PRESETS } from '../core/GameConfig';
import type { GraphicsQuality } from '../core/GameConfig';

interface NebulaProps {
  quality: GraphicsQuality;
  motionEffects: boolean;
}

/**
 * Generates a high-contrast, painterly astronomical nebula equirectangular texture once on CPU,
 * replacing expensive per-pixel 3D fBM skybox shaders with a single fast texture sample.
 */
function createNebulaBackdropTexture(width: number, height: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Deep space vertical gradient base
    const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
    baseGrad.addColorStop(0, '#04060B');
    baseGrad.addColorStop(0.35, '#070E1A');
    baseGrad.addColorStop(0.52, '#091525');
    baseGrad.addColorStop(0.7, '#060B15');
    baseGrad.addColorStop(1, '#04060B');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.globalCompositeOperation = 'screen';

    // Layered astronomical nebula clouds in the brief's exact palette
    const clouds: Array<[number, number, number, string, string]> = [
      [0.24, 0.48, 0.34, 'rgba(75, 140, 255, 0.24)', 'rgba(9, 21, 37, 0)'],
      [0.32, 0.44, 0.22, 'rgba(103, 221, 245, 0.20)', 'rgba(16, 36, 59, 0)'],
      [0.62, 0.42, 0.36, 'rgba(166, 155, 255, 0.20)', 'rgba(9, 21, 37, 0)'],
      [0.54, 0.56, 0.25, 'rgba(75, 140, 255, 0.16)', 'rgba(5, 7, 12, 0)'],
      [0.78, 0.52, 0.28, 'rgba(255, 190, 105, 0.12)', 'rgba(5, 7, 12, 0)'],
      [0.12, 0.56, 0.24, 'rgba(166, 155, 255, 0.14)', 'rgba(5, 7, 12, 0)'],
      [0.44, 0.36, 0.20, 'rgba(103, 221, 245, 0.14)', 'rgba(5, 7, 12, 0)'],
      [0.88, 0.40, 0.26, 'rgba(75, 140, 255, 0.16)', 'rgba(5, 7, 12, 0)'],
    ];

    for (const [cx, cy, rad, c0, c1] of clouds) {
      const x = cx * width;
      const y = cy * height;
      const r = rad * width;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1.35, 0.62);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      grad.addColorStop(0, c0);
      grad.addColorStop(0.55, c0.replace(/0\.\d+\)/, '0.07)'));
      grad.addColorStop(1, c1);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Fine distant milky dust speckles
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 650; i++) {
      const sx = rand() * width;
      const sy = (0.15 + rand() * 0.7) * height;
      const alpha = 0.08 + rand() * 0.35;
      const size = 0.6 + rand() * 1.4;
      ctx.fillStyle = i % 5 === 0 ? `rgba(103,221,245,${alpha})` : `rgba(234,243,250,${alpha})`;
      ctx.fillRect(sx, sy, size, size);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

function createWispSpriteTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    grad.addColorStop(0.4, 'rgba(255, 255, 255, 0.18)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const NEBULA_CLOUDS: Array<{
  pos: [number, number, number];
  scale: [number, number, number];
  rot: [number, number, number];
  color: string;
  opacity: number;
}> = [
  { pos: [-460, 130, -1180], scale: [980, 480, 1], rot: [0.08, 0.25, 0.16], color: '#4B8CFF', opacity: 0.18 },
  { pos: [520, -90, -1340], scale: [1040, 520, 1], rot: [-0.06, -0.28, -0.2], color: '#A69BFF', opacity: 0.16 },
  { pos: [40, 260, -1450], scale: [880, 420, 1], rot: [0.16, 0.04, 0.08], color: '#67DDF5', opacity: 0.13 },
  { pos: [-560, -160, -940], scale: [780, 380, 1], rot: [0.05, 0.42, -0.14], color: '#FFBE69', opacity: 0.1 },
];

export function Nebula({ quality, motionEffects }: NebulaProps) {
  const layerCount = GRAPHICS_PRESETS[quality].nebulaLayers;
  const skyRef = useRef<THREE.Mesh>(null);

  const skyTexture = useMemo(
    () => createNebulaBackdropTexture(quality === 'low' ? 512 : 1024, quality === 'low' ? 256 : 512),
    [quality],
  );
  const wispTexture = useMemo(() => createWispSpriteTexture(), []);

  useEffect(() => {
    return () => {
      skyTexture.dispose();
    };
  }, [skyTexture]);

  useEffect(() => {
    return () => {
      wispTexture.dispose();
    };
  }, [wispTexture]);

  useFrame((_, delta) => {
    if (skyRef.current && motionEffects) {
      skyRef.current.rotation.y += delta * 0.0012;
    }
  });

  return (
    <group name="nebula-backdrop">
      <mesh ref={skyRef} frustumCulled={false}>
        <sphereGeometry args={[2450, 28, 18]} />
        <meshBasicMaterial map={skyTexture} side={THREE.BackSide} depthWrite={false} fog={false} />
      </mesh>

      {NEBULA_CLOUDS.slice(0, layerCount).map((cloud, idx) => (
        <mesh
          key={idx}
          position={cloud.pos}
          rotation={cloud.rot}
          scale={cloud.scale}
          frustumCulled={false}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={wispTexture}
            color={cloud.color}
            transparent
            opacity={cloud.opacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
}
