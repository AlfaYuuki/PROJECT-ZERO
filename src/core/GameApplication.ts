import { Group, PerspectiveCamera, Scene, Timer, WebGLRenderer } from 'three';
import { AssetManager } from '../assets/AssetManager';
import { createGameCamera } from '../camera/createGameCamera';
import { ThirdPersonCamera } from '../camera/ThirdPersonCamera';
import { CharacterAnimator } from '../characters/CharacterAnimator';
import { CharacterMotionController } from '../gameplay/CharacterMotionController';
import { InputManager } from '../input/InputManager';
import { SceneManager } from '../engine/SceneManager';
import { createRenderer } from '../engine/Renderer';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import { FIXED_TIMESTEP, PLAYER_CENTER_HEIGHT } from '../physics/constants';
import { createDemoScene } from '../world/createDemoScene';
import { GameStatus } from '../ui/gameShell';

export class GameApplication {
  private renderer: WebGLRenderer | null = null;
  private camera: PerspectiveCamera | null = null;
  private followCamera: ThirdPersonCamera | null = null;
  private physics: PhysicsWorld | null = null;
  private activeScene: Scene | null = null;
  private readonly scenes = new SceneManager();
  private readonly timer = new Timer();
  private readonly input: InputManager;
  private readonly assets = new AssetManager();
  private readonly motion = new CharacterMotionController();
  private animator: CharacterAnimator | null = null;
  private player: Group | null = null;
  private accumulator = 0;
  private disposed = false;
  private readonly resizeObserver: ResizeObserver;

  constructor(
    private readonly viewport: HTMLElement,
    private readonly setStatus: (status: GameStatus) => void,
  ) {
    this.input = new InputManager(window, document);
    this.timer.connect(document);
    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(viewport);
  }

  async start(): Promise<void> {
    this.setStatus({ kind: 'loading', message: 'Preparing the world...' });

    try {
      const { PhysicsWorld: PhysicsWorldModule } = await import('../physics/PhysicsWorld');
      this.physics = await PhysicsWorldModule.create();
      this.renderer = createRenderer();
      this.renderer.domElement.className = 'game-canvas';
      this.renderer.domElement.setAttribute('aria-label', 'Project Zero 3D game viewport');
      this.renderer.domElement.tabIndex = 0;
      this.viewport.prepend(this.renderer.domElement);

      const world = createDemoScene();
      this.activeScene = world.scene;
      this.player = world.player;
      const character = await this.assets.loadModel('characters/alfa-yuuki.glb');
      if (this.disposed) return;
      this.renderer.domElement.dataset.characterLoaded = 'true';
      this.renderer.domElement.dataset.characterAnimations = character.animations.map((clip) => clip.name).join(',');
      const characterRoot = character.scene;
      characterRoot.name = 'Alfa Yuuki animated visual';
      this.player.add(characterRoot);
      this.animator = new CharacterAnimator(characterRoot, character.animations);
      this.scenes.set(world.scene);
      this.camera = createGameCamera(this.viewport.clientWidth / Math.max(this.viewport.clientHeight, 1));
      this.followCamera = new ThirdPersonCamera(this.camera, this.renderer.domElement, world.scene, world.player);
      this.followCamera.update(world.player.position, 1);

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
    this.followCamera?.dispose();
    this.animator?.dispose();
    this.animator = null;
    this.input.dispose();
    this.timer.dispose();
    this.physics?.dispose();
    this.disposeScene(this.activeScene);
    this.scenes.clear();
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
    this.renderer = null;
    this.camera = null;
    this.followCamera = null;
    this.physics = null;
    this.activeScene = null;
    this.player = null;
  }

  private readonly render = (): void => {
    if (!this.renderer || !this.camera || !this.activeScene || !this.player || !this.physics || !this.followCamera || this.disposed) return;
    this.timer.update();
    const delta = Math.min(this.timer.getDelta(), 0.1);
    this.accumulator += delta;

    while (this.accumulator >= FIXED_TIMESTEP) {
      const input = this.input.read();
      const movement = this.motion.update(input, this.followCamera.getForward(), FIXED_TIMESTEP);
      const state = this.physics.moveCharacter(movement);
      this.motion.setGrounded(state.grounded);
      this.animator?.setState(this.motion.animationState);
      this.player.position.set(
        state.position.x,
        state.position.y - PLAYER_CENTER_HEIGHT,
        state.position.z,
      );
      const facing = this.motion.facingDirection;
      if (facing.lengthSq() > 1e-8) this.player.rotation.y = Math.atan2(facing.x, facing.z);
      this.renderer.domElement.dataset.characterState = this.motion.animationState;
      this.renderer.domElement.dataset.characterAnimation = this.animator?.activeClipName ?? '';
      this.accumulator -= FIXED_TIMESTEP;
    }

    this.followCamera.update(this.player.position, delta);
    this.animator?.update(delta);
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
