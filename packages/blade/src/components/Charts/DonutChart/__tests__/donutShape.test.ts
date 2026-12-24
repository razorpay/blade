import { getDonutGradientStops, getDonutSlicePath } from '../donutShape';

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
    const path = getDonutSlicePath({ ...ring, startAngle: 90, endAngle: 0 });
    // Outer arc at 90 − 4, inner arc at 60 + 4: the 8px stroke brings both back to the ring.
    expect(path).toContain('A 86 86 0 0 1');
    expect(path).toContain('A 64 64 0 0 0');
  });

  it('should keep the gap even from the hole to the edge', () => {
    // A slice from 12 o'clock to 3 o'clock. Its first point is on the outer arc, by its start
    // edge; its last point is on the inner arc, by the same edge.
    const path = getDonutSlicePath({ ...ring, startAngle: 90, endAngle: 0 });
    const [mx, my] = numbersIn(path);
    const lastArc = path.slice(path.lastIndexOf('A'));
    const [, , , , , ix, iy] = numbersIn(lastArc);
    // Both sit gap / 2 + corner = 6px from the boundary line, so after the 4px stroke the gap to
    // the next slice is 4px at the edge and at the hole.
    expect(distanceFromLine(mx, my, 90)).toBeCloseTo(6, 5);
    expect(distanceFromLine(ix, iy, 90)).toBeCloseTo(6, 5);
  });

  it('should close a slice too narrow for its gap to a dot at its middle', () => {
    const path = getDonutSlicePath({ ...ring, startAngle: 90, endAngle: 89 });
    const [x1, y1] = numbersIn(path);
    const outerArc = path.slice(path.indexOf('A'), path.indexOf('L'));
    const [, , , , , x2, y2] = numbersIn(outerArc);
    expect(x1).toBeCloseTo(x2, 5);
    expect(y1).toBeCloseTo(y2, 5);
  });

  it('should draw a whole-circle slice as a full ring and an empty slice as nothing', () => {
    const fullRing = getDonutSlicePath({ ...ring, startAngle: 450, endAngle: 90 });
    expect(fullRing.match(/M /g)).toHaveLength(2);
    expect(getDonutSlicePath({ ...ring, startAngle: 90, endAngle: 90 })).toBe('');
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
});
