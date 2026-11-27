import { create } from 'zustand';
import { INITIAL_MISSIONS } from '../data/missions';
import { gameEvents } from '../game/core/GameEvents';
import type { ShipLiveryId } from '../game/core/GameConfig';

export interface MissionEvaluationContext {
  discoveredIds: string[];
  currentSectorId: string;
}

export interface MissionCompletionResult {
  completedMissionId: string;
  title: string;
  rewardCredits: number;
  rewardLivery?: ShipLiveryId;
}

interface MissionState {
  completedMissionIds: string[];
  activeMissionId: string | null;
  setActiveMission: (id: string | null) => void;
  hydrateMissions: (completedIds: string[], activeId: string | null) => void;
  evaluateProgress: (ctx: MissionEvaluationContext) => MissionCompletionResult[];
  getMissionProgress: (missionId: string, ctx: MissionEvaluationContext) => { current: number; target: number };
  resetMissions: () => void;
}

function checkMissionCompletion(missionId: string, ctx: MissionEvaluationContext): { current: number; target: number } {
  const discovered = new Set(ctx.discoveredIds);
  switch (missionId) {
    case 'mission-001':
      return { current: discovered.has('poi-helios-buoy') ? 1 : 0, target: 1 };
    case 'mission-002':
      return { current: discovered.has('poi-aegis-signal') ? 1 : 0, target: 1 };
    case 'mission-003':
      return { current: Math.min(3, discovered.size), target: 3 };
    case 'mission-004':
      return { current: discovered.has('poi-silent-station') ? 1 : 0, target: 1 };
    case 'mission-005': {
      const done = discovered.has('poi-aurelion-shepherd') || ctx.currentSectorId === 'sec-05';
      return { current: done ? 1 : 0, target: 1 };
    }
    default:
      return { current: 0, target: 1 };
  }
}

export const useMissionStore = create<MissionState>((set, get) => ({
  completedMissionIds: [],
  activeMissionId: INITIAL_MISSIONS[0].id,

  setActiveMission: (id) => set({ activeMissionId: id }),

  hydrateMissions: (completedIds, activeId) => {
    const validCompleted = completedIds.filter((id) =>
      INITIAL_MISSIONS.some((m) => m.id === id),
    );
    const nextActive =
      activeId && !validCompleted.includes(activeId)
        ? activeId
        : INITIAL_MISSIONS.find((m) => !validCompleted.includes(m.id))?.id ?? null;
    set({ completedMissionIds: validCompleted, activeMissionId: nextActive });
  },

  getMissionProgress: (missionId, ctx) => checkMissionCompletion(missionId, ctx),

  evaluateProgress: (ctx) => {
    const state = get();
    const newlyCompleted: MissionCompletionResult[] = [];
    const nextCompleted = [...state.completedMissionIds];

    for (const mission of INITIAL_MISSIONS) {
      if (nextCompleted.includes(mission.id)) continue;
      const progress = checkMissionCompletion(mission.id, ctx);
      if (progress.current >= progress.target) {
        nextCompleted.push(mission.id);
        newlyCompleted.push({
          completedMissionId: mission.id,
          title: mission.title,
          rewardCredits: mission.rewardCredits,
          rewardLivery: mission.rewardLivery,
        });
        gameEvents.emit('mission:completed', {
          id: mission.id,
          title: mission.title,
          rewardCredits: mission.rewardCredits,
        });
      }
    }

    if (newlyCompleted.length > 0) {
      const nextActive =
        state.activeMissionId && !nextCompleted.includes(state.activeMissionId)
          ? state.activeMissionId
          : INITIAL_MISSIONS.find((m) => !nextCompleted.includes(m.id))?.id ?? null;
      set({ completedMissionIds: nextCompleted, activeMissionId: nextActive });
    }

    return newlyCompleted;
  },

  resetMissions: () =>
    set({
      completedMissionIds: [],
      activeMissionId: INITIAL_MISSIONS[0].id,
    }),
}));
