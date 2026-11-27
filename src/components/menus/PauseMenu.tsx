import { HelpCircle, Home, Play, RotateCcw, Settings } from 'lucide-react';
import { audioManager } from '../../game/audio/AudioManager';
import { useGameStore } from '../../store/gameStore';

export function PauseMenu() {
  const resumeGame = useGameStore((s) => s.resumeGame);
  const startNewExpedition = useGameStore((s) => s.startNewExpedition);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const returnToMenu = useGameStore((s) => s.returnToMenu);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#05070C]/72 backdrop-blur-md p-4"
      role="dialog"
      aria-label="Flight Paused"
    >
      <div className="astra-panel w-full max-w-sm border border-[#67DDF5]/25 p-6">
        <div className="mb-5 border-b border-[#67DDF5]/15 pb-4">
          <p className="font-mono text-xs text-[#67DDF5]">SYSTEM STANDBY</p>
          <h2 className="mt-1 text-xl font-medium text-[#EAF3FA]">Expedition Paused</h2>
          <p className="mt-1 text-xs text-[#EAF3FA]/60">
            Progress is automatically archived to local storage.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => {
              audioManager.playCue('ui-open');
              resumeGame();
            }}
            className="astra-btn-primary flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium"
          >
            <Play className="h-4 w-4" />
            <span>Resume Expedition</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioManager.playCue('ui-click');
              setActiveOverlay('controls');
            }}
            className="astra-btn-ghost flex items-center gap-2.5 px-4 py-2.5 text-sm"
          >
            <HelpCircle className="h-4 w-4 text-[#67DDF5]" />
            <span>Controls Reference</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioManager.playCue('ui-click');
              setActiveOverlay('settings');
            }}
            className="astra-btn-ghost flex items-center gap-2.5 px-4 py-2.5 text-sm"
          >
            <Settings className="h-4 w-4 text-[#67DDF5]" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioManager.playCue('ui-open');
              startNewExpedition();
            }}
            className="astra-btn-ghost flex items-center gap-2.5 px-4 py-2.5 text-sm"
          >
            <RotateCcw className="h-4 w-4 text-[#FFBE69]" />
            <span>Restart Expedition</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioManager.playCue('ui-click');
              returnToMenu();
            }}
            className="astra-btn-ghost flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#EAF3FA]/75"
          >
            <Home className="h-4 w-4 text-[#67DDF5]" />
            <span>Return to Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}
