import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from '@playwright/test';

const previewUrl = 'http://127.0.0.1:4174/PROJECT-ZERO/';
const server = spawn(process.execPath, [
  'node_modules/vite/bin/vite.js',
  'preview',
  '--host', '127.0.0.1',
  '--port', '4174',
  '--strictPort',
], { stdio: 'ignore', windowsHide: true });

let browser;
try {
  let response;
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Vite preview exited with code ${server.exitCode}`);
    try {
      response = await fetch(previewUrl);
      if (response.ok) break;
    } catch {
      // The preview server is still starting.
    }
    await delay(200);
  }
  assert.ok(response?.ok, `Vite preview did not serve ${previewUrl}`);
  assert.match(await response.text(), /\/PROJECT-ZERO\/assets\/index-[^" ]+\.js/);

  browser = await chromium.launch({
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
      : {}),
    args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage();
  const failedRequests = [];
  const successfulAssetPaths = [];
  page.on('pageerror', (error) => failedRequests.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') failedRequests.push(message.text());
  });
  page.on('response', (item) => {
    if (item.status() >= 400) failedRequests.push(`${item.status()} ${item.url()}`);
    else successfulAssetPaths.push(new URL(item.url()).pathname);
  });
  page.on('requestfailed', (request) => {
    failedRequests.push(`${request.url()}: ${request.failure()?.errorText ?? 'request failed'}`);
  });

  await page.goto(previewUrl, { waitUntil: 'domcontentloaded' });
  const canvas = page.locator('canvas.game-canvas');
  await canvas.waitFor({ state: 'visible', timeout: 30_000 });
  await page.waitForFunction(() => {
    return document.querySelector('canvas.game-canvas')?.dataset.characterLoaded === 'true';
  }, undefined, { timeout: 30_000 });
  assert.ok(
    successfulAssetPaths.includes('/PROJECT-ZERO/assets/characters/alfa-yuuki.glb'),
    'Character GLB must load from beneath the GitHub Pages project path',
  );
  assert.deepEqual(failedRequests, [], `Production preview requests/errors failed:\n${failedRequests.join('\n')}`);
  console.log('Production Pages preview passed: project-base URL, game canvas, character GLB, and zero failed requests.');
} finally {
  await browser?.close();
  if (server.exitCode === null) {
    const exited = new Promise((resolve) => server.once('exit', resolve));
    server.kill();
    await Promise.race([exited, delay(5_000)]);
  }
}
