import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  DEFAULT_SETTINGS,
  SAVE_SCHEMA_VERSION,
  saveSystem,
  validateProgress,
  validateSettings,
} from '../../src/game/systems/SaveSystem';
import { SettingsModal } from '../../src/components/menus/SettingsModal';
import { useSettingsStore } from '../../src/store/settingsStore';

describe('SaveSystem & Settings Persistence', () => {
  it('saves and reloads valid expedition progress', () => {
    const ok = saveSystem.saveProgress({
      version: SAVE_SCHEMA_VERSION,
      updatedAt: '2026-11-27T00:00:00.000Z',
      shipPosition: [12, 5, -40],
      shipEuler: [0, 0.2, 0],
      currentSectorId: 'sec-02',
      selectedWaypointId: 'vesper',
      credits: 450,
      distanceTravelled: 320,
      discoveries: {
        'poi-helios-buoy': {
          id: 'poi-helios-buoy',
          discoveredAt: '2421.330.1',
          scannedSectorId: 'sec-01',
        },
      },
      completedMissionIds: ['mission-001'],
      activeMissionId: 'mission-002',
      unlockedLiveries: ['cerulean', 'solaris'],
      selectedLivery: 'solaris',
    });
    expect(ok).toBe(true);

    const loaded = saveSystem.loadProgress();
    expect(loaded).not.toBeNull();
    expect(loaded?.credits).toBe(450);
    expect(loaded?.selectedLivery).toBe('solaris');
    expect(loaded?.discoveries['poi-helios-buoy']?.id).toBe('poi-helios-buoy');
  });

  it('safely handles invalid, corrupted, or future-version save payloads', () => {
    window.localStorage.setItem('astra_beyond_the_void_progress_v1', '{broken-json');
    expect(saveSystem.loadProgress()).toBeNull();

    expect(validateProgress({ version: 999, shipPosition: [0, 0, 0], shipEuler: [0, 0, 0] })).toBeNull();
    expect(validateProgress({ version: 1, shipPosition: [NaN, 0, 0], shipEuler: [0, 0, 0] })).toBeNull();

    const sanitized = validateSettings({
      masterVolume: 5,
      graphicsQuality: 'ultra-fake',
      cameraDistance: -10,
    });
    expect(sanitized.masterVolume).toBe(1);
    expect(sanitized.graphicsQuality).toBe(DEFAULT_SETTINGS.graphicsQuality);
    expect(sanitized.cameraDistance).toBe(7);
  });

  it('persists graphics preset changes made in SettingsModal', () => {
    useSettingsStore.getState().resetSettings();
    render(<SettingsModal />);
    fireEvent.click(screen.getByRole('button', { name: /Low/i }));

    expect(useSettingsStore.getState().graphicsQuality).toBe('low');
    const saved = saveSystem.loadSettings();
    expect(saved.graphicsQuality).toBe('low');
  });
});
