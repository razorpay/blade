import { getDonutGradientStops, getDonutSlice } from '../donutShape';

const ring = { cx: 100, cy: 100, innerRadius: 60, outerRadius: 90, gap: 4, cornerRadius: 4 };

/** The numbers in a path, in order. */
const numbersIn = (path: string): number[] =>
  (path.match(/-?\d+(\.\d+)?(e-?\d+)?/g) ?? []).map(Number);

/** The distance of a point from the line through the centre at `angle` (recharts degrees). */
const distanceFromLine = (x: number, y: number, angle: number): number => {
  const a = (angle * Math.PI) / 180;
  // The line's direction on screen is (cos a, −sin a).
  return Math.abs((x - ring.cx) * -Math.sin(a) - (y - ring.cy) * Math.cos(a));
};

describe('donutShape', () => {
  it('should inset a slice by the corner radius from the hole and the edge', () => {
    const { d: path } = getDonutSlice({ ...ring, startAngle: 90, endAngle: 0 });
    // Outer arc at 90 − 4, inner arc at 60 + 4: the 8px stroke brings both back to the ring.
    expect(path).toContain('A 86 86 0 0 1');
    expect(path).toContain('A 64 64 0 0 0');
  });

  it('should keep the gap even from the hole to the edge', () => {
    // A slice from 12 o'clock to 3 o'clock. Its first point is on the outer arc, by its start
    // edge; its last point is on the inner arc, by the same edge.
    const { d: path } = getDonutSlice({ ...ring, startAngle: 90, endAngle: 0 });
    const [mx, my] = numbersIn(path);
    const lastArc = path.slice(path.lastIndexOf('A'));
    const [, , , , , ix, iy] = numbersIn(lastArc);
    // Both sit gap / 2 + corner = 6px from the boundary line, so after the 4px stroke the gap to
    // the next slice is 4px at the edge and at the hole.
    expect(distanceFromLine(mx, my, 90)).toBeCloseTo(6, 5);
    expect(distanceFromLine(ix, iy, 90)).toBeCloseTo(6, 5);
  });

  it('should keep thin slices inside their own share of the ring', () => {
    // A slice's path sits half its stroke inside the slice, so the painted slice never crosses its
    // boundary lines.
    [4, 2, 1, 0.36].forEach((span) => {
      const { d, strokeWidth } = getDonutSlice({ ...ring, startAngle: 90, endAngle: 90 - span });
      const [startX, startY] = numbersIn(d);
      const [, , , , , endX, endY] = numbersIn(d.slice(d.indexOf('A')));
      const [, , , , , innerX, innerY] = numbersIn(d.slice(d.lastIndexOf('A')));
      expect(strokeWidth).toBeGreaterThan(0);
      expect(distanceFromLine(startX, startY, 90)).toBeGreaterThan(strokeWidth / 2);
      expect(distanceFromLine(endX, endY, 90 - span)).toBeGreaterThan(strokeWidth / 2);
      expect(distanceFromLine(innerX, innerY, 90)).toBeGreaterThan(strokeWidth / 2);
    });
  });

  it('should draw thin slices in proportion, up to the full gap and corners', () => {
    const strokeWidthOf = (span: number): number =>
      getDonutSlice({ ...ring, startAngle: 90, endAngle: 90 - span }).strokeWidth;
    expect(strokeWidthOf(2) / strokeWidthOf(1)).toBeCloseTo(2, 1);
    expect(strokeWidthOf(4)).toBeGreaterThan(strokeWidthOf(2));
    // 12px at the hole (the 4px gap and two 4px corners) is about 11° of this ring.
    expect(strokeWidthOf(10)).toBeLessThan(8);
    expect(strokeWidthOf(12)).toBe(8);
  });

  it('should draw a whole-circle slice as a full ring and an empty slice as nothing', () => {
    const { d: fullRing } = getDonutSlice({ ...ring, startAngle: 450, endAngle: 90 });
    expect(fullRing.match(/M /g)).toHaveLength(2);
    expect(getDonutSlice({ ...ring, startAngle: 90, endAngle: 90 }).d).toBe('');
  });

  it('should put the light end of the gradient at the hole, in the colour’s subtle step', () => {
    expect(
      getDonutGradientStops({
        innerRadius: 60,
        outerRadius: 90,
        colorToken: 'data.background.categorical.blue.intense',
      }),
    ).toEqual([
      { offset: 60 / 90, colorToken: 'data.background.categorical.blue.subtle' },
      { offset: 1, colorToken: 'data.background.categorical.blue.intense' },
    ]);
    // A sequential colour has no subtle step: the slice stays flat.
    expect(
      getDonutGradientStops({
        innerRadius: 60,
        outerRadius: 90,
        colorToken: 'data.background.sequential.red.500',
      }).map((stop) => stop.colorToken),
    ).toEqual(['data.background.sequential.red.500', 'data.background.sequential.red.500']);
  });

  it('should never run a light colour backwards: subtle fades to faint, and faint is flat', () => {
    const stepsOf = (step: 'faint' | 'subtle' | 'moderate' | 'strong'): string[] =>
      getDonutGradientStops({
        innerRadius: 60,
        outerRadius: 90,
        colorToken: `data.background.categorical.blue.${step}` as const,
      }).map((stop) => stop.colorToken.split('.').pop()!);
    // From the hole to the edge.
    expect(stepsOf('faint')).toEqual(['faint', 'faint']);
    expect(stepsOf('subtle')).toEqual(['faint', 'subtle']);
    expect(stepsOf('moderate')).toEqual(['subtle', 'moderate']);
    expect(stepsOf('strong')).toEqual(['subtle', 'strong']);
  });
});
