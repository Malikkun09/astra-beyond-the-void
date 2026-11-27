interface CockpitOverlayProps {
  headingDeg: number;
  pitchDeg: number;
  rollDeg: number;
  speed: number;
  boostEnergy: number;
  isBoosting: boolean;
}

function cardinalLabel(deg: number): string {
  const norm = ((Math.round(deg) % 360) + 360) % 360;
  if (norm < 23 || norm >= 338) return 'N';
  if (norm < 68) return 'NE';
  if (norm < 113) return 'E';
  if (norm < 158) return 'SE';
  if (norm < 203) return 'S';
  if (norm < 248) return 'SW';
  if (norm < 293) return 'W';
  return 'NW';
}

/**
 * Optical cockpit canopy HUD overlay (clearly rendered as an aerospace optical visor
 * framing the forward cockpit camera view, with pitch ladder and heading tape).
 */
export function CockpitOverlay({
  headingDeg,
  pitchDeg,
  rollDeg,
  speed,
  boostEnergy,
  isBoosting,
}: CockpitOverlayProps) {
  const clampedPitchPx = Math.max(-54, Math.min(54, pitchDeg * 1.4));
  const clampedRoll = Math.max(-45, Math.min(45, -rollDeg));

  return (
    <div className="cockpit-frame pointer-events-none fixed inset-0 z-10 overflow-hidden" aria-hidden="true">
      {/* Subtle outer canopy frame struts */}
      <div className="cockpit-strut-left" />
      <div className="cockpit-strut-right" />

      {/* Upper optical visor arc + heading compass tape */}
      <div className="absolute left-1/2 top-4 -translate-x-1/2 flex flex-col items-center">
        <div className="flex items-center gap-5 rounded border border-[#67DDF5]/25 bg-[#091525]/60 px-5 py-1.5 backdrop-blur-sm">
          <span className="font-mono text-[11px] text-[#EAF3FA]/45">
            {String((Math.round(headingDeg) + 330) % 360).padStart(3, '0')}°
          </span>
          <span className="font-mono text-xs font-medium text-[#67DDF5]">
            {String(Math.round(headingDeg)).padStart(3, '0')}° {cardinalLabel(headingDeg)}
          </span>
          <span className="font-mono text-[11px] text-[#EAF3FA]/45">
            {String((Math.round(headingDeg) + 30) % 360).padStart(3, '0')}°
          </span>
        </div>
        <div className="mt-1 text-[10px] tracking-widest text-[#67DDF5]/55">
          CANOPY OPTICAL VISOR · ASTRA-IV
        </div>
      </div>

      {/* Central holographic artificial horizon & pitch brackets */}
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{
          transform: `translate(-50%, -50%) rotate(${clampedRoll}deg) translateY(${clampedPitchPx}px)`,
        }}
      >
        <svg width="260" height="160" viewBox="0 0 260 160" fill="none" className="opacity-50">
          {/* Horizon wings */}
          <line x1="20" y1="80" x2="92" y2="80" stroke="#67DDF5" strokeWidth="1.2" />
          <line x1="92" y1="80" x2="92" y2="88" stroke="#67DDF5" strokeWidth="1.2" />
          <line x1="168" y1="80" x2="240" y2="80" stroke="#67DDF5" strokeWidth="1.2" />
          <line x1="168" y1="80" x2="168" y2="88" stroke="#67DDF5" strokeWidth="1.2" />
          {/* Upper & lower pitch ticks */}
          <line x1="70" y1="44" x2="104" y2="44" stroke="#67DDF5" strokeWidth="0.9" strokeDasharray="4 4" />
          <line x1="156" y1="44" x2="190" y2="44" stroke="#67DDF5" strokeWidth="0.9" strokeDasharray="4 4" />
          <line x1="70" y1="116" x2="104" y2="116" stroke="#4B8CFF" strokeWidth="0.9" strokeDasharray="4 4" />
          <line x1="156" y1="116" x2="190" y2="116" stroke="#4B8CFF" strokeWidth="0.9" strokeDasharray="4 4" />
        </svg>
      </div>

      {/* Left & Right speed / boost side optical arcs */}
      <div className="hidden sm:flex absolute left-1/2 top-1/2 -translate-x-[210px] -translate-y-1/2 flex-col items-end pr-3 border-r border-[#67DDF5]/25 py-6">
        <span className="text-[10px] text-[#EAF3FA]/50">VEL</span>
        <span className="font-mono text-sm text-[#67DDF5]">{Math.round(speed)}</span>
        <span className="text-[10px] text-[#EAF3FA]/45">m/s</span>
      </div>

      <div className="hidden sm:flex absolute left-1/2 top-1/2 translate-x-[155px] -translate-y-1/2 flex-col items-start pl-3 border-l border-[#67DDF5]/25 py-6">
        <span className="text-[10px] text-[#EAF3FA]/50">BOOST</span>
        <span className={`font-mono text-sm ${isBoosting ? 'text-[#FFBE69]' : 'text-[#67DDF5]'}`}>
          {Math.round(boostEnergy)}%
        </span>
        <span className="text-[10px] text-[#EAF3FA]/45">{isBoosting ? 'ACTIVE' : 'READY'}</span>
      </div>

      {/* Lower subtle canopy console silhouette edge */}
      <div
        className="absolute inset-x-0 bottom-0 h-14 border-t border-[#67DDF5]/12"
        style={{
          background:
            'linear-gradient(180deg, rgba(9, 21, 37, 0.0) 0%, rgba(5, 7, 12, 0.72) 100%)',
        }}
      />
    </div>
  );
}
