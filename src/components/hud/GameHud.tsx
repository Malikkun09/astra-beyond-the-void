import { useEffect, useState } from 'react';
import {
  BookOpen,
  Camera,
  Compass,
  Crosshair,
  HelpCircle,
  Pause,
  Radar,
  Shield,
  Target,
  Zap,
} from 'lucide-react';
import { POINTS_OF_INTEREST } from '../../data/discoveries';
import { INITIAL_MISSIONS } from '../../data/missions';
import { EXPLORATION_CONFIG } from '../../game/core/GameConfig';
import { shipRuntime } from '../../game/core/ShipTelemetry';
import type { ProjectedMarker } from '../../game/core/ShipTelemetry';
import { navigationSystem } from '../../game/navigation/NavigationSystem';
import { planetRegistry } from '../../game/planets/PlanetRegistry';
import { inputSystem } from '../../game/systems/InputSystem';
import { useGameStore } from '../../store/gameStore';
import { useMissionStore } from '../../store/missionStore';
import { CockpitOverlay } from './CockpitOverlay';

interface HudSnapshot {
  speed: number;
  throttle: number;
  boostEnergy: number;
  shipEnergy: number;
  hullIntegrity: number;
  isBoosting: boolean;
  isBraking: boolean;
  scannerPulseActive: boolean;
  scannerCooldown: number;
  nearestPoiId: string | null;
  nearestPoiDistance: number;
  canDock: boolean;
  scanProgress: number;
  headingDeg: number;
  pitchDeg: number;
  rollDeg: number;
  collisionFlash: number;
  waypointMarker: ProjectedMarker | null;
  highlightedPois: ProjectedMarker[];
  fps: number;
}

function readSnapshot(): HudSnapshot {
  return {
    speed: shipRuntime.speed,
    throttle: shipRuntime.throttle,
    boostEnergy: shipRuntime.boostEnergy,
    shipEnergy: shipRuntime.shipEnergy,
    hullIntegrity: shipRuntime.hullIntegrity,
    isBoosting: shipRuntime.isBoosting,
    isBraking: shipRuntime.isBraking,
    scannerPulseActive: shipRuntime.scannerPulseActive,
    scannerCooldown: shipRuntime.scannerCooldownRemaining,
    nearestPoiId: shipRuntime.nearestPoiId,
    nearestPoiDistance: shipRuntime.nearestPoiDistance,
    canDock: shipRuntime.canDock,
    scanProgress: shipRuntime.scanProgress,
    headingDeg: shipRuntime.headingDeg,
    pitchDeg: shipRuntime.pitchDeg,
    rollDeg: shipRuntime.rollDeg,
    collisionFlash: shipRuntime.collisionFlash,
    waypointMarker: shipRuntime.waypointMarker,
    highlightedPois: shipRuntime.highlightedPois,
    fps: shipRuntime.fps,
  };
}

interface GameHudProps {
  onTriggerScanner: () => void;
  onTriggerDock: () => void;
  onRequestFlightLock: () => void;
}

export function GameHud({
  onTriggerScanner,
  onTriggerDock,
  onRequestFlightLock,
}: GameHudProps) {
  const [telemetry, setTelemetry] = useState<HudSnapshot>(() => readSnapshot());
  const [isTouchDevice] = useState(
    () =>
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(pointer: coarse)').matches),
  );

  const currentSectorId = useGameStore((s) => s.currentSectorId);
  const discoveries = useGameStore((s) => s.discoveries);
  const selectedWaypointId = useGameStore((s) => s.selectedWaypointId);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const pointerLocked = useGameStore((s) => s.pointerLocked);
  const notifications = useGameStore((s) => s.notifications);
  const credits = useGameStore((s) => s.credits);
  const toggleCameraMode = useGameStore((s) => s.toggleCameraMode);
  const toggleOverlay = useGameStore((s) => s.toggleOverlay);
  const pauseGame = useGameStore((s) => s.pauseGame);

  const activeMissionId = useMissionStore((s) => s.activeMissionId);
  const getMissionProgress = useMissionStore((s) => s.getMissionProgress);

  // Throttled 16 Hz HUD sampler so React never re-renders on every animation frame
  useEffect(() => {
    const interval = window.setInterval(() => {
      setTelemetry(readSnapshot());
    }, 62);
    return () => window.clearInterval(interval);
  }, []);

  const sector = planetRegistry.getSector(currentSectorId);
  const discoveredCount = Object.keys(discoveries).length;
  const totalPois = POINTS_OF_INTEREST.length;

  const activeMission = INITIAL_MISSIONS.find((m) => m.id === activeMissionId) ?? null;
  const missionProg = activeMission
    ? getMissionProgress(activeMission.id, {
        discoveredIds: Object.keys(discoveries),
        currentSectorId,
      })
    : null;

  const nearestPoi = telemetry.nearestPoiId
    ? POINTS_OF_INTEREST.find((p) => p.id === telemetry.nearestPoiId) ?? null
    : null;
  const canScanPoi = Boolean(
    nearestPoi &&
      telemetry.nearestPoiDistance <= EXPLORATION_CONFIG.interactRange &&
      !discoveries[nearestPoi.id],
  );

  const waypointTarget = navigationSystem.getTargetById(selectedWaypointId);
  const scannerReady = telemetry.scannerCooldown <= 0.05;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none overflow-hidden">
      {/* Subtle collision shield vignette */}
      {telemetry.collisionFlash > 0.02 && (
        <div
          className="pointer-events-none fixed inset-0 z-30"
          style={{
            boxShadow: `inset 0 0 90px rgba(255, 190, 105, ${telemetry.collisionFlash * 0.55})`,
          }}
        />
      )}

      {/* Cockpit optical canopy framing when in cockpit mode */}
      {cameraMode === 'cockpit' && (
        <CockpitOverlay
          headingDeg={telemetry.headingDeg}
          pitchDeg={telemetry.pitchDeg}
          rollDeg={telemetry.rollDeg}
          speed={telemetry.speed}
          boostEnergy={telemetry.boostEnergy}
          isBoosting={telemetry.isBoosting}
        />
      )}

      {/* Projected 3D Waypoint Marker (On-screen diamond OR perimeter chevron) */}
      {telemetry.waypointMarker && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 transition-opacity"
          style={{
            left: `${telemetry.waypointMarker.x * 100}%`,
            top: `${telemetry.waypointMarker.y * 100}%`,
          }}
        >
          {telemetry.waypointMarker.onScreen ? (
            <div className="flex flex-col items-center">
              <div className="h-5 w-5 rotate-45 border border-[#67DDF5] bg-[#67DDF5]/15 shadow-[0_0_12px_rgba(103,221,245,0.45)]" />
              <div className="mt-1.5 whitespace-nowrap rounded bg-[#091525]/80 px-2 py-0.5 text-[11px] text-[#EAF3FA] border border-[#67DDF5]/25">
                {telemetry.waypointMarker.label}{' '}
                <span className="font-mono text-[#67DDF5]">
                  {Math.round(telemetry.waypointMarker.distance)} u
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#67DDF5]/70 bg-[#091525]/80"
                style={{
                  transform: `rotate(${telemetry.waypointMarker.edgeAngle + Math.PI / 2}rad)`,
                }}
              >
                <div className="h-0 w-0 border-x-[5px] border-b-[8px] border-x-transparent border-b-[#67DDF5]" />
              </div>
              <span className="mt-1 whitespace-nowrap font-mono text-[10px] text-[#67DDF5] drop-shadow">
                {Math.round(telemetry.waypointMarker.distance)} u
              </span>
            </div>
          )}
        </div>
      )}

      {/* Projected nearby detected POI markers */}
      {telemetry.highlightedPois.map((poi) => (
        <div
          key={poi.id}
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${poi.x * 100}%`, top: `${poi.y * 100}%` }}
        >
          <div className="flex flex-col items-center opacity-85">
            <div
              className={`h-2.5 w-2.5 rotate-45 border ${
                poi.discovered
                  ? 'border-[#7AF5D8] bg-[#7AF5D8]/30'
                  : 'border-[#FFBE69] bg-[#FFBE69]/25'
              }`}
            />
            <span className="mt-1 whitespace-nowrap rounded bg-[#05070C]/75 px-1.5 py-0.5 text-[10px] text-[#EAF3FA]/80">
              {poi.label} · {Math.round(poi.distance)} u
            </span>
          </div>
        </div>
      ))}

      {/* CENTER: Minimal Precision Reticle */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="hud-reticle flex items-center justify-center">
          <div className="h-1 w-1 rounded-full bg-[#67DDF5]" />
          {telemetry.scannerPulseActive && (
            <div className="hud-scan-pulse-ring absolute inset-0 rounded-full border border-[#67DDF5]" />
          )}
        </div>
      </div>

      {/* TOP-LEFT: Game Logo, Current Sector, Exploration Progress */}
      <div className="pointer-events-auto absolute left-4 top-4 flex flex-col gap-2">
        <div className="astra-hud-card px-3.5 py-2.5">
          <div className="flex items-center gap-3">
            <span className="font-display text-sm font-semibold tracking-[0.22em] text-[#EAF3FA]">
              ASTRA
            </span>
            <span className="h-3 w-px bg-[#67DDF5]/25" />
            <span className="font-mono text-xs text-[#67DDF5]">
              {sector?.code ?? 'SEC-01'}
            </span>
            <span className="text-xs text-[#EAF3FA]/85">{sector?.name ?? 'Inner Cradle'}</span>
          </div>
          <div className="mt-1.5 flex items-center gap-4 text-[11px] text-[#EAF3FA]/65">
            <span>
              Discoveries{' '}
              <strong className="font-mono text-[#EAF3FA]">
                {discoveredCount}/{totalPois}
              </strong>
            </span>
            <span>
              Credits <strong className="font-mono text-[#FFBE69]">{credits}</strong>
            </span>
            <span className="hidden sm:inline font-mono text-[#EAF3FA]/45">
              {telemetry.fps} FPS
            </span>
          </div>
        </div>

        {/* Quick Navigation Bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleOverlay('map')}
            className="astra-btn-ghost flex items-center gap-1.5 px-2.5 py-1.5 text-xs"
            title="Open Galactic Map (M)"
          >
            <Compass className="h-3.5 w-3.5 text-[#67DDF5]" />
            <span>Map</span>
            <kbd className="font-mono text-[10px] text-[#EAF3FA]/50">M</kbd>
          </button>
          <button
            type="button"
            onClick={() => toggleOverlay('database')}
            className="astra-btn-ghost flex items-center gap-1.5 px-2.5 py-1.5 text-xs"
            title="Open Exploration Database (B)"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#67DDF5]" />
            <span>Archive</span>
            <kbd className="font-mono text-[10px] text-[#EAF3FA]/50">B</kbd>
          </button>
          <button
            type="button"
            onClick={() => toggleOverlay('controls')}
            className="astra-btn-ghost flex items-center gap-1.5 px-2.5 py-1.5 text-xs"
            title="View Flight Controls"
          >
            <HelpCircle className="h-3.5 w-3.5 text-[#67DDF5]" />
            <span className="hidden sm:inline">Controls</span>
          </button>
          <button
            type="button"
            onClick={pauseGame}
            className="astra-btn-ghost flex items-center gap-1.5 px-2.5 py-1.5 text-xs"
            title="Pause Menu (ESC)"
          >
            <Pause className="h-3.5 w-3.5 text-[#67DDF5]" />
            <span className="hidden sm:inline">Pause</span>
          </button>
        </div>
      </div>

      {/* TOP-RIGHT: Active Mission, Scanner Status, Notifications */}
      <div className="pointer-events-auto absolute right-4 top-4 flex w-[min(320px,calc(100vw-2rem))] flex-col items-end gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTriggerScanner}
            disabled={!scannerReady}
            className={`astra-hud-card flex items-center gap-2 px-3 py-1.5 text-xs transition ${
              scannerReady
                ? 'cursor-pointer hover:border-[#67DDF5]/60 text-[#EAF3FA]'
                : 'opacity-75 text-[#67DDF5]'
            }`}
          >
            <Radar className={`h-3.5 w-3.5 text-[#67DDF5] ${telemetry.scannerPulseActive ? 'animate-spin' : ''}`} />
            <span>
              {telemetry.scannerPulseActive
                ? 'Scanning...'
                : scannerReady
                  ? 'Scanner Ready'
                  : `Recharging ${telemetry.scannerCooldown.toFixed(1)}s`}
            </span>
            <kbd className="font-mono text-[10px] text-[#EAF3FA]/50">C</kbd>
          </button>

          <button
            type="button"
            onClick={toggleCameraMode}
            className="astra-hud-card flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#EAF3FA]/85 hover:border-[#67DDF5]/60 cursor-pointer"
            title="Switch Camera Perspective (F)"
          >
            <Camera className="h-3.5 w-3.5 text-[#67DDF5]" />
            <span className="hidden sm:inline">{cameraMode === 'cockpit' ? 'Cockpit' : 'Chase'}</span>
            <kbd className="font-mono text-[10px] text-[#EAF3FA]/50">F</kbd>
          </button>
        </div>

        {/* Active Mission Summary */}
        {activeMission && (
          <button
            type="button"
            onClick={() => toggleOverlay('missions')}
            className="astra-hud-card w-full px-3.5 py-2.5 text-left transition hover:border-[#67DDF5]/50 cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-mono text-[#67DDF5]">{activeMission.code}</span>
              {missionProg && (
                <span className="font-mono text-[#FFBE69]">
                  {missionProg.current}/{missionProg.target}
                </span>
              )}
            </div>
            <div className="mt-0.5 text-sm font-medium text-[#EAF3FA]">{activeMission.title}</div>
            <p className="mt-0.5 text-xs leading-snug text-[#EAF3FA]/70">
              {activeMission.objective}
            </p>
          </button>
        )}

        {/* Notification Stack */}
        <div className="pointer-events-none flex w-full flex-col gap-1.5">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`astra-hud-card border-l-2 px-3 py-2 text-left ${
                n.tone === 'amber'
                  ? 'border-l-[#FFBE69]'
                  : n.tone === 'violet'
                    ? 'border-l-[#A69BFF]'
                    : 'border-l-[#67DDF5]'
              }`}
            >
              <div className="text-xs font-medium text-[#EAF3FA]">{n.title}</div>
              {n.detail && <div className="mt-0.5 text-[11px] text-[#EAF3FA]/70">{n.detail}</div>}
            </div>
          ))}
        </div>
      </div>

      {/* BOTTOM-LEFT: Ship Condition, Energy, Boost, Speed */}
      <div className="pointer-events-auto absolute bottom-4 left-4 w-[240px] sm:w-[272px]">
        <div className="astra-hud-card px-3.5 py-3">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="font-mono text-2xl font-medium text-[#EAF3FA]">
                {Math.round(telemetry.speed)}
              </span>
              <span className="ml-1 font-mono text-xs text-[#67DDF5]">m/s</span>
            </div>
            <div className="text-right font-mono text-[11px]">
              {telemetry.isBraking ? (
                <span className="text-[#FFBE69]">BRAKING</span>
              ) : telemetry.isBoosting ? (
                <span className="text-[#FFBE69]">BOOST ENGAGED</span>
              ) : (
                <span className="text-[#EAF3FA]/55">
                  THRUST {Math.round(telemetry.throttle * 100)}%
                </span>
              )}
            </div>
          </div>

          <div className="mt-2.5 space-y-2 text-[11px]">
            {/* Boost Energy */}
            <div>
              <div className="flex items-center justify-between text-[#EAF3FA]/70">
                <span className="flex items-center gap-1">
                  <Zap className="h-3 w-3 text-[#FFBE69]" /> Boost
                </span>
                <span className="font-mono">{Math.round(telemetry.boostEnergy)}%</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#10243B]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#4B8CFF] to-[#67DDF5] transition-[width] duration-75"
                  style={{ width: `${telemetry.boostEnergy}%` }}
                />
              </div>
            </div>

            {/* Hull & Reactor compact bars */}
            <div className="grid grid-cols-2 gap-3 pt-0.5">
              <div>
                <div className="flex items-center justify-between text-[#EAF3FA]/65">
                  <span className="flex items-center gap-1">
                    <Shield className="h-3 w-3 text-[#67DDF5]" /> Hull
                  </span>
                  <span className="font-mono">{Math.round(telemetry.hullIntegrity)}%</span>
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-[#10243B]">
                  <div
                    className="h-full rounded-full bg-[#67DDF5]"
                    style={{ width: `${telemetry.hullIntegrity}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[#EAF3FA]/65">
                  <span>Energy</span>
                  <span className="font-mono">{Math.round(telemetry.shipEnergy)}%</span>
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-[#10243B]">
                  <div
                    className="h-full rounded-full bg-[#A69BFF]"
                    style={{ width: `${telemetry.shipEnergy}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM-CENTER: Contextual Interaction & Scan Prompts */}
      <div className="pointer-events-auto absolute bottom-5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        {canScanPoi && nearestPoi && (
          <div className="astra-hud-card flex flex-col items-center gap-2 border-[#FFBE69]/50 px-5 py-3 text-center">
            <div className="flex items-center gap-2 text-xs text-[#EAF3FA]">
              <Crosshair className="h-4 w-4 text-[#FFBE69]" />
              <span>
                Hold <kbd className="rounded bg-[#10243B] px-1.5 py-0.5 font-mono text-[#67DDF5]">E</kbd> to scan{' '}
                <strong>{nearestPoi.name}</strong>
              </span>
              <span className="font-mono text-[#EAF3FA]/60">
                {Math.round(telemetry.nearestPoiDistance)} u
              </span>
            </div>
            <div className="h-1.5 w-56 overflow-hidden rounded-full bg-[#10243B]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#67DDF5] to-[#FFBE69]"
                style={{ width: `${Math.round(telemetry.scanProgress * 100)}%` }}
              />
            </div>
            <button
              type="button"
              onPointerDown={() => {
                inputSystem.touchState.interactHeld = true;
              }}
              onPointerUp={() => {
                inputSystem.touchState.interactHeld = false;
              }}
              onPointerLeave={() => {
                inputSystem.touchState.interactHeld = false;
              }}
              className="astra-btn-primary px-3 py-1 text-xs"
            >
              Hold to Scan ({Math.round(telemetry.scanProgress * 100)}%)
            </button>
          </div>
        )}

        {!canScanPoi && telemetry.canDock && (
          <button
            type="button"
            onClick={onTriggerDock}
            className="astra-hud-card flex items-center gap-2.5 border-[#67DDF5]/60 px-4 py-2.5 text-xs text-[#EAF3FA] hover:bg-[#10243B]/80 cursor-pointer"
          >
            <Target className="h-4 w-4 text-[#67DDF5]" />
            <span>
              Press <kbd className="rounded bg-[#10243B] px-1.5 py-0.5 font-mono text-[#67DDF5]">E</kbd> to dock at{' '}
              <strong>Helios Orbital Station</strong>
            </span>
          </button>
        )}

        {!pointerLocked && !isTouchDevice && (
          <button
            type="button"
            onClick={onRequestFlightLock}
            className="rounded-full border border-[#67DDF5]/20 bg-[#05070C]/65 px-3.5 py-1 text-[11px] text-[#EAF3FA]/70 backdrop-blur-sm hover:border-[#67DDF5]/50 hover:text-[#EAF3FA] cursor-pointer"
          >
            Click for mouse steering · W/S Thrust · A/D Roll · Shift Boost · Space Brake
          </button>
        )}
      </div>

      {/* BOTTOM-RIGHT: Navigation Waypoint Readout */}
      <div className="pointer-events-auto absolute bottom-4 right-4 hidden sm:block w-[256px]">
        <button
          type="button"
          onClick={() => toggleOverlay('map')}
          className="astra-hud-card w-full px-3.5 py-3 text-left transition hover:border-[#67DDF5]/55 cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] text-[#EAF3FA]/55">
            <span className="flex items-center gap-1.5 text-[#67DDF5]">
              <Compass className="h-3.5 w-3.5" /> Navigation Target
            </span>
            <kbd className="font-mono text-[10px]">M</kbd>
          </div>
          {waypointTarget ? (
            <>
              <div className="mt-1 truncate text-sm font-medium text-[#EAF3FA]">
                {waypointTarget.name}
              </div>
              <div className="mt-0.5 flex items-center justify-between text-xs text-[#EAF3FA]/65">
                <span className="truncate pr-2">{waypointTarget.subtitle}</span>
                <span className="shrink-0 font-mono text-[#67DDF5]">
                  {telemetry.waypointMarker ? Math.round(telemetry.waypointMarker.distance) : '—'} u
                </span>
              </div>
            </>
          ) : (
            <div className="mt-1 text-xs text-[#EAF3FA]/60">
              No destination locked. Open Galactic Map to select a waypoint.
            </div>
          )}
        </button>
      </div>

      {/* Responsive Touch Controls (mobile/tablet devices only) */}
      {isTouchDevice && (
        <div className="pointer-events-auto fixed bottom-28 inset-x-4 flex items-end justify-between sm:hidden">
          <div className="grid grid-cols-3 gap-1.5">
            <div />
            <button
              type="button"
              onTouchStart={() => (inputSystem.touchState.pitch = 0.85)}
              onTouchEnd={() => (inputSystem.touchState.pitch = 0)}
              className="astra-hud-card h-11 w-11 text-xs text-[#67DDF5]"
            >
              Up
            </button>
            <div />
            <button
              type="button"
              onTouchStart={() => (inputSystem.touchState.yaw = 0.85)}
              onTouchEnd={() => (inputSystem.touchState.yaw = 0)}
              className="astra-hud-card h-11 w-11 text-xs text-[#67DDF5]"
            >
              L
            </button>
            <button
              type="button"
              onTouchStart={() => (inputSystem.touchState.pitch = -0.85)}
              onTouchEnd={() => (inputSystem.touchState.pitch = 0)}
              className="astra-hud-card h-11 w-11 text-xs text-[#67DDF5]"
            >
              Dn
            </button>
            <button
              type="button"
              onTouchStart={() => (inputSystem.touchState.yaw = -0.85)}
              onTouchEnd={() => (inputSystem.touchState.yaw = 0)}
              className="astra-hud-card h-11 w-11 text-xs text-[#67DDF5]"
            >
              R
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onTouchStart={() => {
                inputSystem.touchState.thrustForward = 1;
                inputSystem.touchState.boost = true;
              }}
              onTouchEnd={() => {
                inputSystem.touchState.thrustForward = 0;
                inputSystem.touchState.boost = false;
              }}
              className="astra-btn-primary px-3.5 py-2 text-xs"
            >
              Boost
            </button>
            <button
              type="button"
              onTouchStart={() => (inputSystem.touchState.thrustForward = 1)}
              onTouchEnd={() => (inputSystem.touchState.thrustForward = 0)}
              className="astra-hud-card px-3.5 py-2 text-xs text-[#EAF3FA]"
            >
              Thrust
            </button>
            <button
              type="button"
              onTouchStart={() => (inputSystem.touchState.brake = true)}
              onTouchEnd={() => (inputSystem.touchState.brake = false)}
              className="astra-hud-card px-3.5 py-2 text-xs text-[#FFBE69]"
            >
              Brake
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
