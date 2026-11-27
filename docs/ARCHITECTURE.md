# Architecture — ASTRA: Beyond the Void

## Core Architectural Principle: Dual-Speed State Separation

A common pitfall in React + Three.js games is storing 60 FPS spacecraft positions inside React or Zustand state, triggering full DOM reconciliation every animation frame.

**ASTRA** strictly separates state into two layers:

1. **High-Frequency Mutable Simulation State (`src/game/core/ShipTelemetry.ts`)**
   - `shipRuntime` stores live `THREE.Vector3` position, velocity, `THREE.Quaternion` orientation, angular velocity, boost capacitor, hull integrity, scanner pulse timers, and projected screen-space waypoint coordinates.
   - Updated exclusively inside R3F's `useFrame` loop (`SpaceScene.tsx`) with zero per-frame heap allocations.
   - Read directly by `Spaceship.tsx`, `ShipCamera.tsx`, `EngineEffects.tsx`, and `Starfield.tsx`.
   - Sampled by `GameHud.tsx` on a throttled ~16 Hz interval so telemetry displays remain crisp while keeping React CPU overhead minimal.

2. **Discrete Gameplay & UI State (`src/store/`)**
   - `gameStore.ts`: active screen (`menu | playing | paused | docked`), overlay modals, camera mode, current sector, selected waypoint, discovery records, unlocked/selected ship liveries, credits, and transient notifications.
   - `missionStore.ts`: mission evaluation, active objective tracking, and completion rewards.
   - `settingsStore.ts`: audio levels, graphics quality preset, motion effects, mouse sensitivity, camera distance, and Y-axis inversion (auto-persisted to `localStorage`).

---

## Directory Structure

```text
astra-beyond-the-void/
├── public/
│   ├── assets/
│   │   ├── models/         # Drop-in GLB spacecraft, stations, props
│   │   ├── textures/       # Future KTX2 / WebP surface maps
│   │   ├── audio/          # Future studio OGG/MP3 stems
│   │   ├── fonts/
│   │   └── environments/   # Future HDR equirectangular skyboxes
│   └── favicon.svg
├── src/
│   ├── app/
│   │   ├── App.tsx                 # ErrorBoundary root
│   │   └── GameApplication.tsx     # Canvas mount, InputSystem wiring, overlay router
│   ├── components/
│   │   ├── common/ErrorBoundary.tsx
│   │   ├── hud/
│   │   │   ├── GameHud.tsx         # Aerospace telemetry HUD, reticles, touch pad
│   │   │   └── CockpitOverlay.tsx  # Optical canopy visor overlay
│   │   └── menus/                  # MainMenu, PauseMenu, Settings, Database, StationTerminal, Controls, About
│   ├── data/                       # Declarative world registries (planets, discoveries, missions)
│   ├── game/
│   │   ├── audio/AudioManager.ts
│   │   ├── core/                   # GameConfig, GameEvents, ShipTelemetry
│   │   ├── environment/            # AsteroidField (InstancedMesh), SpaceStation
│   │   ├── exploration/            # Scanner, DiscoverySystem, PointsOfInterest
│   │   ├── missions/MissionRegistry.ts
│   │   ├── navigation/             # NavigationSystem, GalacticMap (3D holographic projection)
│   │   ├── physics/CollisionSystem.ts
│   │   ├── planets/                # Planet (procedural GLSL), Atmosphere, PlanetRegistry
│   │   ├── scene/                  # SpaceScene, Lighting, Starfield, Nebula
│   │   ├── spacecraft/             # Spaceship, FlightController, ShipCamera, EngineEffects
│   │   └── systems/                # InputSystem, SaveSystem, PerformanceManager
│   ├── store/                      # Zustand stores (gameStore, settingsStore, missionStore)
│   └── styles/                     # globals.css, hud.css, menus.css
└── tests/
    ├── unit/                       # Vitest logic & component tests
    └── e2e/                        # Playwright Chromium browser tests
```

---

## Data Flow per Frame

```text
Keyboard / PointerLock / Drag / Touch
              │
              ▼
         InputSystem.sampleFlightInput()
              │
              ▼
      FlightController.step(shipRuntime, input, dt, collisionSystem)
              │
      ┌───────┼───────────────┬────────────────────┐
      ▼       ▼               ▼                    ▼
  Spaceship  ShipCamera   DiscoverySystem      NavigationSystem
  (mesh sync) (follow)    & Scanner            (3D -> 2D markers)
                              │
                   (Discrete events only)
                              ▼
                 gameStore / missionStore / SaveSystem
```

---

## Extensibility Points

- **Adding Planets**: Call `planetRegistry.registerPlanet(...)` or append to `INITIAL_PLANETS` in `src/data/planets.ts`. `SpaceScene`, `CollisionSystem`, `GalacticMap`, and `DatabaseModal` pick up registered planets automatically.
- **Adding Points of Interest**: Append to `POINTS_OF_INTEREST` in `src/data/discoveries.ts`. `PointsOfInterest.tsx`, `Scanner`, `DiscoverySystem`, `GalacticMap`, and `DatabaseModal` integrate new entries automatically.
- **Adding Missions**: Append to `INITIAL_MISSIONS` in `src/data/missions.ts` and add its completion evaluator in `missionStore.ts`.
- **Save Schema Migrations**: `SaveSystem.ts` validates `version: SAVE_SCHEMA_VERSION` and sanitizes all fields defensively, allowing future v2 migrations or cloud sync adapters behind the same interface.
