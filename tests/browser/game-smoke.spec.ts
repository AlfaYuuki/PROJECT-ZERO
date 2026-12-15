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
  await page.waitForTimeout(300);

  const initialFrame = await canvas.screenshot();
  await expect(canvas).toHaveAttribute('data-character-state', 'idle');
  await expect(canvas).toHaveAttribute('data-character-animation', 'Alfa | Idle');
  await canvas.focus();

  await page.keyboard.down('w');
  await expect(canvas).toHaveAttribute('data-character-state', 'walk');
  await expect(canvas).toHaveAttribute('data-character-animation', 'Alfa | Walk');
  await page.waitForTimeout(450);
  await expect(canvas).toHaveAttribute('data-character-state', 'run');
  await expect(canvas).toHaveAttribute('data-character-animation', 'Alfa | Run');
  await page.keyboard.up('w');
  await page.waitForTimeout(250);
  const afterMove = await canvas.screenshot();
  expect(afterMove.equals(initialFrame), 'W should change the rendered scene').toBe(false);

  await page.keyboard.down('Space');
  await expect(canvas).toHaveAttribute('data-character-state', 'jump');
  await expect(canvas).toHaveAttribute('data-character-animation', 'Alfa | Jump');
  await page.waitForTimeout(120);
  await page.keyboard.up('Space');
  await page.waitForTimeout(250);
  const afterJump = await canvas.screenshot();
  expect(afterJump.equals(afterMove), 'Space should change the rendered scene while jumping').toBe(false);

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
