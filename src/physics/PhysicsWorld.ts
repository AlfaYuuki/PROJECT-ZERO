import RAPIER from '@dimforge/rapier3d-compat';
import { Vector3 } from 'three';
import { FIXED_TIMESTEP, PLAYER_CENTER_HEIGHT } from './constants';

export { FIXED_TIMESTEP, PLAYER_CENTER_HEIGHT } from './constants';

export interface CharacterPhysicsState {
  position: Vector3;
  grounded: boolean;
}

/** Rapier-backed static world and kinematic capsule character. */
export class PhysicsWorld {
  private readonly world: RAPIER.World;
  private readonly characterController: RAPIER.KinematicCharacterController;
  private readonly playerBody: RAPIER.RigidBody;
  private readonly playerCollider: RAPIER.Collider;
  private disposed = false;

  private constructor() {
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = FIXED_TIMESTEP;
    this.createStaticEnvironment();

    this.playerBody = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, PLAYER_CENTER_HEIGHT, 2.5),
    );
    this.playerCollider = this.world.createCollider(
      RAPIER.ColliderDesc.capsule(0.55, 0.35).setFriction(0),
      this.playerBody,
    );
    this.characterController = this.world.createCharacterController(0.025);
    this.characterController.setUp({ x: 0, y: 1, z: 0 });
    this.characterController.setMaxSlopeClimbAngle((35 * Math.PI) / 180);
    this.characterController.setMinSlopeSlideAngle((50 * Math.PI) / 180);
    this.characterController.enableAutostep(0.3, 0.18, false);
    this.characterController.enableSnapToGround(0.22);
  }

  static async create(): Promise<PhysicsWorld> {
    await RAPIER.init();
    return new PhysicsWorld();
  }

  moveCharacter(desiredTranslation: Vector3): CharacterPhysicsState {
    if (this.disposed) throw new Error('PhysicsWorld has already been disposed.');

    this.characterController.computeColliderMovement(this.playerCollider, {
      x: desiredTranslation.x,
      y: desiredTranslation.y,
      z: desiredTranslation.z,
    });
    const movement = this.characterController.computedMovement();
    const grounded = this.characterController.computedGrounded();
    const current = this.playerBody.translation();
    this.playerBody.setNextKinematicTranslation({
      x: current.x + movement.x,
      y: current.y + movement.y,
      z: current.z + movement.z,
    });
    this.world.step();

    const position = this.playerBody.translation();
    return { position: new Vector3(position.x, position.y, position.z), grounded };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.world.removeCharacterController(this.characterController);
    this.world.free();
  }

  private createStaticEnvironment(): void {
    const addCuboid = (x: number, y: number, z: number, hx: number, hy: number, hz: number): void => {
      const body = this.world.createRigidBody(
        RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z),
      );
      this.world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz), body);
    };

    // Ground matches the Three.js floor at y=0.
    addCuboid(0, -0.1, 0, 55, 0.1, 55);
    // Gate posts and lintel at the entrance to the path.
    addCuboid(-2.55, 2.1, -13, 0.22, 2.1, 0.22);
    addCuboid(2.55, 2.1, -13, 0.22, 2.1, 0.22);
    addCuboid(0, 4.15, -13, 2.65, 0.2, 0.22);
    // Coarse box colliders keep the character outside the decorative ruin meshes.
    addCuboid(-8, 1.75, -17, 0.95, 1.75, 0.95);
    addCuboid(8, 2.25, -20, 0.8, 2.25, 0.8);
    addCuboid(-12, 2.25, -7, 0.8, 2.25, 0.8);
    addCuboid(11, 1.75, -8, 0.95, 1.75, 0.95);
  }
}
