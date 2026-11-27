# Asset Pipeline & Extensibility — ASTRA: Beyond the Void

## Directory Layout

All external static assets belong under `public/assets/` grouped by type:

```text
public/assets/
├── models/        # Compressed .glb models (spacecraft, stations, satellites, asteroids)
├── textures/      # Basis Universal .ktx2 or WebP surface / normal / ORM maps
├── audio/         # Compressed .ogg / .mp3 ambience and SFX cues
├── fonts/         # Optional self-hosted WOFF2 geometric/mono fonts
└── environments/  # Optional .hdr equirectangular lighting maps
```

---

## Current Procedural Placeholders & GLB Replacement Guide

In v0.1, all 3D models are built procedurally using Three.js geometries and custom GLSL shaders so the repository has zero broken links or unverified third-party downloads. Every major entity is isolated in its own React component so a `.glb` asset can drop in without altering flight physics, scanning, or game state:

| Entity | Current Procedural Module | Drop-In GLB Path | Integration Notes |
| --- | --- | --- | --- |
| Player Spacecraft | `src/game/spacecraft/Spaceship.tsx` | `public/assets/models/astra-iv.glb` | Keep nose aligned along `-Z`, up along `+Y`, overall wingspan ~7 units. Attach `EngineEffects` to left/right nozzle sockets. |
| Helios Station | `src/game/environment/SpaceStation.tsx` | `public/assets/models/helios-station.glb` | Center structural core at `[0, 0, 0]`, docking ring oriented toward `+Z` at `z ≈ 11`. |
| Asteroids (3 variants) | `src/game/environment/AsteroidField.tsx` | `public/assets/models/asteroids.glb` | Extract 3 mesh geometries from `useGLTF` nodes and pass directly to the existing 3 `InstancedMesh` buckets. |
| Exploration POIs | `src/game/exploration/PointsOfInterest.tsx` | `public/assets/models/poi-*.glb` | Map `poi.visualType` to preloaded GLB scenes cloned cleanly per instance. |

### Recommended GLB Loader Pattern

Use `@react-three/drei`'s `useGLTF` (which handles caching, Draco, and Meshopt automatically) inside a `<Suspense>` boundary:

```tsx
import { useGLTF } from '@react-three/drei';

export function AstraShipModel() {
  const { scene } = useGLTF('/assets/models/astra-iv.glb');
  return <primitive object={scene} />;
}

useGLTF.preload('/assets/models/astra-iv.glb');
```

---

## Model & Texture Optimization Standards

- **Format**: Binary glTF 2.0 (`.glb`) compressed with **Meshopt** or **Draco** (`gltf-transform optimize`).
- **Triangle Budgets**:
  - Player spacecraft: `< 25,000` triangles
  - Orbital station: `< 40,000` triangles
  - Asteroid variant (instanced): `< 600` triangles per variant
  - POI anomalies/beacons: `< 5,000` triangles
- **Textures**:
  - Prefer Basis Universal **KTX2** (ETC1S for color maps, UASTC for normal/ORM maps) so textures remain GPU-compressed in VRAM.
  - Cap individual maps at `1024×1024` (or `2048×2048` max for hero planets/spacecraft).
  - Always mark albedo/emissive maps as `THREE.SRGBColorSpace`; keep normal/roughness/metalness/AO maps linear (`NoColorSpace`).

---

## Asset Licensing Policy

- Only original, procedurally generated, or explicitly licensed assets (CC0, CC-BY with attribution, MIT, or purchased commercial licenses) may be committed to `public/assets/`.
- Every external asset added must be documented in a `public/assets/LICENSES.md` manifest recording author, source URL, and license terms.
- Currently, **100% of shaders, 3D geometries, textures, and synthesized audio in v0.1 are original procedural code** authored specifically for ASTRA: Beyond the Void.
