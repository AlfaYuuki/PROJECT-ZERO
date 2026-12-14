import { afterAll, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';

describe('PhysicsWorld', () => {
  let physics: PhysicsWorld | undefined;

  afterAll(() => physics?.dispose());

  it('keeps the capsule grounded and prevents it crossing the demo gate post', async () => {
    physics = await PhysicsWorld.create();
    let state = physics.moveCharacter(new Vector3(0, -0.01, 0));
    for (let frame = 0; frame < 120; frame += 1) {
      state = physics.moveCharacter(new Vector3(0, -0.01, 0));
    }
    expect(state.grounded).toBe(true);
    expect(state.position.y).toBeGreaterThanOrEqual(0.89);

    for (let frame = 0; frame < 200; frame += 1) {
      state = physics.moveCharacter(new Vector3(0, 0, -0.08));
    }
    expect(state.position.z).toBeLessThan(-13);

    state = physics.moveCharacter(new Vector3(0, 0, 0.5));
    for (let frame = 0; frame < 80; frame += 1) {
      state = physics.moveCharacter(new Vector3(0.08, 0, 0));
    }
    expect(state.position.x).toBeLessThan(2.3);

    for (let frame = 0; frame < 100 && state.position.z < -8; frame += 1) {
      state = physics.moveCharacter(new Vector3(0, 0, 0.08));
    }
    expect(state.position.z).toBeGreaterThan(-8.2);

    for (let frame = 0; frame < 120; frame += 1) {
      state = physics.moveCharacter(new Vector3(0.08, 0, 0));
    }
    expect(state.position.x).toBeLessThan(10);
  });
});
