import { Camera, Object3D, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three';
import { dampingAlpha } from '../gameplay/movementMath';

export interface ThirdPersonCameraConfig {
  sensitivity: number;
  damping: number;
  zoomSpeed: number;
  minDistance: number;
  maxDistance: number;
  obstructionPadding: number;
  minObstructionDistance: number;
  minPitch: number;
  maxPitch: number;
}

const DEFAULT_CONFIG: ThirdPersonCameraConfig = {
  sensitivity: 0.0045,
  damping: 12,
  zoomSpeed: 0.008,
  minDistance: 3.2,
  maxDistance: 12,
  obstructionPadding: 0.35,
  minObstructionDistance: 0.75,
  minPitch: -0.12,
  maxPitch: 0.82,
};

/** Drag-orbit follow camera with damped motion, zoom limits, and obstruction raycasts. */
export class ThirdPersonCamera {
  private readonly raycaster = new Raycaster();
  private readonly target = new Vector3();
  private readonly desiredPosition = new Vector3();
  private readonly direction = new Vector3();
  private yaw = 0.18;
  private pitch = 0.2;
  private distance = 7.5;
  private draggingPointer: number | null = null;

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 || this.draggingPointer !== null) return;
    this.draggingPointer = event.pointerId;
    this.canvas.setPointerCapture(event.pointerId);
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.draggingPointer) return;
    this.yaw -= event.movementX * this.config.sensitivity;
    this.pitch = Math.max(this.config.minPitch, Math.min(this.config.maxPitch, this.pitch - event.movementY * this.config.sensitivity));
  };

  private readonly onPointerEnd = (event: PointerEvent): void => {
    if (event.pointerId === this.draggingPointer) this.draggingPointer = null;
  };

  private readonly onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    this.distance = Math.max(
      this.config.minDistance,
      Math.min(this.config.maxDistance, this.distance + event.deltaY * this.config.zoomSpeed),
    );
  };

  constructor(
    private readonly camera: PerspectiveCamera,
    private readonly canvas: HTMLCanvasElement,
    private readonly scene: Scene,
    private readonly ignoredObject: Object3D,
    private readonly config: ThirdPersonCameraConfig = DEFAULT_CONFIG,
  ) {
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerEnd);
    canvas.addEventListener('pointercancel', this.onPointerEnd);
    canvas.addEventListener('lostpointercapture', this.onPointerEnd);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    canvas.style.touchAction = 'none';
  }

  update(followPosition: Vector3, deltaSeconds: number): void {
    this.target.set(followPosition.x, followPosition.y + 1.25, followPosition.z);
    const horizontal = Math.cos(this.pitch) * this.distance;
    this.desiredPosition.set(
      this.target.x + Math.sin(this.yaw) * horizontal,
      this.target.y + Math.sin(this.pitch) * this.distance,
      this.target.z + Math.cos(this.yaw) * horizontal,
    );

    this.direction.copy(this.desiredPosition).sub(this.target);
    const desiredDistance = this.direction.length();
    this.direction.normalize();
    this.raycaster.set(this.target, this.direction);
    this.raycaster.near = 0.1;
    this.raycaster.far = desiredDistance;

    const blockedDistance = this.raycaster.intersectObjects(this.scene.children, true)
      .find((hit) => !this.isIgnored(hit.object))?.distance;
    if (blockedDistance !== undefined) {
      this.desiredPosition.copy(this.target).addScaledVector(
        this.direction,
        Math.max(this.config.minObstructionDistance, blockedDistance - this.config.obstructionPadding),
      );
    }

    const alpha = dampingAlpha(this.config.damping, deltaSeconds);
    this.camera.position.lerp(this.desiredPosition, alpha);
    this.camera.lookAt(this.target);
  }

  getForward(target = new Vector3()): Vector3 {
    return this.camera.getWorldDirection(target).setY(0).normalize();
  }

  dispose(): void {
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerEnd);
    this.canvas.removeEventListener('pointercancel', this.onPointerEnd);
    this.canvas.removeEventListener('lostpointercapture', this.onPointerEnd);
    this.canvas.removeEventListener('wheel', this.onWheel);
    if (this.draggingPointer !== null && this.canvas.hasPointerCapture(this.draggingPointer)) {
      this.canvas.releasePointerCapture(this.draggingPointer);
    }
    this.draggingPointer = null;
  }

  private isIgnored(object: Object3D): boolean {
    let current: Object3D | null = object;
    while (current) {
      if (current === this.ignoredObject) return true;
      current = current.parent;
    }
    return false;
  }
}
