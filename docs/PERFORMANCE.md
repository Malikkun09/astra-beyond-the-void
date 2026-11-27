# Performance Engineering — ASTRA: Beyond the Void

ASTRA is engineered to remain playable and stable across modest laptops with integrated graphics (e.g., Intel UHD / Iris Xe, 8 GB RAM) while scaling gracefully on dedicated GPUs.

---

## Graphics Presets

Configured in `src/game/core/GameConfig.ts` and persisted via `settingsStore.ts`:

| Setting | LOW (Integrated GPU) | MEDIUM (Default) | HIGH (Dedicated GPU) |
| --- | --- | --- | --- |
| Device Pixel Ratio (`dpr`) | `0.8 – 1.0` | `1.0 – 1.5` | `1.0 – 2.0` |
| WebGL Antialias | Off | On | On |
| Starfield Particles | `2,200` | `4,800` | `8,500` |
| Asteroid Instances | `160` | `340` | `540` |
| Planet Sphere Segments | `32` | `48` | `64` |
| Nebula Cloud Layers | `2` | `3` | `4` |
| Engine Exhaust Particles | `40` | `85` | `140` |
| Selective Bloom & Vignette | Disabled (zero extra passes) | Enabled (`multisampling: 0`) | Enabled (`multisampling: 4`) |

---

## Implemented Optimization Techniques

1. **Instanced Rendering (`AsteroidField.tsx`)**: Up to 540 rotating asteroids are rendered using only **3 `InstancedMesh` draw calls** (one per sculpted rock variant), reusing a single hoisted `THREE.Object3D` scratch matrix in `useFrame`.
2. **Single-Draw Particle Buffers (`Starfield.tsx`, `EngineEffects.tsx`)**: Thousands of stars, wrapping cosmic dust motes, and pooled spacecraft thruster exhaust particles each render via one `BufferGeometry` + custom `ShaderMaterial` `Points` draw call.
3. **Zero Per-Frame React Re-renders**: Flight physics, camera tracking, collision detection, and 3D-to-2D waypoint projection run inside R3F `useFrame` against mutable `shipRuntime` (`ShipTelemetry.ts`). The DOM HUD samples `shipRuntime` at a fixed ~16 Hz interval instead of 60 Hz.
4. **Zero Per-Frame Garbage Collection**: Scratch `Vector3`, `Quaternion`, `Euler`, and `Matrix4` objects are hoisted outside `useFrame` across `FlightController`, `ShipCamera`, `CollisionSystem`, `NavigationSystem`, and `AsteroidField`.
5. **Baked Equirectangular Procedural Planet Textures (`PlanetTextures.ts`)**: All 5 planetary surfaces (plus Terranova clouds and Vesper/Nyx emissive lava/vein maps) bake seamless 3D fBM noise once at startup into cached `CanvasTexture` maps (`256×128` on Low, `512×256` on Medium/High), cutting per-frame planetary fragment shader cost by over 90%.
6. **Automatic Software-GPU Fallback & Compositor Optimization**: On first launch, `PerformanceManager.isSoftwareRenderer()` detects CPU rasterizers (SwiftShader/llvmpipe) and favors the `LOW` preset automatically; `LOW` also omits CSS `backdrop-filter` blur readbacks over the WebGL canvas.
7. **Quality-Gated Post-Processing**: `EffectComposer` unmounts completely on the `LOW` preset and whenever full-screen modals (such as the 3D Galactic Map) are open, eliminating redundant render targets.
8. **Deterministic GPU Resource Disposal**: Custom `BufferGeometry`, `ShaderMaterial`, and procedural meshes explicitly call `.dispose()` in `useEffect` cleanup hooks (`Starfield`, `Nebula`, `Planet`, `Atmosphere`, `AsteroidField`, `Spaceship`, `EngineEffects`, `PointsOfInterest`, `Lighting`).
9. **Code-Split Production Bundles**: Vite splits `three`, `@react-three/*`, and `postprocessing` into cached vendor chunks.

---

## Known Performance Notes & Future Opportunities

- **Software WebGL (Headless / Virtualized)**: Software rasterizers (SwiftShader) run at reduced frame rates compared to hardware GPUs; automatic software-GPU detection drops first-run defaults to the **Low** preset immediately.
- **Future Optimizations**:
  - Add distance-based `LOD` (`Detailed`) for high-poly `.glb` stations and anomalies once detailed external models are introduced.
  - Add an optional automatic FPS scaler using `PerformanceManager.recordFrameDelta()` to suggest stepping down from `HIGH` to `MEDIUM`/`LOW` on sustained low frame rates.
