import { AnimationAction, AnimationClip, AnimationMixer, LoopOnce, LoopRepeat, Object3D } from 'three';
import type { CharacterAnimationState } from '../gameplay/CharacterMotionController';

const TRANSITION_SECONDS = 0.16;

/** Plays authored character clips while leaving all movement to the game controller. */
export class CharacterAnimator {
  private readonly mixer: AnimationMixer;
  private readonly actions = new Map<string, AnimationAction>();
  private currentAction: AnimationAction | null = null;
  private currentState: string | null = null;
  private disposed = false;

  constructor(root: Object3D, clips: AnimationClip[]) {
    this.mixer = new AnimationMixer(root);
    for (const clip of clips) {
      const name = clip.name.toLowerCase().replace(/^alfa\s*[|:-]\s*/, '').trim();
      if (name === 'idle' || name === 'walk' || name === 'run' || name === 'jump') {
        this.actions.set(name, this.mixer.clipAction(clip));
      }
    }
    const missing = ['idle', 'walk', 'run', 'jump'].filter((name) => !this.actions.has(name));
    if (missing.length > 0) {
      this.mixer.stopAllAction();
      throw new Error(`Alfa character asset is missing animation clips: ${missing.join(', ')}`);
    }
    for (const [state, action] of this.actions) {
      if (state === 'jump') {
        action.setLoop(LoopOnce, 1);
        action.clampWhenFinished = true;
      } else {
        action.setLoop(LoopRepeat, Infinity);
      }
    }
    this.setState('idle');
  }

  setState(state: CharacterAnimationState): void {
    if (this.disposed) return;
    const clipState = state === 'fall' ? 'jump' : state;
    if (clipState === this.currentState) return;
    const next = this.actions.get(clipState);
    if (!next) return;
    next.reset().play();
    if (this.currentAction) next.crossFadeFrom(this.currentAction, TRANSITION_SECONDS, false);
    this.currentAction = next;
    this.currentState = clipState;
  }

  update(deltaSeconds: number): void {
    if (!this.disposed) this.mixer.update(Math.min(Math.max(deltaSeconds, 0), 0.1));
  }

  get activeClipName(): string | null {
    return this.currentAction?.getClip().name ?? null;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.mixer.getRoot());
    this.actions.clear();
  }
}
