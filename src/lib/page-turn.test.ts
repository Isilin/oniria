import { describe, expect, it } from 'vite-plus/test';
import { curlAt, curlRadius, pageTurnCss, pageTurnFrames } from './page-turn';

const leaf = { left: 16, right: 1396, top: 16, bottom: 2400 };
const points = (shape: string) => shape.split(',').length;

describe('page turn', () => {
  it('starts flat, with nothing folded over', () => {
    for (const v of [0, 0.5, 1]) {
      const { edge, free, freeLift } = curlAt(leaf, 0, v);
      expect(edge).toBeCloseTo(leaf.right);
      expect(free).toBeCloseTo(leaf.right);
      expect(freeLift).toBeCloseTo(0);
    }
  });

  it('ends with the whole leaf off the screen', () => {
    for (const v of [0, 0.5, 1]) {
      const { edge, free } = curlAt(leaf, 1, v);
      expect(edge).toBeLessThan(0);
      expect(free).toBeLessThan(edge);
    }
  });

  it('bends: the bottom leads, and the fold is not a straight line', () => {
    const [top, middle, bottom] = [0, 0.5, 1].map(
      (v) => curlAt(leaf, 0.3, v).edge,
    );
    expect(bottom).toBeLessThan(middle);
    expect(middle).toBeLessThan(top);
    expect(Math.abs((top + bottom) / 2 - middle)).toBeGreaterThan(5);
  });

  it('curls tighter on a narrow leaf', () => {
    expect(curlRadius({ ...leaf, left: 0, right: 360 })).toBeLessThan(
      curlRadius(leaf),
    );
  });

  it('keeps the same number of points, so that frames blend', () => {
    const frames = pageTurnFrames(leaf, 900);
    expect(new Set(frames.map((f) => points(f.front))).size).toBe(1);
    expect(new Set(frames.map((f) => points(f.back))).size).toBe(1);
    expect(pageTurnCss(leaf, 900)).not.toContain('NaN');
  });
});
