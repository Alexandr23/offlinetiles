import { describe, expect, it } from 'vitest';
import { settlesOpen } from './MobileSheet';

// shift: 0 = open, travel = minimized. velocity: px/ms, positive downwards.
describe('settlesOpen', () => {
  const travel = 150;

  it('snaps back after a short, slow drag', () => {
    expect(settlesOpen(30, travel, 0, 0)).toBe(true);
    expect(settlesOpen(travel - 30, travel, travel, 0)).toBe(false);
  });

  it('switches state once the drag covers enough of the travel', () => {
    expect(settlesOpen(60, travel, 0, 0)).toBe(false);
    expect(settlesOpen(travel - 60, travel, travel, 0)).toBe(true);
  });

  it('lets a short fling switch state', () => {
    expect(settlesOpen(20, travel, 0, 0.6)).toBe(false);
    expect(settlesOpen(travel - 20, travel, travel, -0.6)).toBe(true);
  });

  it('stays put when the finger flicks back before lifting', () => {
    expect(settlesOpen(70, travel, 0, -0.6)).toBe(true);
    expect(settlesOpen(travel - 70, travel, travel, 0.6)).toBe(false);
  });

  it('does not ask for a longer swipe on a tall sheet', () => {
    const tall = 400;
    expect(settlesOpen(70, tall, 0, 0)).toBe(false);
    expect(settlesOpen(tall - 70, tall, tall, 0)).toBe(true);
    expect(settlesOpen(40, tall, 0, 0)).toBe(true);
  });
});
