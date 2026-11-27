import { BookOpen, Check, Compass, Palette, Rocket, ShieldCheck } from 'lucide-react';
import { POINTS_OF_INTEREST } from '../../data/discoveries';
import { INITIAL_MISSIONS } from '../../data/missions';
import { audioManager } from '../../game/audio/AudioManager';
import { SHIP_LIVERIES } from '../../game/core/GameConfig';
import type { ShipLiveryId } from '../../game/core/GameConfig';
import { useGameStore } from '../../store/gameStore';
import { useMissionStore } from '../../store/missionStore';

export function StationTerminal() {
  const undockFromStation = useGameStore((s) => s.undockFromStation);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const credits = useGameStore((s) => s.credits);
  const discoveries = useGameStore((s) => s.discoveries);
  const unlockedLiveries = useGameStore((s) => s.unlockedLiveries);
  const selectedLivery = useGameStore((s) => s.selectedLivery);
  const selectLivery = useGameStore((s) => s.selectLivery);

  const completedMissionIds = useMissionStore((s) => s.completedMissionIds);
  const liveries = Object.keys(SHIP_LIVERIES) as ShipLiveryId[];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-end bg-gradient-to-l from-[#05070C]/92 via-[#05070C]/55 to-transparent p-4 sm:p-8"
      role="dialog"
      aria-label="Helios Orbital Station Terminal"
    >
      <div className="astra-panel flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden border border-[#67DDF5]/30">
        <header className="border-b border-[#67DDF5]/15 px-6 py-4">
          <p className="font-mono text-xs text-[#67DDF5]">DOCKING CLAMPS ENGAGED · SEC-01</p>
          <h2 className="mt-1 text-xl font-medium text-[#EAF3FA]">Helios Orbital Station</h2>
          <div className="mt-2 flex items-center gap-2 text-xs text-[#7AF5D8]">
            <ShieldCheck className="h-4 w-4" />
            <span>Hull integrity, boost capacitors, and ship energy restored to 100%.</span>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Expedition Summary */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded border border-[#67DDF5]/15 bg-[#05070C]/60 p-3">
              <div className="font-mono text-lg text-[#67DDF5]">
                {Object.keys(discoveries).length}/{POINTS_OF_INTEREST.length}
              </div>
              <div className="text-[11px] text-[#EAF3FA]/60">Discoveries</div>
            </div>
            <div className="rounded border border-[#67DDF5]/15 bg-[#05070C]/60 p-3">
              <div className="font-mono text-lg text-[#A69BFF]">
                {completedMissionIds.length}/{INITIAL_MISSIONS.length}
              </div>
              <div className="text-[11px] text-[#EAF3FA]/60">Missions</div>
            </div>
            <div className="rounded border border-[#67DDF5]/15 bg-[#05070C]/60 p-3">
              <div className="font-mono text-lg text-[#FFBE69]">{credits}</div>
              <div className="text-[11px] text-[#EAF3FA]/60">Credits</div>
            </div>
          </div>

          {/* Station Services */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                audioManager.playCue('ui-click');
                setActiveOverlay('database');
              }}
              className="astra-btn-ghost flex items-center justify-center gap-2 px-3 py-2.5 text-xs"
            >
              <BookOpen className="h-4 w-4 text-[#67DDF5]" />
              <span>Exploration Database</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioManager.playCue('ui-click');
                setActiveOverlay('map');
              }}
              className="astra-btn-ghost flex items-center justify-center gap-2 px-3 py-2.5 text-xs"
            >
              <Compass className="h-4 w-4 text-[#67DDF5]" />
              <span>Galactic Map</span>
            </button>
          </div>

          {/* Ship Livery Customization Hangar */}
          <section>
            <div className="flex items-center gap-2 text-xs font-mono text-[#67DDF5]">
              <Palette className="h-3.5 w-3.5" />
              <span>SPACECRAFT HULL FINISH</span>
            </div>
            <div className="mt-2.5 space-y-2">
              {liveries.map((id) => {
                const livery = SHIP_LIVERIES[id];
                const unlocked = unlockedLiveries.includes(id);
                const selected = selectedLivery === id;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      audioManager.playCue('ui-click');
                      selectLivery(id);
                    }}
                    className={`flex w-full items-center justify-between rounded border px-3.5 py-2.5 text-left transition ${
                      selected
                        ? 'border-[#67DDF5] bg-[#10243B]'
                        : unlocked
                          ? 'border-[#67DDF5]/20 bg-[#05070C]/55 hover:border-[#67DDF5]/45 cursor-pointer'
                          : 'border-[#67DDF5]/10 bg-[#05070C]/35 opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="h-4 w-4 rounded-full border border-white/30"
                        style={{ backgroundColor: livery.accent }}
                      />
                      <div>
                        <div className="text-sm font-medium text-[#EAF3FA]">{livery.name}</div>
                        <div className="text-[11px] text-[#EAF3FA]/55">{livery.unlockHint}</div>
                      </div>
                    </div>
                    {selected ? (
                      <Check className="h-4 w-4 text-[#67DDF5]" />
                    ) : !unlocked ? (
                      <span className="font-mono text-[10px] text-[#EAF3FA]/45">LOCKED</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <footer className="border-t border-[#67DDF5]/15 p-5">
          <button
            type="button"
            onClick={() => {
              audioManager.playCue('dock');
              undockFromStation();
            }}
            className="astra-btn-primary flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-medium"
          >
            <Rocket className="h-4 w-4" />
            <span>Undock & Launch Spacecraft</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
