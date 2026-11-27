import { BookOpen, Info, Play, RotateCcw, Settings } from 'lucide-react';
import { POINTS_OF_INTEREST } from '../../data/discoveries';
import { audioManager } from '../../game/audio/AudioManager';
import { useGameStore } from '../../store/gameStore';

export function MainMenu() {
  const hasSavedExpedition = useGameStore((s) => s.hasSavedExpedition);
  const discoveries = useGameStore((s) => s.discoveries);
  const continueExpedition = useGameStore((s) => s.continueExpedition);
  const startNewExpedition = useGameStore((s) => s.startNewExpedition);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);

  const handleContinue = () => {
    audioManager.unlockAndStart();
    audioManager.playCue('ui-open');
    continueExpedition();
  };

  const handleNew = () => {
    audioManager.unlockAndStart();
    audioManager.playCue('ui-open');
    startNewExpedition();
  };

  const handleOpenPanel = (panel: 'database' | 'settings' | 'about') => {
    audioManager.unlockAndStart();
    audioManager.playCue('ui-click');
    setActiveOverlay(panel);
  };

  const discoveredCount = Object.keys(discoveries).length;

  return (
    <div className="main-menu-scrim fixed inset-0 z-30 flex items-center px-6 sm:px-14">
      <div className="flex w-full max-w-[410px] flex-col">
        {/* Identity Header */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.22em] text-[#67DDF5]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#67DDF5]" />
            <span>SURVEY VESSEL ASTRA-IV</span>
          </div>
          <h1 className="mt-3 font-display text-5xl sm:text-6xl font-semibold tracking-[0.14em] text-[#EAF3FA]">
            ASTRA
          </h1>
          <p className="mt-1 font-display text-lg tracking-[0.28em] text-[#67DDF5]/90">
            BEYOND THE VOID
          </p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#EAF3FA]/72">
            The universe is not empty. It’s waiting.
          </p>
        </div>

        {/* Navigation Rail */}
        <nav aria-label="Main menu" className="flex flex-col gap-2.5">
          {hasSavedExpedition && (
            <button
              type="button"
              onClick={handleContinue}
              className="menu-nav-item menu-nav-item-primary"
            >
              <span className="flex items-center gap-3 text-sm font-medium">
                <Play className="h-4 w-4 text-[#67DDF5]" />
                Continue Expedition
              </span>
              <span className="font-mono text-[11px] text-[#67DDF5]">
                {discoveredCount}/{POINTS_OF_INTEREST.length} logged
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleNew}
            className={`menu-nav-item ${!hasSavedExpedition ? 'menu-nav-item-primary' : ''}`}
          >
            <span className="flex items-center gap-3 text-sm font-medium">
              {hasSavedExpedition ? (
                <RotateCcw className="h-4 w-4 text-[#67DDF5]" />
              ) : (
                <Play className="h-4 w-4 text-[#67DDF5]" />
              )}
              New Expedition
            </span>
            <span className="text-xs text-[#EAF3FA]/50">Launch</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenPanel('database')}
            className="menu-nav-item"
          >
            <span className="flex items-center gap-3 text-sm">
              <BookOpen className="h-4 w-4 text-[#67DDF5]" />
              Exploration Database
            </span>
            <span className="font-mono text-xs text-[#EAF3FA]/50">
              {discoveredCount}/{POINTS_OF_INTEREST.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenPanel('settings')}
            className="menu-nav-item"
          >
            <span className="flex items-center gap-3 text-sm">
              <Settings className="h-4 w-4 text-[#67DDF5]" />
              Settings
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenPanel('about')}
            className="menu-nav-item"
          >
            <span className="flex items-center gap-3 text-sm">
              <Info className="h-4 w-4 text-[#67DDF5]" />
              About
            </span>
          </button>
        </nav>

        {/* Quiet status footer */}
        <div className="mt-8 flex items-center gap-4 text-[11px] text-[#EAF3FA]/45">
          <span>Helios Orbital Sector</span>
          <span>·</span>
          <span>WebGL 2 Interactive Simulation</span>
        </div>
      </div>
    </div>
  );
}
