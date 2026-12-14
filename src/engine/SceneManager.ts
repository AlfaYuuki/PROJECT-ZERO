import { Scene } from 'three';

/** Owns the active scene and makes scene transitions explicit. */
export class SceneManager {
  private activeScene: Scene | null = null;

  get current(): Scene | null {
    return this.activeScene;
  }

  set(scene: Scene): void {
    this.activeScene = scene;
  }

  clear(): void {
    this.activeScene = null;
  }
}
