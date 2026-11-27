import { Keyboard, X } from 'lucide-react';
import { audioManager } from '../../game/audio/AudioManager';
import { useGameStore } from '../../store/gameStore';

const CONTROL_ROWS = [
  { keys: 'W / S', action: 'Forward / reverse thrust' },
  { keys: 'A / D', action: 'Roll spacecraft left / right' },
  { keys: 'Mouse / Arrows', action: 'Pitch & yaw steering (click viewport to lock, or drag)' },
  { keys: 'SHIFT', action: 'Engage plasma boost thrusters' },
  { keys: 'SPACE', action: 'Emergency inertial braking' },
  { keys: 'C', action: 'Pulse exploration scanner' },
  { keys: 'E', action: 'Hold to scan nearby object · Press to dock at station' },
  { keys: 'F', action: 'Toggle third-person & cockpit camera' },
  { keys: 'M / TAB', action: 'Open / close 3D Galactic Map' },
  { keys: 'B / J', action: 'Open Exploration Database / Missions' },
  { keys: 'ESC', action: 'Release pointer lock · Pause / close panel' },
];

export function ControlsModal() {
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#05070C]/80 backdrop-blur-md p-4"
      role="dialog"
      aria-label="Flight Controls Reference"
    >
      <div className="astra-panel w-full max-w-lg border border-[#67DDF5]/25">
        <header className="flex items-center justify-between border-b border-[#67DDF5]/15 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Keyboard className="h-5 w-5 text-[#67DDF5]" />
            <h2 className="text-base font-medium text-[#EAF3FA]">Flight Controls Reference</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              audioManager.playCue('ui-click');
              setActiveOverlay(null);
            }}
            className="astra-btn-ghost flex items-center gap-1 px-2.5 py-1.5 text-xs"
            aria-label="Close Controls"
          >
            <X className="h-4 w-4" />
            <span>Close</span>
          </button>
        </header>

        <div className="divide-y divide-[#67DDF5]/10 px-5 py-3">
          {CONTROL_ROWS.map((row) => (
            <div key={row.keys} className="flex items-center justify-between gap-4 py-2.5 text-xs">
              <kbd className="shrink-0 rounded border border-[#67DDF5]/30 bg-[#10243B] px-2.5 py-1 font-mono text-[#67DDF5]">
                {row.keys}
              </kbd>
              <span className="text-right text-[#EAF3FA]/80">{row.action}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
