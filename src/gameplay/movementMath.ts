import { Vector3 } from 'three';

/** Convert input axes into normalized world movement relative to camera facing. */
export function cameraRelativeDirection(moveX: number, moveY: number, cameraForward: Vector3): Vector3 {
  const forward = new Vector3(cameraForward.x, 0, cameraForward.z);
  if (forward.lengthSq() < 1e-8) forward.set(0, 0, -1);
  else forward.normalize();

  const right = new Vector3(-forward.z, 0, forward.x);
  const direction = right.multiplyScalar(moveX).addScaledVector(forward, moveY);
  if (direction.lengthSq() > 1) direction.normalize();
  return direction;
}

export function approach(current: number, target: number, maxDelta: number): number {
  if (current < target) return Math.min(current + maxDelta, target);
  return Math.max(current - maxDelta, target);
}

export function dampingAlpha(rate: number, deltaSeconds: number): number {
  return 1 - Math.exp(-Math.max(0, rate) * Math.max(0, deltaSeconds));
}
