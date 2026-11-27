export interface GameEventMap {
  'scanner:pulse': { origin: [number, number, number]; detectedIds: string[] };
  'discovery:found': { id: string; name: string; category: string };
  'mission:completed': { id: string; title: string; rewardCredits: number };
  'station:dock': { stationId: string; stationName: string };
  'station:undock': { stationId: string };
  'ship:collision': { severity: number; source: string };
  'navigation:waypoint': { targetId: string | null; label: string | null };
  'ui:notification': {
    title: string;
    detail?: string;
    tone?: 'cyan' | 'amber' | 'violet';
  };
}

type EventHandler<T> = (payload: T) => void;

class EventBus {
  private listeners = new Map<keyof GameEventMap, Set<EventHandler<unknown>>>();

  on<K extends keyof GameEventMap>(event: K, handler: EventHandler<GameEventMap[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler as EventHandler<unknown>);
    return () => this.off(event, handler);
  }

  off<K extends keyof GameEventMap>(event: K, handler: EventHandler<GameEventMap[K]>): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.delete(handler as EventHandler<unknown>);
  }

  emit<K extends keyof GameEventMap>(event: K, payload: GameEventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const handler of set) {
      handler(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}

export const gameEvents = new EventBus();
