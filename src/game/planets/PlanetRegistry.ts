import { INITIAL_PLANETS, SECTORS, SPACE_STATIONS, ASTEROID_BELTS } from '../../data/planets';
import type {
  AsteroidBeltDefinition,
  PlanetDefinition,
  SectorDefinition,
  SpaceStationDefinition,
} from '../../data/planets';

class PlanetRegistry {
  private planets = new Map<string, PlanetDefinition>();
  private stations = new Map<string, SpaceStationDefinition>();
  private sectors = new Map<string, SectorDefinition>();
  private belts = new Map<string, AsteroidBeltDefinition>();

  constructor() {
    for (const sector of SECTORS) this.sectors.set(sector.id, sector);
    for (const planet of INITIAL_PLANETS) this.planets.set(planet.id, planet);
    for (const station of SPACE_STATIONS) this.stations.set(station.id, station);
    for (const belt of ASTEROID_BELTS) this.belts.set(belt.id, belt);
  }

  registerPlanet(planet: PlanetDefinition): void {
    this.planets.set(planet.id, planet);
  }

  getPlanet(id: string): PlanetDefinition | undefined {
    return this.planets.get(id);
  }

  getAllPlanets(): PlanetDefinition[] {
    return Array.from(this.planets.values());
  }

  getAllStations(): SpaceStationDefinition[] {
    return Array.from(this.stations.values());
  }

  getStation(id: string): SpaceStationDefinition | undefined {
    return this.stations.get(id);
  }

  getAllSectors(): SectorDefinition[] {
    return Array.from(this.sectors.values());
  }

  getSector(id: string): SectorDefinition | undefined {
    return this.sectors.get(id);
  }

  getAllAsteroidBelts(): AsteroidBeltDefinition[] {
    return Array.from(this.belts.values());
  }

  /**
   * Resolves the closest sector for any 3D coordinate.
   */
  resolveSectorForPosition(x: number, y: number, z: number): SectorDefinition {
    let best = SECTORS[0];
    let bestDistSq = Infinity;
    for (const sector of this.sectors.values()) {
      const dx = x - sector.center[0];
      const dy = y - sector.center[1];
      const dz = z - sector.center[2];
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = sector;
      }
    }
    return best;
  }
}

export const planetRegistry = new PlanetRegistry();
