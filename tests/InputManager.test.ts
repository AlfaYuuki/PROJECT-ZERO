import { describe, expect, it } from 'vitest';
import { InputManager } from '../src/input/InputManager';

class UiEventTarget extends EventTarget {
  closest(): UiEventTarget {
    return this;
  }
}

function dispatchKey(target: EventTarget, type: 'keydown' | 'keyup', code: string, repeat = false): Event {
  const event = new Event(type, { cancelable: true });
  Object.defineProperties(event, {
    code: { value: code },
    repeat: { value: repeat },
  });
  target.dispatchEvent(event);
  return event;
}

describe('InputManager', () => {
  it('tracks WASD and arrow input and consumes jump once', () => {
    const target = new EventTarget();
    const input = new InputManager(target);
    dispatchKey(target, 'keydown', 'KeyW');
    dispatchKey(target, 'keydown', 'ArrowRight');
    dispatchKey(target, 'keydown', 'Space');
    expect(input.read()).toEqual({ moveX: 1, moveY: 1, jumpPressed: true });
    expect(input.read()).toEqual({ moveX: 1, moveY: 1, jumpPressed: false });
    dispatchKey(target, 'keyup', 'KeyW');
    expect(input.read().moveY).toBe(0);
    input.dispose();
  });

  it('clears held input on blur and ignores keyboard input focused on UI', () => {
    const target = new EventTarget();
    const input = new InputManager(target);
    dispatchKey(target, 'keydown', 'KeyA');
    target.dispatchEvent(new Event('blur'));
    expect(input.read().moveX).toBe(0);
    input.dispose();

    const uiTarget = new UiEventTarget();
    const uiInput = new InputManager(uiTarget);
    const event = dispatchKey(uiTarget, 'keydown', 'Space');
    expect(event.defaultPrevented).toBe(false);
    expect(uiInput.read()).toEqual({ moveX: 0, moveY: 0, jumpPressed: false });
    uiInput.dispose();
  });
});
