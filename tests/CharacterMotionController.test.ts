import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { CharacterMotionController } from '../src/gameplay/CharacterMotionController';

const cameraForward = new Vector3(0, 0, -1);

describe('CharacterMotionController', () => {
  it('accelerates toward the requested direction and decelerates after release', () => {
    const controller = new CharacterMotionController();
    const input = { moveX: 0, moveY: 1, jumpPressed: false };
    for (let frame = 0; frame < 30; frame += 1) controller.update(input, cameraForward, 1 / 60);
    const atSpeed = controller.horizontalVelocity.length();
    expect(atSpeed).toBeCloseTo(5.2, 1);

    for (let frame = 0; frame < 6; frame += 1) {
      controller.update({ moveX: 0, moveY: 0, jumpPressed: false }, cameraForward, 1 / 60);
    }
    expect(controller.horizontalVelocity.length()).toBeLessThan(atSpeed);
  });

  it('jumps only while grounded and exposes a matching animation state', () => {
    const controller = new CharacterMotionController();
    controller.setGrounded(true);
    const jump = controller.update({ moveX: 0, moveY: 0, jumpPressed: true }, cameraForward, 1 / 60);
    expect(jump.y).toBeGreaterThan(0);
    expect(controller.animationState).toBe('jump');

    const falling = controller.update({ moveX: 0, moveY: 0, jumpPressed: true }, cameraForward, 1 / 60);
    expect(falling.y).toBeGreaterThan(0);
    let afterApex = falling;
    for (let frame = 0; frame < 30; frame += 1) {
      afterApex = controller.update({ moveX: 0, moveY: 0, jumpPressed: false }, cameraForward, 1 / 60);
    }
    expect(afterApex.y).toBeLessThan(0);
    expect(controller.animationState).toBe('fall');
    controller.setGrounded(true);
    expect(controller.animationState).toBe('idle');
  });

  it('produces consistent acceleration across equivalent fixed-step durations', () => {
    const one = new CharacterMotionController();
    const two = new CharacterMotionController();
    const input = { moveX: 1, moveY: 0, jumpPressed: false };
    for (let frame = 0; frame < 30; frame += 1) one.update(input, cameraForward, 1 / 60);
    for (let frame = 0; frame < 60; frame += 1) two.update(input, cameraForward, 1 / 120);
    expect(two.horizontalVelocity.x).toBeCloseTo(one.horizontalVelocity.x, 4);
  });

  it('distinguishes walking from the controller maximum-speed run state', () => {
    const controller = new CharacterMotionController();
    controller.setGrounded(true);
    expect(controller.animationState).toBe('idle');
    controller.update({ moveX: 0, moveY: 1, jumpPressed: false }, cameraForward, 0.1);
    expect(controller.animationState).toBe('walk');
    for (let frame = 0; frame < 5; frame += 1) {
      controller.update({ moveX: 0, moveY: 1, jumpPressed: false }, cameraForward, 0.1);
    }
    expect(controller.animationState).toBe('run');
  });
});
