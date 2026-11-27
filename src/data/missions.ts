import type { ShipLiveryId } from '../game/core/GameConfig';

export interface MissionDefinition {
  id: string;
  code: string;
  title: string;
  description: string;
  objective: string;
  targetWaypointId?: string;
  targetCount: number;
  rewardCredits: number;
  rewardLivery?: ShipLiveryId;
  rewardLabel: string;
}

export const INITIAL_MISSIONS: MissionDefinition[] = [
  {
    id: 'mission-001',
    code: 'MISSION 001',
    title: 'First Contact',
    description:
      'Depart Helios Orbital Station, test your maneuvering thrusters around Terranova, and scan the Helios Calibration Buoy.',
    objective: 'Scan the Helios Calibration Buoy near Terranova.',
    targetWaypointId: 'poi-helios-buoy',
    targetCount: 1,
    rewardCredits: 250,
    rewardLabel: '250 Credits · Telemetry Uplink',
  },
  {
    id: 'mission-002',
    code: 'MISSION 002',
    title: 'Unknown Signal',
    description:
      'An anomalous prime-interval transmission was detected inside the Aegis Asteroid Belt. Navigate the debris arc and scan its source.',
    objective: 'Investigate the Echo-7 Harmonic Signal in the Aegis Belt.',
    targetWaypointId: 'poi-aegis-signal',
    targetCount: 1,
    rewardCredits: 400,
    rewardLivery: 'solaris',
    rewardLabel: '400 Credits · Solaris Gold Livery',
  },
  {
    id: 'mission-003',
    code: 'MISSION 003',
    title: 'Deep Scan',
    description:
      'Expand the Astra Exploration Database by locating and scanning at least three distinct celestial points of interest.',
    objective: 'Record 3 discoveries across the system.',
    targetCount: 3,
    rewardCredits: 500,
    rewardLabel: '500 Credits · Extended Archive Record',
  },
  {
    id: 'mission-004',
    code: 'MISSION 004',
    title: 'The Silent Station',
    description:
      'Relay-09 went dark near the Frost Expanse years ago. Approach the abandoned research outpost and extract its archive core.',
    objective: 'Scan Relay-09 Archive Core near Borealis.',
    targetWaypointId: 'poi-silent-station',
    targetCount: 1,
    rewardCredits: 650,
    rewardLivery: 'void-violet',
    rewardLabel: '650 Credits · Void Resonance Livery',
  },
  {
    id: 'mission-005',
    code: 'MISSION 005',
    title: 'Beyond the Blue',
    description:
      'Chart a deep-range course to the Outer Reach around ringed gas giant Aurelion and investigate the Aurelion Ring Echo.',
    objective: 'Reach Sector 05 and scan the Aurelion Ring Echo.',
    targetWaypointId: 'poi-aurelion-shepherd',
    targetCount: 1,
    rewardCredits: 900,
    rewardLivery: 'aurora',
    rewardLabel: '900 Credits · Aurora Deep Range Livery',
  },
];
