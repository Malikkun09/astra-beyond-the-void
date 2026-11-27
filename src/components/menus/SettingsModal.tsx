import { Maximize2, Minimize2, RotateCcw, Sliders, Volume2, X } from 'lucide-react';
import { useState } from 'react';
import { audioManager } from '../../game/audio/AudioManager';
import { GRAPHICS_PRESETS } from '../../game/core/GameConfig';
import type { GraphicsQuality } from '../../game/core/GameConfig';
import { useGameStore } from '../../store/gameStore';
import { useSettingsStore } from '../../store/settingsStore';

export function SettingsModal() {
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const settings = useSettingsStore();
  const [isFullscreen, setIsFullscreen] = useState(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement),
  );

  const toggleFullscreen = async () => {
    audioManager.playCue('ui-click');
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen?.();
        setIsFullscreen(false);
      }
    } catch {
      // Fullscreen may be restricted in headless or sandboxed iframes
    }
  };

  const qualities: GraphicsQuality[] = ['low', 'medium', 'high'];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#05070C]/80 backdrop-blur-md p-4"
      role="dialog"
      aria-label="Game Settings"
    >
      <div className="astra-panel flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden border border-[#67DDF5]/25">
        <header className="flex items-center justify-between border-b border-[#67DDF5]/15 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-5 w-5 text-[#67DDF5]" />
            <h2 className="text-base font-medium text-[#EAF3FA]">System Settings</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              audioManager.playCue('ui-click');
              setActiveOverlay(null);
            }}
            className="astra-btn-ghost flex items-center gap-1.5 px-3 py-1.5 text-xs"
            aria-label="Close Settings"
          >
            <X className="h-4 w-4" />
            <span>Close</span>
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 space-y-6">
          {/* Graphics Quality */}
          <section>
            <h3 className="text-xs font-mono tracking-wider text-[#67DDF5]">GRAPHICS PRESET</h3>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {qualities.map((q) => {
                const preset = GRAPHICS_PRESETS[q];
                const active = settings.graphicsQuality === q;
                return (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      audioManager.playCue('ui-click');
                      settings.setGraphicsQuality(q);
                    }}
                    className={`rounded border px-3 py-2.5 text-left transition cursor-pointer ${
                      active
                        ? 'border-[#67DDF5] bg-[#10243B] text-[#EAF3FA]'
                        : 'border-[#67DDF5]/15 bg-[#05070C]/50 text-[#EAF3FA]/75 hover:border-[#67DDF5]/40'
                    }`}
                  >
                    <div className="text-sm font-medium">{preset.label}</div>
                    <p className="mt-1 text-[11px] leading-snug text-[#EAF3FA]/60">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Audio */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono tracking-wider text-[#67DDF5]">
              <Volume2 className="h-3.5 w-3.5" />
              <span>AUDIO LEVELS</span>
            </div>

            <label className="block">
              <div className="flex justify-between text-xs text-[#EAF3FA]/80">
                <span>Master Volume</span>
                <span className="font-mono text-[#67DDF5]">
                  {Math.round(settings.masterVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.masterVolume}
                onChange={(e) => settings.setMasterVolume(Number(e.target.value))}
                className="astra-slider mt-1.5 w-full"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-xs text-[#EAF3FA]/80">
                <span>Ambient Space Music</span>
                <span className="font-mono text-[#67DDF5]">
                  {Math.round(settings.musicVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.musicVolume}
                onChange={(e) => settings.setMusicVolume(Number(e.target.value))}
                className="astra-slider mt-1.5 w-full"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-xs text-[#EAF3FA]/80">
                <span>Sound Effects & Thrusters</span>
                <span className="font-mono text-[#67DDF5]">
                  {Math.round(settings.sfxVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(e) => settings.setSfxVolume(Number(e.target.value))}
                className="astra-slider mt-1.5 w-full"
              />
            </label>
          </section>

          {/* Flight & Camera */}
          <section className="space-y-3">
            <h3 className="text-xs font-mono tracking-wider text-[#67DDF5]">FLIGHT & CAMERA</h3>

            <label className="block">
              <div className="flex justify-between text-xs text-[#EAF3FA]/80">
                <span>Mouse Steering Sensitivity</span>
                <span className="font-mono text-[#67DDF5]">
                  {settings.mouseSensitivity.toFixed(1)}x
                </span>
              </div>
              <input
                type="range"
                min={0.3}
                max={2.2}
                step={0.1}
                value={settings.mouseSensitivity}
                onChange={(e) => settings.setMouseSensitivity(Number(e.target.value))}
                className="astra-slider mt-1.5 w-full"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-xs text-[#EAF3FA]/80">
                <span>Chase Camera Distance</span>
                <span className="font-mono text-[#67DDF5]">
                  {settings.cameraDistance.toFixed(1)} u
                </span>
              </div>
              <input
                type="range"
                min={8}
                max={20}
                step={0.5}
                value={settings.cameraDistance}
                onChange={(e) => settings.setCameraDistance(Number(e.target.value))}
                className="astra-slider mt-1.5 w-full"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <label className="flex items-center justify-between rounded border border-[#67DDF5]/15 bg-[#05070C]/50 px-3 py-2.5 text-xs cursor-pointer">
                <span>Motion Effects & FOV Shift</span>
                <input
                  type="checkbox"
                  checked={settings.motionEffects}
                  onChange={(e) => settings.setMotionEffects(e.target.checked)}
                  className="h-4 w-4 accent-[#67DDF5]"
                />
              </label>

              <label className="flex items-center justify-between rounded border border-[#67DDF5]/15 bg-[#05070C]/50 px-3 py-2.5 text-xs cursor-pointer">
                <span>Invert Pitch (Y-Axis)</span>
                <input
                  type="checkbox"
                  checked={settings.invertY}
                  onChange={(e) => settings.setInvertY(e.target.checked)}
                  className="h-4 w-4 accent-[#67DDF5]"
                />
              </label>
            </div>
          </section>

          {/* Display */}
          <section className="flex items-center justify-between border-t border-[#67DDF5]/15 pt-4">
            <button
              type="button"
              onClick={toggleFullscreen}
              className="astra-btn-ghost flex items-center gap-2 px-3.5 py-2 text-xs"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5 text-[#67DDF5]" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5 text-[#67DDF5]" />
              )}
              <span>{isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioManager.playCue('ui-click');
                settings.resetSettings();
              }}
              className="astra-btn-ghost flex items-center gap-1.5 px-3 py-2 text-xs text-[#EAF3FA]/70"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Defaults</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
