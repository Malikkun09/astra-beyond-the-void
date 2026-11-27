export type DiscoveryCategory =
  | 'Ancient Scientific Beacon'
  | 'Unidentified Energy Signal'
  | 'Abandoned Research Station'
  | 'Strange Planetary Formation'
  | 'Rare Asteroid Formation'
  | 'Orbital Research Satellite'
  | 'Unknown Celestial Object';

export interface PointOfInterestDefinition {
  id: string;
  name: string;
  category: DiscoveryCategory;
  sectorId: string;
  coordinatesLabel: string;
  position: [number, number, number];
  signalColor: string;
  visualType: 'beacon' | 'anomaly' | 'station' | 'spire' | 'crystal' | 'satellite' | 'artifact';
  shortDescription: string;
  scientificLog: string;
  creditsReward: number;
}

export const POINTS_OF_INTEREST: PointOfInterestDefinition[] = [
  {
    id: 'poi-helios-buoy',
    name: 'Helios Calibration Buoy',
    category: 'Orbital Research Satellite',
    sectorId: 'sec-01',
    coordinatesLabel: 'SEC-01 · 018.4 / 014.0 / -078.2',
    position: [-18, 14, -78],
    signalColor: '#67DDF5',
    visualType: 'satellite',
    shortDescription: 'Active telemetry calibration satellite maintaining Terranova orbital drift tables.',
    scientificLog:
      'Optical transponders confirm nominal laser alignment with Helios Station. Embedded telemetry also logs an anomalous harmonic echo originating 210 units northeast toward the Aegis Belt.',
    creditsReward: 150,
  },
  {
    id: 'poi-terranova-arch',
    name: 'Terranova Magneto-Spire',
    category: 'Strange Planetary Formation',
    sectorId: 'sec-01',
    coordinatesLabel: 'SEC-01 · 056.0 / 009.5 / -132.0',
    position: [56, 9.5, -132],
    signalColor: '#67DDF5',
    visualType: 'spire',
    shortDescription: 'Suspended ionized dust filament aligned along Terranova’s equatorial magnetic shear.',
    scientificLog:
      'Charged silicate particles oscillate along magnetic flux lines at 420 km altitude, producing faint aurora ribbons visible even on the daylight hemisphere.',
    creditsReward: 200,
  },
  {
    id: 'poi-aegis-signal',
    name: 'Echo-7 Harmonic Signal',
    category: 'Unidentified Energy Signal',
    sectorId: 'sec-02',
    coordinatesLabel: 'SEC-02 · 134.0 / 015.0 / -252.0',
    position: [134, 15, -252],
    signalColor: '#FFBE69',
    visualType: 'anomaly',
    shortDescription: 'Pulsing broadband signal trapped inside a quiet pocket of the Aegis Asteroid Belt.',
    scientificLog:
      'Spectral decomposition reveals repeating prime-interval phase modulation embedded in natural solar-wind interference. Source vector triangulates directly toward Borealis and Relay-09.',
    creditsReward: 350,
  },
  {
    id: 'poi-aegis-monolith',
    name: 'Ferro-Crystalline Drift',
    category: 'Rare Asteroid Formation',
    sectorId: 'sec-02',
    coordinatesLabel: 'SEC-02 · 184.0 / -004.0 / -296.0',
    position: [184, -4, -296],
    signalColor: '#FFBE69',
    visualType: 'crystal',
    shortDescription: 'Metallic asteroid cluster veined with translucent piezo-crystalline lattice facets.',
    scientificLog:
      'Micro-fracture spectroscopy indicates slow cooling inside a shattered proto-planetary core over 3.8 billion years. High scientific value for deep-range sensor optics.',
    creditsReward: 275,
  },
  {
    id: 'poi-vesper-beacon',
    name: 'Pyre Thermal Beacon',
    category: 'Ancient Scientific Beacon',
    sectorId: 'sec-02',
    coordinatesLabel: 'SEC-02 · -204.0 / 044.0 / -332.0',
    position: [-204, 44, -332],
    signalColor: '#FFBE69',
    visualType: 'beacon',
    shortDescription: 'Heat-shielded archaic probe harvesting Vesper’s infrared output to power a faint beacon.',
    scientificLog:
      'Constructed from non-terrestrial ceramic-tungsten alloys. Its memory core preserves centuries of tidal vulcanism recordings predating Astra’s arrival by millennia.',
    creditsReward: 325,
  },
  {
    id: 'poi-vesper-plume',
    name: 'Caldera Ion Plume',
    category: 'Strange Planetary Formation',
    sectorId: 'sec-02',
    coordinatesLabel: 'SEC-02 · -312.0 / 022.0 / -412.0',
    position: [-312, 22, -412],
    signalColor: '#FF8B5E',
    visualType: 'spire',
    shortDescription: 'Orbital sulfur-ash geyser escaping Vesper’s upper exosphere into a luminous trail.',
    scientificLog:
      'Tidal shear ejects superheated particulates beyond escape velocity, seeding a tenuous golden dust torus along Vesper’s trailing orbital arc.',
    creditsReward: 250,
  },
  {
    id: 'poi-silent-station',
    name: 'Relay-09 Archive Core',
    category: 'Abandoned Research Station',
    sectorId: 'sec-03',
    coordinatesLabel: 'SEC-03 · 255.0 / -008.0 / -515.0',
    position: [255, -8, -515],
    signalColor: '#4B8CFF',
    visualType: 'station',
    shortDescription: 'Silent research outpost drifting on reserve capacitors with intact survey logs.',
    scientificLog:
      'Final automated entry — Stardate 2418.4: "Deep array locked onto synchronized signals from Nyx and Aurelion rings. Crew evacuated per protocol; archive left broadcasting on low-power beacon."',
    creditsReward: 450,
  },
  {
    id: 'poi-borealis-lens',
    name: 'Borealis Aurora Array',
    category: 'Orbital Research Satellite',
    sectorId: 'sec-03',
    coordinatesLabel: 'SEC-03 · 354.0 / 020.0 / -428.0',
    position: [354, 20, -428],
    signalColor: '#67DDF5',
    visualType: 'satellite',
    shortDescription: 'Polar interferometer array sampling magnetospheric currents above Borealis.',
    scientificLog:
      'Subsurface induction signatures confirm a 90-kilometer liquid saline ocean beneath Borealis’s glacial shell, warmed by deep core tidal flexing.',
    creditsReward: 300,
  },
  {
    id: 'poi-nyx-obelisk',
    name: 'Nyx Resonance Monolith',
    category: 'Ancient Scientific Beacon',
    sectorId: 'sec-04',
    coordinatesLabel: 'SEC-04 · -118.0 / 082.0 / -692.0',
    position: [-118, 82, -692],
    signalColor: '#A69BFF',
    visualType: 'beacon',
    shortDescription: 'Geometric obsidian relay hovering in synchronous orbit above Nyx’s terminator.',
    scientificLog:
      'Emits phase-coherent gravimetric pulses synchronized with the Aurelion Ring Echo. Appears to function as part of an ancient interstellar cartography network.',
    creditsReward: 425,
  },
  {
    id: 'poi-aurelion-shepherd',
    name: 'Aurelion Ring Echo',
    category: 'Unknown Celestial Object',
    sectorId: 'sec-05',
    coordinatesLabel: 'SEC-05 · 138.0 / 056.0 / -822.0',
    position: [138, 56, -822],
    signalColor: '#FFBE69',
    visualType: 'artifact',
    shortDescription: 'Luminous crystalline body carving an unnaturally clean gap inside Aurelion’s rings.',
    scientificLog:
      'Zero thermal signature despite steady photonic emission. Wavefront analysis maps star coordinates far beyond the Outer Reach — the gateway to deeper uncharted sectors.',
    creditsReward: 600,
  },
];
