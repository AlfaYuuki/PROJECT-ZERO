import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Group } from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';

const { loadMock } = vi.hoisted(() => ({ loadMock: vi.fn() }));

vi.mock('three/addons/loaders/GLTFLoader.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('three/addons/loaders/GLTFLoader.js')>();
  return {
    ...actual,
    GLTFLoader: class {
      load(url: string, onLoad: (gltf: GLTF) => void): void {
        loadMock(url, onLoad);
      }
    },
  };
});

import { AssetManager } from '../src/assets/AssetManager';

describe('AssetManager', () => {
  beforeEach(() => {
    loadMock.mockReset();
    vi.stubEnv('BASE_URL', '/PROJECT-ZERO/');
    loadMock.mockImplementation((_url: string, onLoad: (gltf: GLTF) => void) => {
      onLoad({ scene: new Group() } as GLTF);
    });
  });

  it('loads public models under the configured GitHub Pages base path', async () => {
    const assets = new AssetManager();

    await assets.loadModel('characters/alfa-yuuki.glb');
    await assets.loadModel('/assets/characters/environment.glb');

    expect(loadMock.mock.calls.map(([url]) => url)).toEqual([
      '/PROJECT-ZERO/assets/characters/alfa-yuuki.glb',
      '/PROJECT-ZERO/assets/characters/environment.glb',
    ]);
  });
});
