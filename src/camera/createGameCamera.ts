import { PerspectiveCamera } from 'three';

export function createGameCamera(aspect: number): PerspectiveCamera {
  const camera = new PerspectiveCamera(42, aspect, 0.1, 180);
  camera.position.set(7.5, 5.2, 9.5);
  camera.lookAt(0, 1.2, 0);
  return camera;
}
