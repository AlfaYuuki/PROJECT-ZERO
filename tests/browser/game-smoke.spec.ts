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
  await expect(page.locator('.loading-state')).toBeHidden();
  await expect(page.locator('.world-status-copy')).toContainText('MEMORY SIGNAL');
  await expect.poll(() => canvas.evaluate((element: HTMLCanvasElement) => element.width)).toBeGreaterThan(0);
  await expect.poll(() => canvas.evaluate((element: HTMLCanvasElement) => element.height)).toBeGreaterThan(0);
  await page.waitForTimeout(300);

  const initialFrame = await canvas.screenshot();

  await page.keyboard.down('w');
  await page.waitForTimeout(450);
  await page.keyboard.up('w');
  await page.waitForTimeout(250);
  const afterMove = await canvas.screenshot();
  expect(afterMove.equals(initialFrame), 'W should change the rendered scene').toBe(false);

  await page.keyboard.down('Space');
  await page.waitForTimeout(250);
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
  await canvas.screenshot({ path: testInfo.outputPath('m2-gameplay-smoke.png') });
});
