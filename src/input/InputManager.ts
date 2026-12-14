const MOVEMENT_CODES = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Space',
]);

export interface PlayerInput {
  moveX: number;
  moveY: number;
  jumpPressed: boolean;
}

/** Tracks game input and releases held keys whenever browser focus is lost. */
export class InputManager {
  private readonly pressed = new Set<string>();
  private jumpQueued = false;

  private readonly onKeyDown = (event: Event): void => {
    const key = event as KeyboardEvent;
    if (!MOVEMENT_CODES.has(key.code) || this.isUiTarget(key.target)) return;
    key.preventDefault();
    if (key.code === 'Space' && !key.repeat) this.jumpQueued = true;
    this.pressed.add(key.code);
  };

  private readonly onKeyUp = (event: Event): void => {
    this.pressed.delete((event as KeyboardEvent).code);
  };

  private readonly onVisibilityChange = (): void => {
    if (this.visibilityTarget?.hidden) this.clear();
  };

  constructor(
    private readonly target: EventTarget,
    private readonly visibilityTarget?: Document,
  ) {
    target.addEventListener('keydown', this.onKeyDown);
    target.addEventListener('keyup', this.onKeyUp);
    target.addEventListener('blur', this.clear);
    visibilityTarget?.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  read(): PlayerInput {
    const moveX = Number(this.pressed.has('KeyD') || this.pressed.has('ArrowRight')) -
      Number(this.pressed.has('KeyA') || this.pressed.has('ArrowLeft'));
    const moveY = Number(this.pressed.has('KeyW') || this.pressed.has('ArrowUp')) -
      Number(this.pressed.has('KeyS') || this.pressed.has('ArrowDown'));
    const input = { moveX, moveY, jumpPressed: this.jumpQueued };
    this.jumpQueued = false;
    return input;
  }

  dispose(): void {
    this.target.removeEventListener('keydown', this.onKeyDown);
    this.target.removeEventListener('keyup', this.onKeyUp);
    this.target.removeEventListener('blur', this.clear);
    this.visibilityTarget?.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.clear();
  }

  private isUiTarget(target: EventTarget | null): boolean {
    if (!target || typeof target !== 'object' || !('closest' in target)) return false;
    return Boolean((target as Element).closest('input, textarea, select, button, [contenteditable="true"], [role="textbox"]'));
  }

  private readonly clear = (): void => {
    this.pressed.clear();
    this.jumpQueued = false;
  };
}
