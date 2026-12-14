import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { SceneManager } from '../src/engine/SceneManager';

describe('SceneManager', () => {
  it('starts without an active scene', () => {
    expect(new SceneManager().current).toBeNull();
  });

  it('tracks the active scene and clears it during shutdown', () => {
    const manager = new SceneManager();
    const scene = new Scene();
    manager.set(scene);
    expect(manager.current).toBe(scene);
    manager.clear();
    expect(manager.current).toBeNull();
  });
});
