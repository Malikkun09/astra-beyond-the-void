import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Crosshair, MapPin, Navigation, Sparkles, X } from 'lucide-react';
import { ASTEROID_BELTS, INITIAL_PLANETS, SPACE_STATIONS } from '../../data/planets';
import { POINTS_OF_INTEREST } from '../../data/discoveries';
import { useGameStore } from '../../store/gameStore';
import { audioManager } from '../audio/AudioManager';
import { shipRuntime } from '../core/ShipTelemetry';
import { navigationSystem } from './NavigationSystem';
import type { NavTargetKind, NavigationTarget } from './NavigationSystem';

interface ProjectedPoint {
  x: number;
  y: number;
  depth: number;
  scale: number;
}

interface HitNode {
  id: string;
  x: number;
  y: number;
  radius: number;
  depth: number;
}

function project3D(
  wx: number,
  wy: number,
  wz: number,
  yaw: number,
  pitch: number,
  zoom: number,
  cx: number,
  cy: number,
): ProjectedPoint {
  // Center star map around midpoint of charted system (z = -440)
  const x0 = wx * 0.032;
  const y0 = wy * 0.032;
  const z0 = (wz + 440) * 0.032;

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x1 = x0 * cosY - z0 * sinY;
  const z1 = x0 * sinY + z0 * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const y2 = y0 * cosP - z1 * sinP;
  const z2 = y0 * sinP + z1 * cosP;

  const camDist = 42 / zoom;
  const denom = Math.max(4, camDist + z2);
  const scale = (360 * zoom) / denom;

  return {
    x: cx + x1 * scale,
    y: cy - y2 * scale,
    depth: z2,
    scale,
  };
}

export function GalacticMap() {
  const selectedWaypointId = useGameStore((s) => s.selectedWaypointId);
  const setSelectedWaypoint = useGameStore((s) => s.setSelectedWaypoint);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const discoveries = useGameStore((s) => s.discoveries);
  const detectedPoiIds = useGameStore((s) => s.detectedPoiIds);
  const pushNotification = useGameStore((s) => s.pushNotification);

  const allTargets = useMemo(() => navigationSystem.getAllTargets(), []);
  const detectedSet = useMemo(() => new Set(detectedPoiIds), [detectedPoiIds]);
  const [filter, setFilter] = useState<'all' | NavTargetKind>('all');
  const [inspectId, setInspectId] = useState<string>(selectedWaypointId ?? 'terranova');

  // Interactive 3D orbital camera state
  const [orbit, setOrbit] = useState({ yaw: 0.42, pitch: 0.62, zoom: 1.0 });
  const dragRef = useRef<{ active: boolean; moved: boolean; lastX: number; lastY: number }>({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
  });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitNodesRef = useRef<HitNode[]>([]);

  const filteredTargets = useMemo(
    () => (filter === 'all' ? allTargets : allTargets.filter((t) => t.kind === filter)),
    [allTargets, filter],
  );

  const inspectedTarget: NavigationTarget | null =
    allTargets.find((t) => t.id === inspectId) ?? allTargets[0] ?? null;

  const distance = inspectedTarget
    ? navigationSystem.computeDistance(shipRuntime.position, inspectedTarget.position)
    : 0;

  const handleSelectTarget = useCallback((id: string) => {
    audioManager.playCue('ui-click');
    setInspectId(id);
  }, []);

  const handleLockWaypoint = () => {
    if (!inspectedTarget) return;
    audioManager.playCue('ui-open');
    setSelectedWaypoint(inspectedTarget.id);
    pushNotification(
      `Waypoint Locked: ${inspectedTarget.name}`,
      `Distance ${Math.round(distance)} u · Follow HUD guidance chevron.`,
      'cyan',
    );
  };

  const handleClearWaypoint = () => {
    audioManager.playCue('ui-click');
    setSelectedWaypoint(null);
  };

  // Render crisp interactive 3D holographic star chart on Canvas 2D (zero extra WebGL context!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || 540;
    const height = canvas.clientHeight || 360;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = width * 0.5;
    const cy = height * 0.52;
    const { yaw, pitch, zoom } = orbit;

    // Deep holographic background
    const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(width, height) * 0.65);
    bg.addColorStop(0, '#0B1A2E');
    bg.addColorStop(1, '#05080F');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const proj = (x: number, y: number, z: number) =>
      project3D(x, y, z, yaw, pitch, zoom, cx, cy);

    // 1. Orbital coordinate grid rings & cross-axes
    ctx.strokeStyle = 'rgba(103, 221, 245, 0.14)';
    ctx.lineWidth = 1;
    for (const rWorld of [180, 360, 540, 720]) {
      ctx.beginPath();
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const p = proj(Math.cos(a) * rWorld, -10, Math.sin(a) * rWorld - 440);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }

    // Radial sector lines
    ctx.strokeStyle = 'rgba(75, 140, 255, 0.1)';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI;
      const pA = proj(Math.cos(a) * 720, -10, Math.sin(a) * 720 - 440);
      const pB = proj(-Math.cos(a) * 720, -10, -Math.sin(a) * 720 - 440);
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();
    }

    // 2. Aegis Asteroid Belt arc
    const belt = ASTEROID_BELTS[0];
    ctx.strokeStyle = 'rgba(255, 190, 105, 0.25)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    const beltRadius = (belt.innerRadius + belt.outerRadius) * 0.5;
    for (let i = 0; i <= 28; i++) {
      const a = belt.arcStart + (belt.arcEnd - belt.arcStart) * (i / 28);
      const p = proj(
        belt.center[0] + Math.cos(a) * beltRadius,
        belt.center[1],
        belt.center[2] + Math.sin(a) * beltRadius,
      );
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    // 3. Dashed route vector from player ship to active waypoint (or inspected target)
    const shipP = proj(shipRuntime.position.x, shipRuntime.position.y, shipRuntime.position.z);
    const routeTarget =
      allTargets.find((t) => t.id === selectedWaypointId) ?? inspectedTarget;
    if (routeTarget) {
      const destP = proj(
        routeTarget.position[0],
        routeTarget.position[1],
        routeTarget.position[2],
      );
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle =
        routeTarget.id === selectedWaypointId
          ? 'rgba(103, 221, 245, 0.72)'
          : 'rgba(166, 155, 255, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(shipP.x, shipP.y);
      ctx.lineTo(destP.x, destP.y);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Collect all drawable 3D entities for back-to-front depth sorting
    type DrawItem = { depth: number; draw: () => void };
    const drawItems: DrawItem[] = [];
    const hits: HitNode[] = [];

    for (const planet of INITIAL_PLANETS) {
      const p = proj(planet.position[0], planet.position[1], planet.position[2]);
      const baseP = proj(planet.position[0], -10, planet.position[2]);
      const r = Math.max(7, Math.min(26, planet.radius * 0.025 * p.scale));
      const isSelected = inspectId === planet.id;
      const isWaypoint = selectedWaypointId === planet.id;

      hits.push({ id: planet.id, x: p.x, y: p.y, radius: r + 8, depth: p.depth });
      drawItems.push({
        depth: p.depth,
        draw: () => {
          // Vertical height stem to orbital plane
          ctx.strokeStyle = 'rgba(103, 221, 245, 0.2)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(baseP.x, baseP.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          if (planet.hasRings) {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(-0.24);
            ctx.strokeStyle = 'rgba(255, 190, 105, 0.6)';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.ellipse(0, 0, r * 2.05, r * 0.62, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Atmosphere glow halo
          const halo = ctx.createRadialGradient(p.x, p.y, r * 0.4, p.x, p.y, r * 1.9);
          halo.addColorStop(0, planet.atmosphereColor);
          halo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = halo;
          ctx.globalAlpha = 0.42;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 1.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;

          // Planet sphere fill
          const sphereGrad = ctx.createRadialGradient(
            p.x - r * 0.35,
            p.y - r * 0.35,
            r * 0.15,
            p.x,
            p.y,
            r,
          );
          sphereGrad.addColorStop(0, '#EAF3FA');
          sphereGrad.addColorStop(0.35, planet.accentColor);
          sphereGrad.addColorStop(1, '#091525');
          ctx.fillStyle = sphereGrad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();

          if (isSelected || isWaypoint) {
            ctx.strokeStyle = isWaypoint ? '#67DDF5' : '#EAF3FA';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.fillStyle = isSelected ? '#EAF3FA' : 'rgba(234, 243, 250, 0.82)';
          ctx.font = '11px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(planet.name, p.x, p.y + r + 14);
        },
      });
    }

    for (const station of SPACE_STATIONS) {
      const p = proj(station.position[0], station.position[1], station.position[2]);
      const isSelected = inspectId === station.id;
      const isWaypoint = selectedWaypointId === station.id;
      hits.push({ id: station.id, x: p.x, y: p.y, radius: 12, depth: p.depth });
      drawItems.push({
        depth: p.depth,
        draw: () => {
          ctx.fillStyle = station.dockable ? '#67DDF5' : '#4B8CFF';
          ctx.fillRect(p.x - 4, p.y - 4, 8, 8);
          if (isSelected || isWaypoint) {
            ctx.strokeStyle = '#EAF3FA';
            ctx.lineWidth = 1.3;
            ctx.strokeRect(p.x - 7, p.y - 7, 14, 14);
          }
          ctx.fillStyle = '#67DDF5';
          ctx.font = '10px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(station.dockable ? 'Helios' : 'Relay-09', p.x, p.y - 10);
        },
      });
    }

    for (const poi of POINTS_OF_INTEREST) {
      const p = proj(poi.position[0], poi.position[1], poi.position[2]);
      const isDiscovered = Boolean(discoveries[poi.id]);
      const isDetected = detectedSet.has(poi.id) || selectedWaypointId === poi.id;
      const isSelected = inspectId === poi.id;
      hits.push({ id: poi.id, x: p.x, y: p.y, radius: 11, depth: p.depth });
      drawItems.push({
        depth: p.depth,
        draw: () => {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = isDiscovered ? '#7AF5D8' : isDetected ? poi.signalColor : '#677C96';
          const s = isSelected ? 5 : 3.6;
          ctx.fillRect(-s, -s, s * 2, s * 2);
          if (isSelected || selectedWaypointId === poi.id) {
            ctx.strokeStyle = '#FFBE69';
            ctx.lineWidth = 1.3;
            ctx.strokeRect(-s - 3, -s - 3, (s + 3) * 2, (s + 3) * 2);
          }
          ctx.restore();
        },
      });
    }

    // Player spacecraft chevron
    drawItems.push({
      depth: shipP.depth - 0.1,
      draw: () => {
        ctx.save();
        ctx.translate(shipP.x, shipP.y);
        ctx.fillStyle = '#EAF3FA';
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(5, 5);
        ctx.lineTo(0, 2);
        ctx.lineTo(-5, 5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#EAF3FA';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('ASTRA-IV', 0, 17);
        ctx.restore();
      },
    });

    // Sort far-to-near (largest depth first)
    drawItems.sort((a, b) => b.depth - a.depth);
    for (const item of drawItems) item.draw();

    hits.sort((a, b) => a.depth - b.depth);
    hitNodesRef.current = hits;
  }, [allTargets, detectedSet, discoveries, inspectId, inspectedTarget, orbit, selectedWaypointId]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, moved: false, lastX: e.clientX, lastY: e.clientY };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragRef.current.moved = true;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    setOrbit((prev) => ({
      ...prev,
      yaw: prev.yaw + dx * 0.008,
      pitch: Math.max(0.12, Math.min(1.38, prev.pitch + dy * 0.008)),
    }));
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasClick = dragRef.current.active && !dragRef.current.moved;
    dragRef.current.active = false;
    if (!wasClick || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    for (const hit of hitNodesRef.current) {
      const dx = x - hit.x;
      const dy = y - hit.y;
      if (dx * dx + dy * dy <= hit.radius * hit.radius) {
        handleSelectTarget(hit.id);
        return;
      }
    }
  };

  const handleCanvasWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    setOrbit((prev) => ({
      ...prev,
      zoom: Math.max(0.55, Math.min(2.1, prev.zoom - e.deltaY * 0.001)),
    }));
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#05070C]/80 backdrop-blur-md p-3 sm:p-6"
      role="dialog"
      aria-label="Galactic Navigation Map"
    >
      <div className="astra-panel relative flex h-[min(86vh,760px)] w-[min(95vw,1180px)] flex-col overflow-hidden border border-[#67DDF5]/25">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-[#67DDF5]/15 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <Compass className="h-5 w-5 text-[#67DDF5]" />
            <div>
              <h2 className="text-base font-medium tracking-wide text-[#EAF3FA]">
                Galactic Navigation Map
              </h2>
              <p className="text-xs text-[#EAF3FA]/60">
                Drag to orbit 3D chart · Scroll to zoom · Click any celestial object to plot a waypoint
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              audioManager.playCue('ui-click');
              setActiveOverlay(null);
            }}
            className="astra-btn-ghost flex items-center gap-1.5 px-3 py-1.5 text-xs"
            aria-label="Close Galactic Map"
          >
            <X className="h-4 w-4" />
            <span>Close</span>
          </button>
        </header>

        {/* Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[310px_1fr_300px]">
          {/* Left: Destination Directory */}
          <aside className="flex min-h-0 flex-col border-b border-[#67DDF5]/15 lg:border-r lg:border-b-0">
            <div className="flex flex-wrap gap-1.5 border-b border-[#67DDF5]/10 p-3">
              {(
                [
                  ['all', 'All'],
                  ['planet', 'Planets'],
                  ['station', 'Stations'],
                  ['poi', 'Signals'],
                  ['belt', 'Belts'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`rounded px-2.5 py-1 text-xs transition ${
                    filter === key
                      ? 'bg-[#67DDF5]/20 text-[#67DDF5] border border-[#67DDF5]/40'
                      : 'text-[#EAF3FA]/65 hover:text-[#EAF3FA] border border-transparent'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-2 space-y-1">
              {filteredTargets.map((target) => {
                const dist = Math.round(
                  navigationSystem.computeDistance(shipRuntime.position, target.position),
                );
                const isSelected = inspectId === target.id;
                const isLocked = selectedWaypointId === target.id;
                const isDiscovered = Boolean(discoveries[target.id]);

                return (
                  <button
                    key={target.id}
                    type="button"
                    onClick={() => handleSelectTarget(target.id)}
                    className={`flex w-full items-center justify-between rounded px-3 py-2 text-left transition ${
                      isSelected
                        ? 'bg-[#10243B] border border-[#67DDF5]/45 text-[#EAF3FA]'
                        : 'border border-transparent hover:bg-[#10243B]/50 text-[#EAF3FA]/80'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: target.accentColor }}
                        />
                        <span className="truncate text-sm font-medium">{target.name}</span>
                      </div>
                      <p className="truncate text-[11px] text-[#EAF3FA]/55">{target.subtitle}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-0.5">
                      <span className="font-mono text-xs text-[#67DDF5]">{dist} u</span>
                      {isLocked && (
                        <span className="text-[10px] font-medium text-[#FFBE69]">Waypoint</span>
                      )}
                      {!isLocked && isDiscovered && (
                        <span className="text-[10px] text-[#7AF5D8]">Scanned</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Center: Interactive 3D Holographic Chart */}
          <div className="relative min-h-[240px] bg-[#060B14]">
            <canvas
              ref={canvasRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerLeave={() => {
                dragRef.current.active = false;
              }}
              onWheel={handleCanvasWheel}
              className="h-full w-full cursor-grab active:cursor-grabbing"
              aria-label="Interactive 3D Holographic Star Map"
            />

            {/* Map Legend */}
            <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap gap-3 rounded bg-[#091525]/85 px-3 py-1.5 text-[11px] text-[#EAF3FA]/75 border border-[#67DDF5]/15">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#EAF3FA]" /> Your Ship
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#67DDF5]" /> Stations / Planets
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#FFBE69]" /> Signal / Belt
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#7AF5D8]" /> Scanned
              </span>
            </div>
          </div>

          {/* Right: Target Telemetry & Waypoint Controls */}
          <aside className="flex flex-col justify-between border-t border-[#67DDF5]/15 p-4 lg:border-t-0 lg:border-l">
            {inspectedTarget ? (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#67DDF5]">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{inspectedTarget.sectorId.toUpperCase()}</span>
                  </div>
                  <h3 className="mt-1 text-lg font-medium text-[#EAF3FA]">
                    {inspectedTarget.name}
                  </h3>
                  <p className="text-xs text-[#EAF3FA]/65">{inspectedTarget.subtitle}</p>
                </div>

                <p className="text-sm leading-relaxed text-[#EAF3FA]/80">
                  {inspectedTarget.summary}
                </p>

                <div className="grid grid-cols-2 gap-2 rounded border border-[#67DDF5]/15 bg-[#05070C]/60 p-3 text-xs">
                  <div>
                    <div className="text-[#EAF3FA]/50">Distance</div>
                    <div className="mt-0.5 font-mono text-sm text-[#EAF3FA]">
                      {Math.round(distance)} u
                    </div>
                  </div>
                  <div>
                    <div className="text-[#EAF3FA]/50">Coordinates</div>
                    <div className="mt-0.5 font-mono text-[11px] text-[#67DDF5]">
                      {inspectedTarget.position.map((v) => Math.round(v)).join(', ')}
                    </div>
                  </div>
                </div>

                {discoveries[inspectedTarget.id] && (
                  <div className="flex items-center gap-2 rounded border border-[#7AF5D8]/30 bg-[#7AF5D8]/10 px-3 py-2 text-xs text-[#7AF5D8]">
                    <Sparkles className="h-4 w-4 shrink-0" />
                    <span>Recorded in Exploration Database</span>
                  </div>
                )}
              </div>
            ) : null}

            <div className="mt-4 space-y-2 border-t border-[#67DDF5]/15 pt-4">
              <button
                type="button"
                onClick={handleLockWaypoint}
                className="astra-btn-primary flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium"
              >
                <Navigation className="h-4 w-4" />
                <span>
                  {selectedWaypointId === inspectedTarget?.id
                    ? 'Waypoint Active'
                    : 'Set Navigation Marker'}
                </span>
              </button>

              {selectedWaypointId && (
                <button
                  type="button"
                  onClick={handleClearWaypoint}
                  className="astra-btn-ghost flex w-full items-center justify-center gap-2 px-4 py-2 text-xs"
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  <span>Clear Waypoint</span>
                </button>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
