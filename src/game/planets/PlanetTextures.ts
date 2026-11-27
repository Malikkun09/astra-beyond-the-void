import * as THREE from 'three';
import type { PlanetArchetype } from '../../data/planets';

export interface PlanetTextureSet {
  map: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
  cloudMap?: THREE.CanvasTexture;
}

// Ultra-fast integer 3D hash (avoids slow Math.sin inside tight pixel loops)
function hash3(ix: number, iy: number, iz: number): number {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(iz, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) * 2.3283064365386963e-10;
}

function noise3(x: number, y: number, z: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  let fx = x - ix;
  let fy = y - iy;
  let fz = z - iz;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  fz = fz * fz * (3 - 2 * fz);

  const n000 = hash3(ix, iy, iz);
  const n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz);
  const n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1);
  const n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1);
  const n111 = hash3(ix + 1, iy + 1, iz + 1);

  const nx00 = n000 + (n100 - n000) * fx;
  const nx10 = n010 + (n110 - n010) * fx;
  const nx01 = n001 + (n101 - n001) * fx;
  const nx11 = n011 + (n111 - n011) * fx;

  const nxy0 = nx00 + (nx10 - nx00) * fy;
  const nxy1 = nx01 + (nx11 - nx01) * fy;
  return nxy0 + (nxy1 - nxy0) * fz;
}

function fbm3(x: number, y: number, z: number): number {
  const n1 = noise3(x, y, z);
  const n2 = noise3(x * 2.08 + 2.3, y * 2.08 + 5.1, z * 2.08 + 1.9);
  const n3 = noise3(x * 4.32 + 7.1, y * 4.32 + 3.4, z * 4.32 + 6.2);
  return n1 * 0.56 + n2 * 0.29 + n3 * 0.15;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

const textureCache = new Map<PlanetArchetype, PlanetTextureSet>();

/**
 * Generates seamless equirectangular procedural textures once per planet archetype
 * in ~15ms total using integer-hashed 3D fBM noise, eliminating per-pixel fragment shader overhead.
 */
export function getPlanetTextures(archetype: PlanetArchetype): PlanetTextureSet {
  const cached = textureCache.get(archetype);
  if (cached) return cached;

  const width = 256;
  const height = 128;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const colorCtx = colorCanvas.getContext('2d')!;
  const colorImg = colorCtx.createImageData(width, height);
  const cData = colorImg.data;

  const needsEmissive = archetype === 'vesper' || archetype === 'nyx' || archetype === 'borealis';
  const emissiveCanvas = needsEmissive ? document.createElement('canvas') : null;
  let eCtx: CanvasRenderingContext2D | null = null;
  let eImg: ImageData | null = null;
  if (emissiveCanvas) {
    emissiveCanvas.width = width;
    emissiveCanvas.height = height;
    eCtx = emissiveCanvas.getContext('2d');
    eImg = eCtx!.createImageData(width, height);
  }

  const needsRoughness = archetype === 'terranova' || archetype === 'borealis';
  const roughCanvas = needsRoughness ? document.createElement('canvas') : null;
  let rCtx: CanvasRenderingContext2D | null = null;
  let rImg: ImageData | null = null;
  if (roughCanvas) {
    roughCanvas.width = width;
    roughCanvas.height = height;
    rCtx = roughCanvas.getContext('2d');
    rImg = rCtx!.createImageData(width, height);
  }

  const needsClouds = archetype === 'terranova';
  const cloudCanvas = needsClouds ? document.createElement('canvas') : null;
  let clCtx: CanvasRenderingContext2D | null = null;
  let clImg: ImageData | null = null;
  if (cloudCanvas) {
    cloudCanvas.width = width;
    cloudCanvas.height = height;
    clCtx = cloudCanvas.getContext('2d');
    clImg = clCtx!.createImageData(width, height);
  }

  // Precompute trig tables for phi (longitude)
  const cosPhi = new Float32Array(width);
  const sinPhi = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    const phi = (x / width) * Math.PI * 2;
    cosPhi[x] = Math.cos(phi);
    sinPhi[x] = Math.sin(phi);
  }

  for (let y = 0; y < height; y++) {
    const theta = (y / (height - 1)) * Math.PI;
    const sinTheta = Math.sin(theta);
    const py = Math.cos(theta);
    const pole = Math.abs(py);

    for (let x = 0; x < width; x++) {
      const px = sinTheta * cosPhi[x];
      const pz = sinTheta * sinPhi[x];
      const idx = (y * width + x) * 4;

      let r = 0.4;
      let g = 0.4;
      let b = 0.4;
      let er = 0;
      let eg = 0;
      let eb = 0;
      let rough = 0.78;

      if (archetype === 'terranova') {
        const elev = fbm3(px * 2.9 + 1.2, py * 2.9 + 0.4, pz * 2.9 + 2.7);
        const micro = noise3(px * 9.0, py * 9.0, pz * 9.0);
        const landMask = smoothstep(0.495, 0.535, elev);

        const shallow = smoothstep(0.32, 0.5, elev);
        const oceanR = mix(0.03, 0.08, shallow);
        const oceanG = mix(0.15, 0.4, shallow);
        const oceanB = mix(0.35, 0.62, shallow);

        const inland = smoothstep(0.52, 0.68, elev);
        const highland = smoothstep(0.68, 0.84, elev + micro * 0.12);
        let landR = mix(0.12, 0.22, inland);
        let landG = mix(0.39, 0.5, inland);
        let landB = mix(0.24, 0.28, inland);
        landR = mix(landR, 0.5, highland);
        landG = mix(landG, 0.47, highland);
        landB = mix(landB, 0.37, highland);

        r = mix(oceanR, landR, landMask);
        g = mix(oceanG, landG, landMask);
        b = mix(oceanB, landB, landMask);

        const ice = smoothstep(0.77, 0.89, pole + (micro - 0.5) * 0.14);
        r = mix(r, 0.9, ice);
        g = mix(g, 0.95, ice);
        b = mix(b, 0.99, ice);

        rough = mix(0.22, 0.86, Math.max(landMask, ice));

        if (clImg) {
          const c = fbm3(px * 4.0 + 3.1, py * 4.0, pz * 4.0 - 1.4);
          const alpha = smoothstep(0.51, 0.75, c) * 0.76;
          clImg.data[idx] = 238;
          clImg.data[idx + 1] = 246;
          clImg.data[idx + 2] = 255;
          clImg.data[idx + 3] = Math.round(alpha * 255);
        }
      } else if (archetype === 'vesper') {
        const n = fbm3(px * 3.5, py * 3.5, pz * 3.5);
        const ridge = Math.abs(noise3(px * 7.2 + n * 1.5, py * 7.2, pz * 7.2 + n * 1.5) - 0.5) * 2;
        const fissure = smoothstep(0.16, 0.015, ridge);

        const basaltR = mix(0.11, 0.32, n);
        const basaltG = mix(0.06, 0.12, n);
        const basaltB = mix(0.06, 0.08, n);

        const lavaHot = smoothstep(0.42, 1.0, fissure);
        const lavaR = mix(0.95, 1.0, lavaHot);
        const lavaG = mix(0.28, 0.78, lavaHot);
        const lavaB = mix(0.05, 0.32, lavaHot);

        r = mix(basaltR, lavaR, fissure * 0.85);
        g = mix(basaltG, lavaG, fissure * 0.85);
        b = mix(basaltB, lavaB, fissure * 0.85);

        er = lavaR * fissure;
        eg = lavaG * fissure;
        eb = lavaB * fissure;
      } else if (archetype === 'borealis') {
        const n = fbm3(px * 3.9, py * 3.9 + 2.0, pz * 3.9);
        const crack = smoothstep(0.13, 0.02, Math.abs(noise3(px * 7.5, py * 7.5, pz * 7.5) - 0.5) * 2);
        const t = smoothstep(0.3, 0.72, n);
        r = mix(0.28, 0.74, t);
        g = mix(0.52, 0.88, t);
        b = mix(0.72, 0.96, t);

        r = mix(r, 0.14, crack * 0.7);
        g = mix(g, 0.76, crack * 0.7);
        b = mix(b, 0.94, crack * 0.7);

        er = 0.14 * crack;
        eg = 0.65 * crack;
        eb = 0.84 * crack;
        rough = mix(0.32, 0.58, t);
      } else if (archetype === 'nyx') {
        const n = fbm3(px * 4.2, py * 4.2, pz * 4.2);
        const rings = Math.abs(Math.sin((py * 8.0 + n * 4.0) * Math.PI));
        const vein = smoothstep(0.1, 0.01, rings) * smoothstep(0.44, 0.72, n);

        r = mix(0.06, 0.18, n);
        g = mix(0.05, 0.14, n);
        b = mix(0.12, 0.28, n);

        er = 0.66 * vein;
        eg = 0.52 * vein;
        eb = 1.0 * vein;
      } else {
        const swirl = fbm3(px * 2.8, py * 7.8, pz * 2.8);
        const lat = py * 6.5 + (swirl - 0.5) * 1.3;
        const bandA = Math.sin(lat * 3.2) * 0.5 + 0.5;
        const bandB = Math.cos(lat * 6.8 + swirl * 2.2) * 0.5 + 0.5;

        r = mix(0.78, 0.94, bandA);
        g = mix(0.52, 0.82, bandA);
        b = mix(0.26, 0.62, bandA);

        r = mix(r, 0.45, bandB * 0.38);
        g = mix(g, 0.27, bandB * 0.38);
        b = mix(b, 0.16, bandB * 0.38);
      }

      cData[idx] = Math.min(255, Math.round(r * 255));
      cData[idx + 1] = Math.min(255, Math.round(g * 255));
      cData[idx + 2] = Math.min(255, Math.round(b * 255));
      cData[idx + 3] = 255;

      if (eImg) {
        eImg.data[idx] = Math.min(255, Math.round(er * 255));
        eImg.data[idx + 1] = Math.min(255, Math.round(eg * 255));
        eImg.data[idx + 2] = Math.min(255, Math.round(eb * 255));
        eImg.data[idx + 3] = 255;
      }
      if (rImg) {
        const rv = Math.round(rough * 255);
        rImg.data[idx] = rv;
        rImg.data[idx + 1] = rv;
        rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;
      }
    }
  }

  colorCtx.putImageData(colorImg, 0, 0);
  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;

  let emissiveMap: THREE.CanvasTexture | undefined;
  if (emissiveCanvas && eCtx && eImg) {
    eCtx.putImageData(eImg, 0, 0);
    emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.wrapS = THREE.RepeatWrapping;
  }

  let roughnessMap: THREE.CanvasTexture | undefined;
  if (roughCanvas && rCtx && rImg) {
    rCtx.putImageData(rImg, 0, 0);
    roughnessMap = new THREE.CanvasTexture(roughCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
  }

  let cloudMap: THREE.CanvasTexture | undefined;
  if (cloudCanvas && clCtx && clImg) {
    clCtx.putImageData(clImg, 0, 0);
    cloudMap = new THREE.CanvasTexture(cloudCanvas);
    cloudMap.colorSpace = THREE.SRGBColorSpace;
    cloudMap.wrapS = THREE.RepeatWrapping;
  }

  const result: PlanetTextureSet = { map, emissiveMap, roughnessMap, cloudMap };
  textureCache.set(archetype, result);
  return result;
}
