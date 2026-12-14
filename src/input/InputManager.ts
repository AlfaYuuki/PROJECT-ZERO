/** Tracks the small set of movement keys used by the prototype. */
export class InputManager {
  private readonly pressed = new Set<string>();
  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      this.pressed.add(event.code);
    }
  };
  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.pressed.delete(event.code);
  };

  constructor(private readonly target: Window = window) {
    target.addEventListener('keydown', this.onKeyDown);
    target.addEventListener('keyup', this.onKeyUp);
    target.addEventListener('blur', this.clear);
  }

  getAxis(positive: string, negative: string, positiveArrow: string, negativeArrow: string): number {
    return Number(this.pressed.has(positive) || this.pressed.has(positiveArrow)) -
      Number(this.pressed.has(negative) || this.pressed.has(negativeArrow));
  }

  dispose(): void {
    this.target.removeEventListener('keydown', this.onKeyDown);
    this.target.removeEventListener('keyup', this.onKeyUp);
    this.target.removeEventListener('blur', this.clear);
    this.clear();
  }

  private readonly clear = (): void => this.pressed.clear();
}
