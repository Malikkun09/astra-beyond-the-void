# ASTRA: BEYOND THE VOID

> *"The universe is not empty. It's waiting."*

An interactive, browser-native 3D space exploration game built with **Three.js**, **React Three Fiber**, **TypeScript**, and **Tailwind CSS v4**. Pilot the independent survey spacecraft **ASTRA-IV** from Helios Orbital Station across five distinct planetary sectors, scan celestial anomalies, complete exploration missions, plot courses on a 3D holographic galactic map, and build your personal Exploration Database.

---

## System Requirements

- **Node.js**: 20.x or newer (tested on Node.js 26.13.0 / npm 11.20.0)
- **Browser**: Modern desktop browser with WebGL 2 support (Chromium/Chrome, Edge, Firefox, Safari)
- **Hardware**: Runs on integrated graphics via the built-in **Low** graphics preset; **Medium** and **High** presets target 60 FPS on modern laptops and desktops.

---

## Installation

```bash
cd astra-beyond-the-void
npm install
```

To run browser-level Playwright E2E tests (optional, first time only):

```bash
npx playwright install chromium
```

---

## Development, Test & Build Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite development server with HMR |
| `npm run typecheck` | Run strict TypeScript checking (`tsc -b --noEmit`) |
| `npm run build` | Type-check and compile optimized production bundle into `dist/` |
| `npm run preview` | Preview the built production bundle locally |
| `npm run lint` | Run static analysis across all TypeScript/TSX files |
| `npm test` | Run Vitest unit and React component tests |
| `npm run test:e2e` | Run headless Chromium Playwright browser smoke & interaction tests |

---

## Spacecraft Controls

| Input | Action |
| --- | --- |
| `W` / `S` | Forward / reverse thrust |
| `A` / `D` | Roll spacecraft left / right |
| `Mouse` (click canvas to lock, or click-drag) / `Arrow Keys` | Pitch & yaw steering |
| `SHIFT` | Engage plasma boost thrusters |
| `SPACE` | Emergency inertial braking |
| `C` | Trigger radial exploration scanner pulse |
| `E` | Hold to scan nearby exploration anomaly · Press near Helios Station to dock |
| `F` | Switch between Third-Person Chase Camera and Cockpit Optical HUD |
| `M` or `TAB` | Open / close interactive 3D Galactic Navigation Map |
| `B` / `J` | Open Exploration Database / Mission Log |
| `ESC` | Release pointer lock, close overlays, or toggle Pause Menu |

On touch-enabled tablets/phones (`pointer: coarse`), a compact virtual flight pad renders automatically in the HUD.

---

## Current Features

- **Real-Time 3D Star System**: Multi-layer parallax `BufferGeometry` starfield, drifting cosmic dust motes, animated volumetric nebula backdrop, and 5 uniquely shaded procedural planets (**Terranova**, **Vesper**, **Borealis** with polar auroras, **Nyx**, and ringed gas giant **Aurelion** with two orbiting moons).
- **Instanced Asteroid Belt & Orbital Stations**: Hundreds of sculpted rotating asteroids rendered in 3 `InstancedMesh` draw calls inside the **Aegis Asteroid Belt**, plus dockable **Helios Orbital Station** and derelict **Relay-09**.
- **Responsive 6-DOF Arcade Flight**: Frame-rate-independent `FlightController` with momentum, angular damping, boost capacitor recharge, emergency braking, and lightweight upper-atmosphere / asteroid deflection physics.
- **Exploration Scanner & 10 Discoveries**: Expanding 3D scanner pulse wave (`[C]`), proximity interaction with scan progress (`[E]`), scientific log recording, and persistent Exploration Database.
- **5 Exploration Missions & Unlockable Ship Liveries**: Completing missions earns exploration credits and unlocks spacecraft hull finishes (*Cerulean Survey*, *Solaris Gold*, *Void Resonance*, *Aurora Deep Range*) customizable at Helios Station.
- **3D Holographic Galactic Map**: Interactive orbitable star map with category filters, coordinate readouts, distance telemetry, and live on-screen / off-screen HUD waypoint chevrons.
- **Atmospheric Procedural Audio**: Howler-powered soundscape and dynamic Web Audio thruster harmonics honoring browser autoplay policies with independent Master, Music, and SFX sliders.
- **Graphics Presets & Local Save System**: `Low`, `Medium`, and `High` presets plus versioned localStorage persistence for progress and settings.

---

## Known Limitations

- **Procedural 3D Geometry**: Spacecraft, stations, asteroids, and anomalies currently use modular procedural Three.js geometry rather than external `.glb` models; see [docs/ASSET_PIPELINE.md](docs/ASSET_PIPELINE.md) for drop-in GLB replacement instructions.
- **Cockpit View**: Cockpit perspective uses an optical canopy HUD visor overlay paired with a forward-mounted camera rather than a full 3D modeled interior cockpit.
- **Collision Physics**: Uses a deterministic sphere-deflection `CollisionSystem` rather than full rigid-body physics (`@react-three/rapier` can be enabled later for docking bay interiors or surface landings).
- **Save Storage**: Progress persists locally in browser `localStorage`; cloud synchronization is not enabled in v0.1.

---

## Project Documentation

- [Architecture Overview](docs/ARCHITECTURE.md)
- [Technology Stack & Compatibility](docs/TECH_STACK.md)
- [Game Design Document](docs/GAME_DESIGN.md)
- [Asset Pipeline & GLB Integration](docs/ASSET_PIPELINE.md)
- [Performance & Graphics Presets](docs/PERFORMANCE.md)
