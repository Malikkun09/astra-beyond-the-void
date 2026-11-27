export type GraphicsQuality = 'low' | 'medium' | 'high';

export type CameraMode = 'third-person' | 'cockpit' | 'cinematic';

export type GameScreen = 'menu' | 'playing' | 'paused' | 'docked';

export type ShipLiveryId = 'cerulean' | 'solaris' | 'void-violet' | 'aurora';

export interface GraphicsPresetConfig {
  id: GraphicsQuality;
  label: string;
  description: string;
  dpr: [number, number];
  starCount: number;
  asteroidCount: number;
  planetSegments: number;
  engineParticles: number;
  nebulaLayers: number;
  enableBloom: boolean;
  bloomIntensity: number;
  enableVignette: boolean;
  antialias: boolean;
}

export const PALETTE = {
  deepSpace: '#05070C',
  midnightNavy: '#091525',
  darkBlue: '#10243B',
  electricCyan: '#67DDF5',
  auroraBlue: '#4B8CFF',
  softWhite: '#EAF3FA',
  mutedViolet: '#A69BFF',
  solarAmber: '#FFBE69',
} as const;

export const GRAPHICS_PRESETS: Record<GraphicsQuality, GraphicsPresetConfig> = {
  low: {
    id: 'low',
    label: 'Low',
    description: 'Optimized for integrated graphics and battery life.',
    dpr: [0.8, 1.0],
    starCount: 2200,
    asteroidCount: 160,
    planetSegments: 32,
    engineParticles: 40,
    nebulaLayers: 2,
    enableBloom: false,
    bloomIntensity: 0,
    enableVignette: false,
    antialias: false,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    description: 'Balanced atmosphere, star density, and selective bloom.',
    dpr: [1.0, 1.5],
    starCount: 4800,
    asteroidCount: 340,
    planetSegments: 48,
    engineParticles: 85,
    nebulaLayers: 3,
    enableBloom: true,
    bloomIntensity: 0.55,
    enableVignette: true,
    antialias: true,
  },
  high: {
    id: 'high',
    label: 'High',
    description: 'Full starfield depth, rich atmospheres, and crisp detail.',
    dpr: [1.0, 2.0],
    starCount: 8500,
    asteroidCount: 540,
    planetSegments: 64,
    engineParticles: 140,
    nebulaLayers: 4,
    enableBloom: true,
    bloomIntensity: 0.72,
    enableVignette: true,
    antialias: true,
  },
};

export const FLIGHT_CONFIG = {
  maxCruiseSpeed: 68,
  maxBoostSpeed: 168,
  maxReverseSpeed: 28,
  forwardAccel: 42,
  boostAccel: 92,
  reverseAccel: 30,
  brakeDecel: 85,
  linearDamping: 1.35,
  pitchRate: 1.55,
  yawRate: 1.45,
  rollRate: 2.15,
  angularDamping: 5.2,
  boostDrainPerSec: 26,
  boostRechargePerSec: 15,
  boostMinToEngage: 8,
  spawnPosition: [14, 7.5, -18] as [number, number, number],
  spawnEuler: [-0.04, 0.14, 0] as [number, number, number],
} as const;

export const EXPLORATION_CONFIG = {
  scannerRange: 380,
  scannerPulseDuration: 2.4,
  scannerCooldown: 3.0,
  interactRange: 62,
  scanDurationSeconds: 2.2,
  dockingRange: 36,
} as const;

export const SHIP_LIVERIES: Record<
  ShipLiveryId,
  { name: string; accent: string; glow: string; hullTint: string; unlockHint: string }
> = {
  cerulean: {
    name: 'Cerulean Survey',
    accent: '#67DDF5',
    glow: '#4B8CFF',
    hullTint: '#D8E3EE',
    unlockHint: 'Standard Astra Expedition finish.',
  },
  solaris: {
    name: 'Solaris Gold',
    accent: '#FFBE69',
    glow: '#FF9A44',
    hullTint: '#E5DFD5',
    unlockHint: 'Complete Mission 002: Unknown Signal.',
  },
  'void-violet': {
    name: 'Void Resonance',
    accent: '#A69BFF',
    glow: '#7C6BFF',
    hullTint: '#CFD6E6',
    unlockHint: 'Complete Mission 004: The Silent Station.',
  },
  aurora: {
    name: 'Aurora Deep Range',
    accent: '#7AF5D8',
    glow: '#67DDF5',
    hullTint: '#DCEAF2',
    unlockHint: 'Complete Mission 005: Beyond the Blue.',
  },
};
