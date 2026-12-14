import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { approach, cameraRelativeDirection, dampingAlpha } from '../src/gameplay/movementMath';

describe('movementMath', () => {
  it('normalizes diagonal movement without changing the forward basis', () => {
    const direction = cameraRelativeDirection(1, 1, new Vector3(0, 0, -1));
    expect(direction.length()).toBeCloseTo(1);
    expect(direction.x).toBeCloseTo(Math.SQRT1_2);
    expect(direction.z).toBeCloseTo(-Math.SQRT1_2);
  });

  it('rotates movement with the camera-facing direction', () => {
    const direction = cameraRelativeDirection(0, 1, new Vector3(1, 0, 0));
    expect(direction.x).toBeCloseTo(1);
    expect(direction.z).toBeCloseTo(0);
  });

  it('approaches a target without overshooting and returns a time-scaled damping factor', () => {
    expect(approach(2, 4, 1)).toBe(3);
    expect(approach(3.5, 4, 1)).toBe(4);
    expect(dampingAlpha(0, 1)).toBe(0);
    expect(dampingAlpha(12, 1 / 60)).toBeGreaterThan(0);
    expect(dampingAlpha(12, 1 / 60)).toBeLessThan(1);
  });
});
