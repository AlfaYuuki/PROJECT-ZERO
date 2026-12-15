import { expect, test } from '@playwright/test';

test('starts the 3D game, accepts movement and jump, recovers input after blur, and reports no runtime errors', async ({ page }, testInfo) => {
  const runtimeErrors: string[] = [];
  page.on('pageerror', (error) => {
    runtimeErrors.push(error.message);
    console.error(`[pageerror] ${error.stack ?? error.message}`);
  });
  page.on('console', (message) => {
    if (message.type() === 'error') {
      runtimeErrors.push(message.text());
      console.error(`[console.error] ${message.text()}`);
    }
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      const detail = `HTTP ${response.status()} ${response.url()}`;
      runtimeErrors.push(detail);
      console.error(`[http.error] ${detail}`);
    }
  });
  page.on('requestfailed', (request) => {
    const detail = `Request failed ${request.url()}: ${request.failure()?.errorText ?? 'unknown error'}`;
    runtimeErrors.push(detail);
    console.error(`[request.failed] ${detail}`);
  });

  await page.goto('/');
  const canvas = page.locator('canvas.game-canvas');
  await expect(canvas).toBeVisible({ timeout: 30_000 });
  await expect(canvas).toHaveAttribute('data-character-loaded', 'true');
  await expect(canvas).toHaveAttribute('data-character-animations', /Idle/);
  await expect(canvas).toHaveAttribute('data-character-animations', /Walk/);
  await expect(canvas).toHaveAttribute('data-character-animations', /Run/);
  await expect(canvas).toHaveAttribute('data-character-animations', /Jump/);
  await expect(page.locator('.loading-state')).toBeHidden();
  await expect(page.locator('.world-status-copy')).toContainText('MEMORY SIGNAL');
  await expect.poll(() => canvas.evaluate((element: HTMLCanvasElement) => element.width)).toBeGreaterThan(0);
  await expect.poll(() => canvas.evaluate((element: HTMLCanvasElement) => element.height)).toBeGreaterThan(0);
  const skeletalPlayback = await page.evaluate(async (url) => {
    const probe = await import(/* @vite-ignore */ url) as {
      inspectAlfaClipPlayback: () => Promise<Array<{
        name: string;
        durationSeconds: number;
        changedBoneCount: number;
        maxBoneDelta: number;
        loopBoundaryDelta: number | null;
        maxSkinnedVertexDelta: number;
        skinnedVertexCount: number;
        finalPoseHoldDelta: number | null;
      }>>;
    };
    return probe.inspectAlfaClipPlayback();
  }, '/tests/browser/character-animation-probe.ts');
  console.log(`[alfa-animation-probe] ${JSON.stringify(skeletalPlayback)}`);
  expect(skeletalPlayback.map((clip) => clip.name).sort()).toEqual([
    'Alfa | Idle', 'Alfa | Jump', 'Alfa | Run', 'Alfa | Walk',
  ].sort());
  const expectedDurations = new Map([
    ['Alfa | Idle', 2],
    ['Alfa | Walk', 1],
    ['Alfa | Run', 0.75],
    ['Alfa | Jump', 0.75],
  ]);
  for (const clip of skeletalPlayback) {
    expect(clip.durationSeconds).toBeCloseTo(expectedDurations.get(clip.name) ?? 0, 2);
    expect(clip.changedBoneCount, `${clip.name} must change armature bones`).toBeGreaterThan(0);
    expect(clip.maxBoneDelta, `${clip.name} bone delta`).toBeGreaterThan(0.005);
    if (clip.name === 'Alfa | Jump') {
      expect(clip.loopBoundaryDelta).toBeNull();
      expect(clip.finalPoseHoldDelta, 'Jump must hold its actual exported final pose').not.toBeNull();
      expect(clip.finalPoseHoldDelta, 'Jump final pose must remain clamped').toBeLessThan(0.001);
    } else {
      expect(clip.loopBoundaryDelta, `${clip.name} loop pose boundary`).not.toBeNull();
      expect(clip.loopBoundaryDelta, `${clip.name} loop pose boundary`).toBeLessThan(0.02);
      expect(clip.finalPoseHoldDelta).toBeNull();
    }
    expect(clip.skinnedVertexCount).toBeGreaterThan(0);
    expect(clip.maxSkinnedVertexDelta, `${clip.name} must deform the skinned mesh`).toBeGreaterThan(0.0005);
  }
  await page.waitForTimeout(300);

  await canvas.hover();
  await page.mouse.wheel(0, -800);
  await page.waitForTimeout(450);
  const initialFrame = await canvas.screenshot();
  await expect(canvas).toHaveAttribute('data-character-state', 'idle');
  await expect(canvas).toHaveAttribute('data-character-animation', 'Alfa | Idle');
  await canvas.focus();

  await page.keyboard.down('w');
  await page.waitForTimeout(450);
  await expect(canvas).toHaveAttribute('data-character-state', 'run');
  await expect(canvas).toHaveAttribute('data-character-animation', 'Alfa | Run');
  await canvas.screenshot({ path: testInfo.outputPath('alfa-yuuki-run.png') });
  await page.keyboard.up('w');
  await page.waitForTimeout(250);
  const afterMove = await canvas.screenshot();
  expect(afterMove.equals(initialFrame), 'W should change the rendered scene').toBe(false);

  await page.keyboard.down('Space');
  await expect(canvas).toHaveAttribute('data-character-state', 'jump');
  await expect(canvas).toHaveAttribute('data-character-animation', 'Alfa | Jump');
  await page.waitForTimeout(120);
  await canvas.screenshot({ path: testInfo.outputPath('alfa-yuuki-jump.png') });
  await page.keyboard.up('Space');
  await page.waitForTimeout(250);

  await page.keyboard.down('d');
  await page.waitForTimeout(200);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.keyboard.up('d');
  await page.waitForTimeout(350);
  const recoveredBaseline = await canvas.screenshot();
  await page.keyboard.down('d');
  await page.waitForTimeout(350);
  await page.keyboard.up('d');
  await page.waitForTimeout(250);
  const afterFocusRecovery = await canvas.screenshot();
  expect(afterFocusRecovery.equals(recoveredBaseline), 'movement should work again after window blur').toBe(false);

  expect(runtimeErrors, `Unexpected browser runtime/network errors:\n${runtimeErrors.join('\n')}`).toEqual([]);
  await canvas.hover();
  await page.mouse.wheel(0, -800);
  await page.waitForTimeout(500);
  await page.mouse.move(320, 360);
  await page.mouse.down();
  await page.mouse.move(1030, 360, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  await canvas.screenshot({ path: testInfo.outputPath('m2-gameplay-smoke.png') });
});
