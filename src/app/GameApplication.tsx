import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { GameHud } from '../components/hud/GameHud';
import { AboutModal } from '../components/menus/AboutModal';
import { ControlsModal } from '../components/menus/ControlsModal';
import { DatabaseModal } from '../components/menus/DatabaseModal';
import { MainMenu } from '../components/menus/MainMenu';
import { PauseMenu } from '../components/menus/PauseMenu';
import { SettingsModal } from '../components/menus/SettingsModal';
import { StationTerminal } from '../components/menus/StationTerminal';
import { audioManager } from '../game/audio/AudioManager';
import { GRAPHICS_PRESETS } from '../game/core/GameConfig';
import { shipRuntime } from '../game/core/ShipTelemetry';
import { scanner } from '../game/exploration/Scanner';
import { GalacticMap } from '../game/navigation/GalacticMap';
import { SpaceScene } from '../game/scene/SpaceScene';
import { inputSystem } from '../game/systems/InputSystem';
import { useGameStore } from '../store/gameStore';
import { useSettingsStore } from '../store/settingsStore';

export function GameApplication() {
  const [canvasReady, setCanvasReady] = useState(false);
  const canvasDomRef = useRef<HTMLCanvasElement | null>(null);

  const screen = useGameStore((s) => s.screen);
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);

  const preset = GRAPHICS_PRESETS[graphicsQuality];

  const handleTriggerScanner = useCallback(() => {
    const game = useGameStore.getState();
    if (game.screen !== 'playing' || game.activeOverlay !== null) return;
    audioManager.unlockAndStart();
    const res = scanner.triggerPulse(shipRuntime);
    if (!res.triggered) return;

    audioManager.playCue('scanner-pulse');
    if (res.detectedIds.length > 0) {
      game.registerDetectedPois(res.detectedIds);
      const undiscoveredCount = res.detectedIds.filter((id) => !game.discoveries[id]).length;
      game.pushNotification(
        `Scanner Pulse Complete`,
        undiscoveredCount > 0
          ? `Detected ${undiscoveredCount} unscanned signal${undiscoveredCount > 1 ? 's' : ''} within range.`
          : `${res.detectedIds.length} catalogued object${res.detectedIds.length > 1 ? 's' : ''} confirmed.`,
        'cyan',
      );
    } else {
      game.pushNotification(
        'Scanner Pulse Complete',
        'No exploration anomalies within immediate 380 u sweep.',
        'cyan',
      );
    }
  }, []);

  const handleTriggerDock = useCallback(() => {
    const game = useGameStore.getState();
    if (game.screen !== 'playing' || game.activeOverlay !== null) return;
    if (shipRuntime.canDock && shipRuntime.nearestStationId) {
      audioManager.playCue('dock');
      inputSystem.exitPointerLock();
      game.dockAtStation(shipRuntime.nearestStationId);
    }
  }, []);

  const handleRequestFlightLock = useCallback(() => {
    audioManager.unlockAndStart();
    const game = useGameStore.getState();
    if (game.screen === 'playing' && game.activeOverlay === null) {
      inputSystem.requestPointerLock();
    }
  }, []);

  // Attach centralized InputSystem lifecycle
  useEffect(() => {
    inputSystem.setCallbacks({
      onFirstGesture: () => {
        audioManager.unlockAndStart();
      },
      onScanPulse: () => {
        handleTriggerScanner();
      },
      onToggleCamera: () => {
        const game = useGameStore.getState();
        if (game.screen === 'playing' && game.activeOverlay === null) {
          audioManager.playCue('ui-click');
          game.toggleCameraMode();
        }
      },
      onToggleMap: () => {
        const game = useGameStore.getState();
        if (game.screen === 'playing' || game.screen === 'docked') {
          audioManager.playCue('ui-open');
          inputSystem.exitPointerLock();
          game.toggleOverlay('map');
        }
      },
      onToggleDatabase: () => {
        const game = useGameStore.getState();
        if (game.screen === 'playing' || game.screen === 'docked') {
          audioManager.playCue('ui-open');
          inputSystem.exitPointerLock();
          game.toggleOverlay('database');
        }
      },
      onToggleMissions: () => {
        const game = useGameStore.getState();
        if (game.screen === 'playing' || game.screen === 'docked') {
          audioManager.playCue('ui-open');
          inputSystem.exitPointerLock();
          game.toggleOverlay('missions');
        }
      },
      onInteractPress: () => {
        const game = useGameStore.getState();
        if (game.screen === 'playing' && game.activeOverlay === null && shipRuntime.canDock) {
          handleTriggerDock();
        }
      },
      onEscape: () => {
        const game = useGameStore.getState();
        if (inputSystem.isPointerLocked()) {
          inputSystem.exitPointerLock();
        }
        if (game.activeOverlay !== null) {
          audioManager.playCue('ui-click');
          game.setActiveOverlay(null);
          return;
        }
        if (game.screen === 'playing') {
          audioManager.playCue('ui-click');
          game.pauseGame();
        } else if (game.screen === 'paused') {
          audioManager.playCue('ui-open');
          game.resumeGame();
        }
      },
      onPointerLockChange: (locked) => {
        useGameStore.getState().setPointerLocked(locked);
      },
    });

    inputSystem.attach();
    return () => {
      inputSystem.exitPointerLock();
      inputSystem.detach();
    };
  }, [handleTriggerScanner, handleTriggerDock]);

  // Sync graphics quality to DOM attribute so low preset skips expensive backdrop-filter blur readbacks
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.quality = graphicsQuality;
    }
  }, [graphicsQuality]);

  // Release pointer lock whenever menus or overlays open
  useEffect(() => {
    if (screen !== 'playing' || activeOverlay !== null) {
      inputSystem.exitPointerLock();
    }
  }, [screen, activeOverlay]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#05070C]">
      {/* Real-time WebGL 2 3D Space Canvas */}
      <div
        className="h-full w-full"
        onClick={(e) => {
          if (e.target === canvasDomRef.current && screen === 'playing' && activeOverlay === null) {
            handleRequestFlightLock();
          }
        }}
      >
        <Canvas
          frameloop={activeOverlay !== null ? 'demand' : 'always'}
          dpr={preset.dpr}
          camera={{ position: [18, 11, -7], fov: 50, near: 0.2, far: 4000 }}
          gl={{
            antialias: preset.antialias,
            powerPreference: 'high-performance',
            alpha: false,
          }}
          onCreated={(state) => {
            canvasDomRef.current = state.gl.domElement;
            inputSystem.setCanvasElement(state.gl.domElement);
            setCanvasReady(true);
          }}
        >
          <Suspense fallback={null}>
            <SpaceScene />
          </Suspense>
        </Canvas>
      </div>

      {/* Subtle initial boot veil while WebGL initializes */}
      {!canvasReady && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#05070C]">
          <div className="font-display text-2xl tracking-[0.28em] text-[#EAF3FA]">ASTRA</div>
          <div className="mt-2 font-mono text-xs text-[#67DDF5]">
            INITIALIZING STAR CHART TELEMETRY...
          </div>
        </div>
      )}

      {/* Active Gameplay HUD */}
      {screen === 'playing' && activeOverlay === null && (
        <GameHud
          onTriggerScanner={handleTriggerScanner}
          onTriggerDock={handleTriggerDock}
          onRequestFlightLock={handleRequestFlightLock}
        />
      )}

      {/* Main Menu over live 3D scene */}
      {screen === 'menu' && activeOverlay === null && <MainMenu />}

      {/* Pause Menu */}
      {screen === 'paused' && activeOverlay === null && <PauseMenu />}

      {/* Docked Helios Station Terminal */}
      {screen === 'docked' && activeOverlay === null && <StationTerminal />}

      {/* Interactive Modal Overlays */}
      {activeOverlay === 'map' && <GalacticMap />}
      {activeOverlay === 'database' && <DatabaseModal initialTab="discoveries" />}
      {activeOverlay === 'missions' && <DatabaseModal initialTab="missions" />}
      {activeOverlay === 'settings' && <SettingsModal />}
      {activeOverlay === 'controls' && <ControlsModal />}
      {activeOverlay === 'about' && <AboutModal />}
    </main>
  );
}
