import { Clock, Group, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createGameCamera } from '../camera/createGameCamera';
import { InputManager } from '../input/InputManager';
import { SceneManager } from '../engine/SceneManager';
import { createRenderer } from '../engine/Renderer';
import { createDemoScene } from '../world/createDemoScene';
import { GameStatus } from '../ui/gameShell';

export class GameApplication {
  private renderer: WebGLRenderer | null = null;
  private camera: PerspectiveCamera | null = null;
  private controls: OrbitControls | null = null;
  private activeScene: Scene | null = null;
  private readonly scenes = new SceneManager();
  private readonly clock = new Clock();
  private readonly input = new InputManager();
  private player: Group | null = null;
  private disposed = false;
  private readonly resizeObserver: ResizeObserver;

  constructor(
    private readonly viewport: HTMLElement,
    private readonly setStatus: (status: GameStatus) => void,
  ) {
    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(viewport);
  }

  async start(): Promise<void> {
    this.setStatus({ kind: 'loading', message: 'Preparing the world…' });

    try {
      this.renderer = createRenderer();
      this.renderer.domElement.className = 'game-canvas';
      this.renderer.domElement.setAttribute('aria-label', 'Project Zero 3D game viewport');
      this.viewport.prepend(this.renderer.domElement);

      const world = createDemoScene();
      this.activeScene = world.scene;
      this.player = world.player;
      this.scenes.set(world.scene);
      this.camera = createGameCamera(this.viewport.clientWidth / Math.max(this.viewport.clientHeight, 1));
      this.controls = new OrbitControls(this.camera, this.renderer.domElement);
      this.controls.target.set(0, 1.25, -1);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.06;
      this.controls.minDistance = 4.5;
      this.controls.maxDistance = 18;
      this.controls.maxPolarAngle = Math.PI * 0.49;
      this.controls.update();

      this.resize();
      this.renderer.setAnimationLoop(this.render);
      this.setStatus({ kind: 'ready', message: 'The world is waiting.' });
    } catch (error) {
      this.dispose();
      throw error instanceof Error ? error : new Error('Three.js renderer initialization failed.');
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.resizeObserver.disconnect();
    this.renderer?.setAnimationLoop(null);
    this.controls?.dispose();
    this.input.dispose();
    this.disposeScene(this.activeScene);
    this.scenes.clear();
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
    this.renderer = null;
    this.camera = null;
    this.controls = null;
    this.activeScene = null;
    this.player = null;
  }

  private readonly render = (): void => {
    if (!this.renderer || !this.camera || !this.activeScene || !this.player || this.disposed) return;
    const delta = Math.min(this.clock.getDelta(), 0.05);
    const moveX = this.input.getAxis('KeyD', 'KeyA', 'ArrowRight', 'ArrowLeft');
    const moveZ = this.input.getAxis('KeyS', 'KeyW', 'ArrowDown', 'ArrowUp');
    if (moveX || moveZ) {
      const length = Math.hypot(moveX, moveZ);
      this.player.position.x += (moveX / length) * delta * 3.2;
      this.player.position.z += (moveZ / length) * delta * 3.2;
      this.player.position.x = Math.max(-18, Math.min(18, this.player.position.x));
      this.player.position.z = Math.max(-30, Math.min(12, this.player.position.z));
      this.player.rotation.y = Math.atan2(moveX, moveZ);
      if (this.controls) this.controls.target.lerp(this.player.position.clone().add(new Vector3(0, 1.2, 0)), 0.06);
    }
    this.controls?.update();
    this.renderer.render(this.activeScene, this.camera);
  };

  private readonly resize = (): void => {
    if (!this.renderer || !this.camera) return;
    const width = Math.max(this.viewport.clientWidth, 1);
    const height = Math.max(this.viewport.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
  };

  private disposeScene(scene: Scene | null): void {
    scene?.traverse((object) => {
      const renderable = object as typeof object & {
        geometry?: { dispose: () => void };
        material?: import('three').Material | import('three').Material[];
      };
      renderable.geometry?.dispose();
      const materials = Array.isArray(renderable.material) ? renderable.material : [renderable.material];
      for (const material of materials) {
        if (!material) continue;
        for (const value of Object.values(material)) {
          if (value && typeof value === 'object' && 'isTexture' in value && value.isTexture) {
            (value as { dispose: () => void }).dispose();
          }
        }
        material.dispose();
      }
    });
    scene?.clear();
  }
}
