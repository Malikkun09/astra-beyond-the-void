export type PlanetArchetype = 'terranova' | 'vesper' | 'borealis' | 'nyx' | 'aurelion';

export interface MoonDefinition {
  id: string;
  name: string;
  orbitRadius: number;
  orbitSpeed: number;
  orbitOffset: number;
  orbitInclination: number;
  radius: number;
  color: string;
}

export interface PlanetDefinition {
  id: string;
  name: string;
  archetype: PlanetArchetype;
  sectorId: string;
  classification: string;
  position: [number, number, number];
  radius: number;
  rotationSpeed: number;
  axialTilt: number;
  atmosphereColor: string;
  atmosphereIntensity: number;
  atmosphereScale: number;
  hasClouds?: boolean;
  cloudSpeed?: number;
  hasAurora?: boolean;
  hasRings?: boolean;
  ringInnerRadius?: number;
  ringOuterRadius?: number;
  ringTilt?: [number, number, number];
  moons?: MoonDefinition[];
  accentColor: string;
  summary: string;
  temperature: string;
  atmosphereComposition: string;
}

export interface SectorDefinition {
  id: string;
  code: string;
  name: string;
  center: [number, number, number];
  radius: number;
  description: string;
  accentColor: string;
}

export interface SpaceStationDefinition {
  id: string;
  name: string;
  sectorId: string;
  position: [number, number, number];
  dockable: boolean;
  status: 'operational' | 'derelict';
  summary: string;
}

export interface AsteroidBeltDefinition {
  id: string;
  name: string;
  sectorId: string;
  center: [number, number, number];
  innerRadius: number;
  outerRadius: number;
  thickness: number;
  arcStart: number;
  arcEnd: number;
}

export const SECTORS: SectorDefinition[] = [
  {
    id: 'sec-01',
    code: 'SEC-01',
    name: 'Inner Cradle',
    center: [0, 0, -110],
    radius: 210,
    description: 'Temperate orbital corridor anchored by Terranova and Helios Orbital Station.',
    accentColor: '#67DDF5',
  },
  {
    id: 'sec-02',
    code: 'SEC-02',
    name: 'Aegis Belt & Volcanic Rim',
    center: [-60, 20, -320],
    radius: 290,
    description: 'Mineral-dense asteroid arc bordering the incandescent geothermal world Vesper.',
    accentColor: '#FFBE69',
  },
  {
    id: 'sec-03',
    code: 'SEC-03',
    name: 'Frost Expanse',
    center: [300, -20, -455],
    radius: 230,
    description: 'High-albedo glacial reaches lit by Borealis ion auroras and derelict relay arrays.',
    accentColor: '#4B8CFF',
  },
  {
    id: 'sec-04',
    code: 'SEC-04',
    name: 'Obsidian Veil',
    center: [-165, 68, -735],
    radius: 230,
    description: 'Dim outer corridor surrounding Nyx, saturated with unexplained harmonic emissions.',
    accentColor: '#A69BFF',
  },
  {
    id: 'sec-05',
    code: 'SEC-05',
    name: 'Outer Reach',
    center: [210, 44, -920],
    radius: 280,
    description: 'The frontier domain of ringed giant Aurelion at the edge of charted coordinates.',
    accentColor: '#FFBE69',
  },
];

export const INITIAL_PLANETS: PlanetDefinition[] = [
  {
    id: 'terranova',
    name: 'Terranova',
    archetype: 'terranova',
    sectorId: 'sec-01',
    classification: 'Temperate Oceanic World',
    position: [0, -18, -165],
    radius: 48,
    rotationSpeed: 0.025,
    axialTilt: 0.18,
    atmosphereColor: '#4BA8FF',
    atmosphereIntensity: 1.15,
    atmosphereScale: 1.075,
    hasClouds: true,
    cloudSpeed: 0.036,
    accentColor: '#67DDF5',
    summary:
      'Deep pelagic basins, emerald archipelagos, and high-altitude cyclone bands. Primary anchor for the Astra deep-space expedition.',
    temperature: '14 °C mean',
    atmosphereComposition: '76% N₂, 22% O₂, 2% Ar/H₂O',
  },
  {
    id: 'vesper',
    name: 'Vesper',
    archetype: 'vesper',
    sectorId: 'sec-02',
    classification: 'Tectonic Volcanic World',
    position: [-265, 32, -370],
    radius: 40,
    rotationSpeed: 0.032,
    axialTilt: 0.28,
    atmosphereColor: '#FF6B3D',
    atmosphereIntensity: 1.05,
    atmosphereScale: 1.08,
    accentColor: '#FFBE69',
    summary:
      'Fractured basaltic crust scarred by tidal magma rivers and glowing caldera chains radiating infrared plumes into low orbit.',
    temperature: '412 °C mean',
    atmosphereComposition: '68% CO₂, 24% SO₂, 8% N₂',
  },
  {
    id: 'borealis',
    name: 'Borealis',
    archetype: 'borealis',
    sectorId: 'sec-03',
    classification: 'Cryo-Glacial Magnetosphere',
    position: [310, -24, -445],
    radius: 44,
    rotationSpeed: 0.028,
    axialTilt: -0.22,
    atmosphereColor: '#7CE4FF',
    atmosphereIntensity: 1.1,
    atmosphereScale: 1.085,
    hasAurora: true,
    accentColor: '#67DDF5',
    summary:
      'Crystalline nitrogen-water ice sheets over a conductive subsurface sea, crowned by continuous polar plasma auroras.',
    temperature: '-128 °C mean',
    atmosphereComposition: '84% N₂, 13% CH₄, 3% Ne',
  },
  {
    id: 'nyx',
    name: 'Nyx',
    archetype: 'nyx',
    sectorId: 'sec-04',
    classification: 'Low-Albedo Anomalous World',
    position: [-168, 68, -738],
    radius: 42,
    rotationSpeed: 0.019,
    axialTilt: 0.34,
    atmosphereColor: '#9D82FF',
    atmosphereIntensity: 1.25,
    atmosphereScale: 1.09,
    accentColor: '#A69BFF',
    summary:
      'Absorbs nearly ninety percent of incident starlight while emitting narrow-band violet luminescence from deep geometric canyons.',
    temperature: '-186 °C mean',
    atmosphereComposition: '61% He, 31% N₂, 8% Trace Ionized Dust',
  },
  {
    id: 'aurelion',
    name: 'Aurelion',
    archetype: 'aurelion',
    sectorId: 'sec-05',
    classification: 'Ringed Jovian Gas Giant',
    position: [210, 44, -920],
    radius: 76,
    rotationSpeed: 0.042,
    axialTilt: 0.26,
    atmosphereColor: '#FFCA7A',
    atmosphereIntensity: 0.95,
    atmosphereScale: 1.065,
    hasRings: true,
    ringInnerRadius: 96,
    ringOuterRadius: 162,
    ringTilt: [Math.PI * 0.44, 0.14, 0.22],
    moons: [
      {
        id: 'solis-1',
        name: 'Solis I',
        orbitRadius: 178,
        orbitSpeed: 0.06,
        orbitOffset: 0.8,
        orbitInclination: 0.12,
        radius: 6.5,
        color: '#D7CDBF',
      },
      {
        id: 'solis-2',
        name: 'Solis II',
        orbitRadius: 210,
        orbitSpeed: 0.038,
        orbitOffset: 3.7,
        orbitInclination: -0.18,
        radius: 9.2,
        color: '#9CB8CC',
      },
    ],
    accentColor: '#FFBE69',
    summary:
      'Colossal golden-ochre super-giant framed by multi-division silicate and ice rings that sculpt the outer frontier.',
    temperature: '-144 °C cloud tops',
    atmosphereComposition: '88% H₂, 11% He, 1% NH₃/CH₄',
  },
];

export const SPACE_STATIONS: SpaceStationDefinition[] = [
  {
    id: 'helios-station',
    name: 'Helios Orbital Station',
    sectorId: 'sec-01',
    position: [0, 6, -42],
    dockable: true,
    status: 'operational',
    summary:
      'Primary Astra Survey Command outpost orbiting Terranova. Provides hull diagnostics, energy recharge, mission uplinks, and catalog archiving.',
  },
  {
    id: 'relay-09',
    name: 'Relay-09 Research Outpost',
    sectorId: 'sec-03',
    position: [255, -8, -515],
    dockable: false,
    status: 'derelict',
    summary:
      'Decommissioned deep-space telemetry platform drifting silently between Borealis and the Obsidian Veil.',
  },
];

export const ASTEROID_BELTS: AsteroidBeltDefinition[] = [
  {
    id: 'aegis-belt',
    name: 'Aegis Asteroid Belt',
    sectorId: 'sec-02',
    center: [45, 8, -280],
    innerRadius: 92,
    outerRadius: 176,
    thickness: 38,
    arcStart: -0.65,
    arcEnd: 1.05,
  },
];
