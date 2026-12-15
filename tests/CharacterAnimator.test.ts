import { describe, expect, it } from 'vitest';
import { AnimationClip, Group, NumberKeyframeTrack } from 'three';
import { CharacterAnimator } from '../src/characters/CharacterAnimator';

function clips(): AnimationClip[] {
  return ['Idle', 'Walk', 'Run', 'Jump'].map((name) => new AnimationClip(
    `Alfa | ${name}`,
    0.5,
    [new NumberKeyframeTrack('.position[y]', [0, 0.5], [0, name === 'Jump' ? 0.1 : 0.01])],
  ));
}

describe('CharacterAnimator', () => {
  it('crossfades controller states onto the supplied visual root', () => {
    const root = new Group();
    const animator = new CharacterAnimator(root, clips());
    animator.setState('walk');
    animator.update(0.1);
    animator.setState('run');
    animator.update(0.1);
    animator.setState('jump');
    animator.update(0.1);
    animator.setState('fall');
    animator.update(0.1);
    expect(root.position.y).toBeGreaterThan(0);
    animator.dispose();
    animator.dispose();
  });

  it('plays jump once and retains its authored final pose while airborne', () => {
    const root = new Group();
    const animator = new CharacterAnimator(root, clips());
    animator.setState('jump');
    for (let frame = 0; frame < 7; frame += 1) animator.update(0.1);
    expect(root.position.y).toBeCloseTo(0.1, 3);
    animator.setState('fall');
    animator.update(0.1);
    expect(root.position.y).toBeCloseTo(0.1, 3);
    animator.dispose();
  });

  it('rejects an asset missing required locomotion clips', () => {
    expect(() => new CharacterAnimator(new Group(), clips().slice(0, 2))).toThrow(/run, jump/);
  });
});
