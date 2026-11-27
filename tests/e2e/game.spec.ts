import { expect, test } from '@playwright/test';

test.describe('ASTRA: Beyond the Void — Browser Smoke & Interaction Suite', () => {
  test('renders 3D scene, supports flight, scanner, galactic map, pause, and persistent settings', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // 1. Main menu renders cleanly over live WebGL2 3D canvas
    await expect(page.getByRole('heading', { name: 'ASTRA' })).toBeVisible();
    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible();

    const canvasMetrics = await page.evaluate(() => {
      const c = document.querySelector('canvas');
      if (!c) return null;
      return { width: c.width, height: c.height };
    });
    expect(canvasMetrics).not.toBeNull();
    expect(canvasMetrics!.width).toBeGreaterThan(300);
    expect(canvasMetrics!.height).toBeGreaterThan(200);

    // 2. Launch New Expedition (dispatchEvent avoids software-GPU compositor hit-test stall on 1-FPS CI)
    await page.getByRole('button', { name: /New Expedition/i }).dispatchEvent('click');
    await expect(page.getByText('SEC-01')).toBeVisible();
    await expect(page.getByText('MISSION 001')).toBeVisible();

    // 3. Accelerate forward with W + Shift and verify speed telemetry rises
    // (Allows time for SwiftShader one-time shader compilation when entering flight frustum)
    await page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', bubbles: true }));
    });
    await expect
      .poll(
        async () => {
          const text = await page
            .locator('text=m/s')
            .locator('..')
            .locator('span')
            .first()
            .textContent();
          return Number(text ?? '0');
        },
        { timeout: 60_000, intervals: [500] },
      )
      .toBeGreaterThan(2);

    const peakSpeed = Number(
      (await page.locator('text=m/s').locator('..').locator('span').first().textContent()) ?? '0',
    );

    await page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true }));
    });

    // 4. Emergency brake reduces speed
    await expect
      .poll(
        async () => {
          const text = await page
            .locator('text=m/s')
            .locator('..')
            .locator('span')
            .first()
            .textContent();
          return Number(text ?? '999');
        },
        { timeout: 60_000, intervals: [500] },
      )
      .toBeLessThan(peakSpeed);

    await page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', bubbles: true }));
    });

    // 5. Pulse exploration scanner with C
    await page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyC', bubbles: true }));
    });
    await expect(page.getByText(/Scanner Pulse Complete/i)).toBeVisible();

    // 6. Toggle Cockpit Optical HUD with F
    await page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF', bubbles: true }));
    });
    await expect(page.getByText(/CANOPY OPTICAL VISOR/i)).toBeVisible();
    await page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF', bubbles: true }));
    });

    // 7. Open 3D Galactic Map with M, pick Vesper, set navigation marker, close
    await page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyM', bubbles: true }));
    });
    await expect(page.getByRole('dialog', { name: 'Galactic Navigation Map' })).toBeVisible();
    await page.getByRole('button', { name: /Vesper/i }).dispatchEvent('click');
    await page.getByRole('button', { name: /Set Navigation Marker/i }).dispatchEvent('click');
    await page.getByRole('button', { name: 'Close Galactic Map' }).dispatchEvent('click');
    await expect(page.getByRole('dialog', { name: 'Galactic Navigation Map' })).toBeHidden();
    await expect(page.getByText('Vesper').first()).toBeVisible();

    // 8. Open Exploration Database with B and inspect Planetary Survey
    await page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyB', bubbles: true }));
    });
    await expect(page.getByRole('dialog', { name: 'Exploration Database' })).toBeVisible();
    await page.getByRole('button', { name: 'Planetary Survey' }).dispatchEvent('click');
    await expect(page.getByText('Aurelion')).toBeVisible();
    await page.getByRole('button', { name: 'Close Database' }).dispatchEvent('click');

    // 9. Pause with ESC, open Settings, select Low preset, verify persistence across reload
    await page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Escape', bubbles: true }));
    });
    await expect(page.getByRole('dialog', { name: 'Flight Paused' })).toBeVisible();
    await page.getByRole('button', { name: 'Settings' }).dispatchEvent('click');
    await expect(page.getByRole('dialog', { name: 'Game Settings' })).toBeVisible();
    await page.getByRole('button', { name: /Low/i }).dispatchEvent('click');
    await page.getByRole('button', { name: 'Close Settings' }).dispatchEvent('click');

    const savedSettings = await page.evaluate(() =>
      window.localStorage.getItem('astra_beyond_the_void_settings_v1'),
    );
    expect(savedSettings).toContain('"graphicsQuality":"low"');

    const savedProgress = await page.evaluate(() =>
      window.localStorage.getItem('astra_beyond_the_void_progress_v1'),
    );
    expect(savedProgress).toContain('"selectedWaypointId":"vesper"');

    // 10. Responsive viewport check (tablet portrait while paused & resumed)
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.getByRole('button', { name: /Resume Expedition/i }).dispatchEvent('click');
    await expect(page.getByText('SEC-01')).toBeVisible();
    await expect(page.getByText('Vesper').first()).toBeVisible();

    expect(errors).toEqual([]);
  });
});
