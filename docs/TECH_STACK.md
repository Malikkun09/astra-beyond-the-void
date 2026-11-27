# Technology Stack & Compatibility — ASTRA: Beyond the Void

## Verified Dependency Set

All production and development packages were verified against the npm registry for clean peer-dependency compatibility with **React 19** and **Three.js r187**:

| Category | Package | Verified Version | Role |
| --- | --- | --- | --- |
| Core UI | `react`, `react-dom` | `^19.3.1` | Component UI, HUD overlays, menus |
| Language | `typescript` | `~7.0.2` | Strict static typing (`strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly`) |
| Build Tool | `vite`, `@vitejs/plugin-react` | `^8.4.0`, `^6.3.0` | Fast HMR dev server & code-split production bundles |
| 3D Engine | `three`, `@types/three` | `^0.187.0` | WebGL 2 scene graph, custom GLSL shaders, BufferGeometry, InstancedMesh |
| R3F Integration | `@react-three/fiber` | `^9.8.2` | Declarative React 19 renderer for Three.js (stable v9, peer `react >=19 <19.4`) |
| 3D Helpers | `@react-three/drei` | `^10.7.9` | Installed and ready for future `useGLTF`/`useTexture`/`Detailed` asset pipeline integration |
| Post-Processing | `@react-three/postprocessing`, `postprocessing` | `^3.2.2`, `^6.39.6` | Quality-gated selective mipmap `Bloom` and subtle `Vignette` |
| State Management | `zustand` | `^5.1.0` | Lightweight discrete gameplay, mission, and settings stores |
| Audio | `howler`, `@types/howler` | `^2.2.4`, `^2.2.13` | Cross-browser sound playback + procedural WAV cues paired with Web Audio thruster synth |
| Styling | `tailwindcss`, `@tailwindcss/vite` | `^4.3.5` | Tailwind CSS v4 utility layer + custom aerospace HUD stylesheets |
| Icons | `lucide-react` | `^1.81.0` | Crisp geometric iconography across HUD, Map, and Database |
| Unit / UI Tests | `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom` | `^5.1.2`, `^16.3.3` | Deterministic gameplay logic, save validation, and UI persistence tests |
| Browser E2E | `@playwright/test` | `^1.65.1` | Headless Chromium WebGL smoke, flight input, and UI interaction verification |
| Code Quality | `oxlint`, `eslint`, `prettier` | `^1.94.0`, `^10.15.0`, `^3.10.1` | Fast static checks and consistent formatting |

---

## Architectural Choices & Trade-offs

### Why React Three Fiber v9 (and not v10 alpha)?
R3F `9.8.2` is the current stable release supporting React 19 (`>=19 <19.4`) alongside `@react-three/drei@10.7.9` and `@react-three/postprocessing@3.2.2` with zero peer-dependency overrides.

### Why Pure TypeScript `CollisionSystem` Instead of `@react-three/rapier` in v0.1?
Arcade spaceflight prioritizes responsive momentum, smooth atmospheric grazing deflection, and deterministic unit testability. A zero-allocation sphere collision solver in `src/game/physics/CollisionSystem.ts` resolves planetary atmosphere shells, station hubs, and instanced asteroid clusters without shipping a multi-megabyte WASM binary on initial load.

**Future Rapier Integration Path**: When planetary surface landing pads, interior docking bays, or physical cargo tethering are introduced (v0.3+), `@react-three/rapier` can be mounted selectively inside localized station/surface zones while keeping deep-space flight handled by `FlightController`.

### Audio Strategy (`howler` + Web Audio)
To prevent broken external MP3/OGG links and keep the repository self-contained, `src/game/audio/AudioManager.ts` synthesizes clean PCM WAV buffers at initialization and loads them through `Howl` instances for music and discrete SFX cues, while driving continuous pitch-and-filter-modulated thruster harmonics via the Web Audio API. External studio `.ogg`/`.mp3` files can be dropped directly into `public/assets/audio/` and swapped into the `Howl` `src` arrays without touching any caller.

### Future WebGPU / TSL Path
All custom planetary, atmospheric, nebula, and particle shaders currently target Three.js WebGL 2 (`ShaderMaterial` with `#include <tonemapping_fragment>` and `#include <colorspace_fragment>`). When browser WebGPU coverage matures further, shaders can migrate cleanly to Three.js TSL node materials (`three/webgpu` + `three/tsl`).
