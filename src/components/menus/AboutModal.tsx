import { Sparkles, X } from 'lucide-react';
import { audioManager } from '../../game/audio/AudioManager';
import { useGameStore } from '../../store/gameStore';

export function AboutModal() {
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#05070C]/80 backdrop-blur-md p-4"
      role="dialog"
      aria-label="About Astra: Beyond the Void"
    >
      <div className="astra-panel w-full max-w-lg border border-[#67DDF5]/25 p-6">
        <header className="flex items-center justify-between border-b border-[#67DDF5]/15 pb-4">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-[#67DDF5]" />
            <h2 className="text-base font-medium text-[#EAF3FA]">ASTRA: Beyond the Void</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              audioManager.playCue('ui-click');
              setActiveOverlay(null);
            }}
            className="astra-btn-ghost flex items-center gap-1 px-2.5 py-1.5 text-xs"
            aria-label="Close About"
          >
            <X className="h-4 w-4" />
            <span>Close</span>
          </button>
        </header>

        <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#EAF3FA]/80">
          <p>
            Pilot the independent survey vessel <strong className="text-[#EAF3FA]">ASTRA-IV</strong>{' '}
            across five uncharted planetary sectors — from Terranova’s temperate oceans and Helios
            Orbital Station through the Aegis Asteroid Belt, volcanic Vesper, aurora-lit Borealis,
            enigmatic Nyx, and the ringed giant Aurelion.
          </p>
          <p className="text-xs text-[#EAF3FA]/65">
            Built as an extensible browser-native 3D space exploration experience using React 19,
            TypeScript, Three.js, React Three Fiber, custom GLSL planetary and atmospheric shaders,
            Zustand state architecture, and procedural Howler spatial audio.
          </p>
        </div>
      </div>
    </div>
  );
}
