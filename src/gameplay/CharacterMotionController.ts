import { Vector3 } from 'three';
import type { PlayerInput } from '../input/InputManager';
import { approach, cameraRelativeDirection } from './movementMath';

export interface CharacterMotionConfig {
  moveSpeed: number;
  acceleration: number;
  deceleration: number;
  gravity: number;
  jumpSpeed: number;
  terminalVelocity: number;
}

const DEFAULT_CONFIG: CharacterMotionConfig = {
  moveSpeed: 5.2,
  acceleration: 20,
  deceleration: 26,
  gravity: 20,
  jumpSpeed: 7.2,
  terminalVelocity: 32,
};

export type CharacterAnimationState = 'idle' | 'walk' | 'run' | 'jump' | 'fall';

export interface CharacterAnimationDriver {
  setState(state: CharacterAnimationState): void;
}

/** Game-side velocity and jump state, deliberately independent of rendering and physics. */
export class CharacterMotionController {
  readonly horizontalVelocity = new Vector3();
  private verticalVelocity = 0;
  private grounded = false;
  private readonly direction = new Vector3();

  constructor(private readonly config: CharacterMotionConfig = DEFAULT_CONFIG) {}

  update(input: PlayerInput, cameraForward: Vector3, deltaSeconds: number): Vector3 {
    const dt = Math.min(Math.max(deltaSeconds, 0), 0.1);
    this.direction.copy(cameraRelativeDirection(input.moveX, input.moveY, cameraForward));
    const moving = this.direction.lengthSq() > 1e-8;
    const desiredX = moving ? this.direction.x * this.config.moveSpeed : 0;
    const desiredZ = moving ? this.direction.z * this.config.moveSpeed : 0;
    const rate = moving ? this.config.acceleration : this.config.deceleration;
    this.horizontalVelocity.x = approach(this.horizontalVelocity.x, desiredX, rate * dt);
    this.horizontalVelocity.z = approach(this.horizontalVelocity.z, desiredZ, rate * dt);

    if (input.jumpPressed && this.grounded) {
      this.verticalVelocity = this.config.jumpSpeed;
      this.grounded = false;
    } else if (!this.grounded) {
      this.verticalVelocity = Math.max(
        this.verticalVelocity - this.config.gravity * dt,
        -this.config.terminalVelocity,
      );
    } else {
      this.verticalVelocity = 0;
    }

    return new Vector3(
      this.horizontalVelocity.x * dt,
      this.verticalVelocity * dt,
      this.horizontalVelocity.z * dt,
    );
  }

  setGrounded(grounded: boolean): void {
    this.grounded = grounded;
    if (grounded && this.verticalVelocity < 0) this.verticalVelocity = 0;
  }

  get isGrounded(): boolean {
    return this.grounded;
  }

  get animationState(): CharacterAnimationState {
    if (!this.grounded) return this.verticalVelocity > 0 ? 'jump' : 'fall';
    const speed = this.horizontalVelocity.length();
    if (speed > 4.2) return 'run';
    return speed > 0.2 ? 'walk' : 'idle';
  }

  get facingDirection(): Vector3 {
    return this.direction.clone();
  }
}
