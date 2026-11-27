import { useState } from 'react';
import { BookOpen, CheckCircle2, Compass, Globe, Lock, Target, X } from 'lucide-react';
import { POINTS_OF_INTEREST } from '../../data/discoveries';
import { INITIAL_MISSIONS } from '../../data/missions';
import { INITIAL_PLANETS } from '../../data/planets';
import { audioManager } from '../../game/audio/AudioManager';
import { useGameStore } from '../../store/gameStore';
import { useMissionStore } from '../../store/missionStore';

type DatabaseTab = 'discoveries' | 'planets' | 'missions';

export function DatabaseModal({ initialTab = 'discoveries' }: { initialTab?: DatabaseTab }) {
  const [tab, setTab] = useState<DatabaseTab>(initialTab);
  const discoveries = useGameStore((s) => s.discoveries);
  const currentSectorId = useGameStore((s) => s.currentSectorId);
  const credits = useGameStore((s) => s.credits);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const setSelectedWaypoint = useGameStore((s) => s.setSelectedWaypoint);
  const pushNotification = useGameStore((s) => s.pushNotification);
  const screen = useGameStore((s) => s.screen);

  const completedMissionIds = useMissionStore((s) => s.completedMissionIds);
  const activeMissionId = useMissionStore((s) => s.activeMissionId);
  const setActiveMission = useMissionStore((s) => s.setActiveMission);
  const getMissionProgress = useMissionStore((s) => s.getMissionProgress);

  const discoveredIds = Object.keys(discoveries);

  const handleTrackTarget = (id: string, name: string) => {
    audioManager.playCue('ui-open');
    setSelectedWaypoint(id);
    pushNotification(`Waypoint Locked: ${name}`, 'Navigation chevron updated.', 'cyan');
    if (screen === 'playing') {
      setActiveOverlay(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#05070C]/80 backdrop-blur-md p-3 sm:p-6"
      role="dialog"
      aria-label="Exploration Database"
    >
      <div className="astra-panel flex h-[min(86vh,760px)] w-[min(95vw,1060px)] flex-col overflow-hidden border border-[#67DDF5]/25">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#67DDF5]/15 px-5 py-4">
          <div className="flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-[#67DDF5]" />
            <div>
              <h2 className="text-base font-medium text-[#EAF3FA]">Exploration Database</h2>
              <p className="text-xs text-[#EAF3FA]/60">
                {discoveredIds.length} of {POINTS_OF_INTEREST.length} anomalies catalogued ·{' '}
                <span className="font-mono text-[#FFBE69]">{credits} Credits</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(
              [
                ['discoveries', 'Discoveries'],
                ['planets', 'Planetary Survey'],
                ['missions', 'Missions'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  audioManager.playCue('ui-click');
                  setTab(key);
                }}
                className={`rounded px-3 py-1.5 text-xs transition cursor-pointer ${
                  tab === key
                    ? 'bg-[#67DDF5]/20 text-[#67DDF5] border border-[#67DDF5]/45'
                    : 'text-[#EAF3FA]/70 hover:text-[#EAF3FA] border border-transparent'
                }`}
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                audioManager.playCue('ui-click');
                setActiveOverlay(null);
              }}
              className="astra-btn-ghost ml-2 flex items-center gap-1 px-2.5 py-1.5 text-xs"
              aria-label="Close Database"
            >
              <X className="h-4 w-4" />
              <span>Close</span>
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {tab === 'discoveries' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {POINTS_OF_INTEREST.map((poi) => {
                const record = discoveries[poi.id];
                const discovered = Boolean(record);
                return (
                  <article
                    key={poi.id}
                    className={`rounded border p-4 transition ${
                      discovered
                        ? 'border-[#67DDF5]/30 bg-[#091525]/70'
                        : 'border-[#67DDF5]/10 bg-[#05070C]/55'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 text-[11px] font-mono">
                          <span style={{ color: discovered ? '#7AF5D8' : '#67DDF5' }}>
                            {discovered ? 'SCANNED' : 'UNSCANNED SIGNAL'}
                          </span>
                          <span className="text-[#EAF3FA]/40">·</span>
                          <span className="text-[#EAF3FA]/55">{poi.category}</span>
                        </div>
                        <h3 className="mt-1 text-base font-medium text-[#EAF3FA]">
                          {discovered ? poi.name : `Unidentified ${poi.category}`}
                        </h3>
                      </div>
                      {discovered ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7AF5D8]" />
                      ) : (
                        <Lock className="h-4 w-4 shrink-0 text-[#EAF3FA]/35" />
                      )}
                    </div>

                    <p className="mt-2 font-mono text-[11px] text-[#67DDF5]/80">
                      {poi.coordinatesLabel}
                    </p>

                    <p className="mt-2 text-xs leading-relaxed text-[#EAF3FA]/75">
                      {discovered ? poi.scientificLog : poi.shortDescription}
                    </p>

                    <div className="mt-3 flex items-center justify-between border-t border-[#67DDF5]/10 pt-2.5 text-[11px]">
                      <span className="font-mono text-[#EAF3FA]/50">
                        {discovered ? `Logged ${record.discoveredAt}` : `Reward +${poi.creditsReward} cr`}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleTrackTarget(poi.id, discovered ? poi.name : poi.category)}
                        className="flex items-center gap-1 text-[#67DDF5] hover:underline cursor-pointer"
                      >
                        <Compass className="h-3.5 w-3.5" />
                        <span>Set Waypoint</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {tab === 'planets' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {INITIAL_PLANETS.map((planet) => (
                <article
                  key={planet.id}
                  className="rounded border border-[#67DDF5]/20 bg-[#091525]/70 p-4"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#67DDF5]">
                        <Globe className="h-3.5 w-3.5" />
                        <span className="font-mono">{planet.sectorId.toUpperCase()}</span>
                        <span className="text-[#EAF3FA]/55">{planet.classification}</span>
                      </div>
                      <h3 className="mt-1 text-lg font-medium text-[#EAF3FA]">{planet.name}</h3>
                    </div>
                    <span
                      className="h-3.5 w-3.5 rounded-full"
                      style={{ backgroundColor: planet.atmosphereColor }}
                    />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#EAF3FA]/80">{planet.summary}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 rounded bg-[#05070C]/60 p-2.5 text-[11px]">
                    <div>
                      <div className="text-[#EAF3FA]/45">Surface Temp</div>
                      <div className="font-mono text-[#EAF3FA]">{planet.temperature}</div>
                    </div>
                    <div>
                      <div className="text-[#EAF3FA]/45">Atmosphere</div>
                      <div className="font-mono text-[#67DDF5]">{planet.atmosphereComposition}</div>
                    </div>
                  </div>
                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleTrackTarget(planet.id, planet.name)}
                      className="astra-btn-ghost flex items-center gap-1.5 px-3 py-1.5 text-xs"
                    >
                      <Compass className="h-3.5 w-3.5 text-[#67DDF5]" />
                      <span>Plot Course</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {tab === 'missions' && (
            <div className="space-y-3">
              {INITIAL_MISSIONS.map((mission) => {
                const completed = completedMissionIds.includes(mission.id);
                const active = activeMissionId === mission.id;
                const progress = getMissionProgress(mission.id, {
                  discoveredIds,
                  currentSectorId,
                });

                return (
                  <article
                    key={mission.id}
                    className={`rounded border p-4 ${
                      completed
                        ? 'border-[#7AF5D8]/30 bg-[#091525]/55'
                        : active
                          ? 'border-[#67DDF5]/50 bg-[#10243B]/55'
                          : 'border-[#67DDF5]/15 bg-[#091525]/50'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-mono">
                          <span className="text-[#67DDF5]">{mission.code}</span>
                          {completed ? (
                            <span className="text-[#7AF5D8]">COMPLETED</span>
                          ) : active ? (
                            <span className="text-[#FFBE69]">ACTIVE OBJECTIVE</span>
                          ) : (
                            <span className="text-[#EAF3FA]/50">AVAILABLE</span>
                          )}
                        </div>
                        <h3 className="mt-1 text-base font-medium text-[#EAF3FA]">
                          {mission.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[#FFBE69]">
                          {progress.current}/{progress.target}
                        </span>
                        {!completed && (
                          <button
                            type="button"
                            onClick={() => {
                              audioManager.playCue('ui-click');
                              setActiveMission(mission.id);
                              if (mission.targetWaypointId) {
                                handleTrackTarget(mission.targetWaypointId, mission.title);
                              }
                            }}
                            className="astra-btn-ghost flex items-center gap-1.5 px-3 py-1 text-xs"
                          >
                            <Target className="h-3.5 w-3.5 text-[#67DDF5]" />
                            <span>{active ? 'Tracking' : 'Track Mission'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-[#EAF3FA]/75">
                      {mission.description}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#EAF3FA]/65">
                      <span>Objective: {mission.objective}</span>
                      <span className="font-mono text-[#FFBE69]">Reward: {mission.rewardLabel}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
