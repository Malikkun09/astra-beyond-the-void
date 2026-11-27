import { INITIAL_MISSIONS } from '../../data/missions';
import type { MissionDefinition } from '../../data/missions';

class MissionRegistry {
  private missions = new Map<string, MissionDefinition>();

  constructor() {
    for (const m of INITIAL_MISSIONS) {
      this.missions.set(m.id, m);
    }
  }

  registerMission(mission: MissionDefinition): void {
    this.missions.set(mission.id, mission);
  }

  getMission(id: string): MissionDefinition | undefined {
    return this.missions.get(id);
  }

  getAllMissions(): MissionDefinition[] {
    return Array.from(this.missions.values());
  }
}

export const missionRegistry = new MissionRegistry();
