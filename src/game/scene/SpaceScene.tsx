import { lazy, Suspense, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { POINTS_OF_INTEREST } from '../../data/discoveries';
import { useGameStore } from '../../store/gameStore';
import { useSettingsStore } from '../../store/settingsStore';
import { audioManager } from '../audio/AudioManager';
import { GRAPHICS_PRESETS } from '../core/GameConfig';
import { gameEvents } from '../core/GameEvents';
import { shipRuntime } from '../core/ShipTelemetry';
import { AsteroidField } from '../environment/AsteroidField';
import { SpaceStation } from '../environment/SpaceStation';
import { discoverySystem } from '../exploration/DiscoverySystem';
import { PointsOfInterest } from '../exploration/PointsOfInterest';
import { scanner } from '../exploration/Scanner';
import { navigationSystem } from '../navigation/NavigationSystem';
import { collisionSystem } from '../physics/CollisionSystem';
import { Planet } from '../planets/Planet';
import { planetRegistry } from '../planets/PlanetRegistry';
import { flightController } from '../spacecraft/FlightController';
import { ShipCamera } from '../spacecraft/ShipCamera';
import { Spaceship } from '../spacecraft/Spaceship';
import { inputSystem } from '../systems/InputSystem';
import { performanceManager } from '../systems/PerformanceManager';
import { Lighting } from './Lighting';
import { Nebula } from './Nebula';
import { Starfield } from './Starfield';

const PostEffects = lazy(() => import('./PostEffects'));

export function SpaceScene() {
  const { camera } = useThree();

  const screen = useGameStore((s) => s.screen);
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const selectedLivery = useGameStore((s) => s.selectedLivery);
  const discoveries = useGameStore((s) => s.discoveries);
  const detectedPoiIds = useGameStore((s) => s.detectedPoiIds);
  const selectedWaypointId = useGameStore((s) => s.selectedWaypointId);

  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);
  const motionEffects = useSettingsStore((s) => s.motionEffects);
  const cameraDistance = useSettingsStore((s) => s.cameraDistance);

  const preset = GRAPHICS_PRESETS[graphicsQuality];
  const planets = useMemo(() => planetRegistry.getAllPlanets(), []);
  const lastCollisionCueRef = useRef(0);
  const sectorCheckAccumulator = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    shipRuntime.fps = performanceManager.recordFrameDelta(delta);

    const game = useGameStore.getState();
    const settings = useSettingsStore.getState();
    const isActivelyFlying = game.screen === 'playing' && game.activeOverlay === null;

    if (isActivelyFlying) {
      const snapshot = inputSystem.sampleFlightInput(settings.mouseSensitivity, settings.invertY);
      const { collision } = flightController.step(shipRuntime, snapshot, dt, collisionSystem);

      if (collision.collided && state.clock.elapsedTime - lastCollisionCueRef.current > 0.75) {
        lastCollisionCueRef.current = state.clock.elapsedTime;
        audioManager.playCue('collision');
        gameEvents.emit('ship:collision', {
          severity: collision.severity,
          source: collision.source,
        });
        if (collision.severity > 0.2) {
          game.pushNotification(
            'Hull Deflection',
            `Proximity shield grazed ${collision.source}.`,
            'amber',
          );
        }
      }

      scanner.update(shipRuntime, dt);

      const disc = discoverySystem.update(
        shipRuntime,
        dt,
        snapshot.interactHeld,
        game.discoveries,
      );
      if (disc.completedPoiId) {
        const recorded = game.recordDiscovery(disc.completedPoiId);
        if (recorded) {
          audioManager.playCue('discovery');
        }
      }

      // Throttled sector check (every 0.4s)
      sectorCheckAccumulator.current += dt;
      if (sectorCheckAccumulator.current >= 0.4) {
        sectorCheckAccumulator.current = 0;
        const sector = planetRegistry.resolveSectorForPosition(
          shipRuntime.position.x,
          shipRuntime.position.y,
          shipRuntime.position.z,
        );
        if (sector.id !== game.currentSectorId) {
          game.setCurrentSector(sector.id);
          game.pushNotification(
            `Entered ${sector.code}: ${sector.name}`,
            sector.description,
            'violet',
          );
        }
      }

      // Update continuous engine audio hum
      const speedNorm = Math.min(1, shipRuntime.speed / 120);
      audioManager.updateEngine(speedNorm, shipRuntime.isBoosting, true);
    } else {
      scanner.update(shipRuntime, dt);
      audioManager.updateEngine(0, false, false);
    }

    // Project active waypoint + nearby detected POIs for HUD indicators (zero React updates)
    const wp = navigationSystem.getTargetById(game.selectedWaypointId);
    if (wp) {
      const kind = wp.kind === 'belt' ? 'poi' : wp.kind;
      shipRuntime.waypointMarker = navigationSystem.projectToScreen(
        wp.id,
        wp.name,
        wp.position,
        kind,
        camera,
        shipRuntime.position,
        Boolean(game.discoveries[wp.id]),
      );
    } else {
      shipRuntime.waypointMarker = null;
    }

    const projectedPois = [];
    const detectedLookup = new Set(game.detectedPoiIds);
    for (const poi of POINTS_OF_INTEREST) {
      if (poi.id === game.selectedWaypointId) continue;
      if (!detectedLookup.has(poi.id) && !game.discoveries[poi.id]) continue;
      const dist = navigationSystem.computeDistance(shipRuntime.position, poi.position);
      if (dist <= 440) {
        const marker = navigationSystem.projectToScreen(
          poi.id,
          poi.name,
          poi.position,
          'poi',
          camera,
          shipRuntime.position,
          Boolean(game.discoveries[poi.id]),
        );
        if (marker.onScreen) {
          projectedPois.push(marker);
        }
      }
    }
    shipRuntime.highlightedPois = projectedPois;
  });

  return (
    <>
      <color attach="background" args={['#05070C']} />
      <Lighting />
      <Nebula quality={graphicsQuality} motionEffects={motionEffects} />
      <Starfield quality={graphicsQuality} motionEffects={motionEffects} />

      {/* Planetary System */}
      {planets.map((planet) => (
        <Planet
          key={planet.id}
          planet={planet}
          segments={preset.planetSegments}
          motionEffects={motionEffects}
        />
      ))}

      {/* Instanced Asteroid Belt */}
      <AsteroidField quality={graphicsQuality} motionEffects={motionEffects} />

      {/* Orbital Stations */}
      <SpaceStation motionEffects={motionEffects} />

      {/* Discoverable Exploration Points + Scanner Pulse Wave */}
      <PointsOfInterest
        discoveredIds={discoveries}
        detectedPoiIds={detectedPoiIds}
        selectedWaypointId={selectedWaypointId}
        motionEffects={motionEffects}
      />

      {/* Player Spacecraft */}
      <Spaceship
        livery={selectedLivery}
        quality={graphicsQuality}
        cameraMode={cameraMode}
        motionEffects={motionEffects}
      />

      {/* Adaptive Camera Controller */}
      <ShipCamera
        cameraMode={cameraMode}
        screen={screen}
        cameraDistance={cameraDistance}
        motionEffects={motionEffects}
      />

      {/* Quality-gated lazy-loaded Post-Processing (never loaded on LOW preset) */}
      {preset.enableBloom && activeOverlay === null && (
        <Suspense fallback={null}>
          <PostEffects
            quality={graphicsQuality}
            bloomIntensity={preset.bloomIntensity}
            enableVignette={preset.enableVignette}
          />
        </Suspense>
      )}
    </>
  );
}
