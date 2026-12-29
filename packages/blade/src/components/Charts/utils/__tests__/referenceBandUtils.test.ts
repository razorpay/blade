import {
  buildBandAreaPath,
  getExtendedBandEndFade,
  getPointBandEndFade,
  getSeriesBandColorToken,
} from '../referenceBandUtils';

const upper = [
  { x: 100, y: 40 },
  { x: 200, y: 20 },
  { x: 300, y: 30 },
];
const lower = [
  { x: 100, y: 80 },
  { x: 200, y: 70 },
  { x: 300, y: 90 },
];

const pointsOf = (d: string): Array<[number, number]> =>
  Array.from(d.matchAll(/[ML]([\d.-]+),([\d.-]+)/g), (match) => [
    Number(match[1]),
    Number(match[2]),
  ]);

describe('buildBandAreaPath', () => {
  it('should run from the first point to the last when not extended', () => {
    const points = pointsOf(buildBandAreaPath(upper, lower));
    expect(points[0]).toEqual([100, 40]);
    expect(Math.min(...points.map(([x]) => x))).toBe(100);
    expect(Math.max(...points.map(([x]) => x))).toBe(300);
  });

  it('should run flat out to the plot edges when extended', () => {
    const d = buildBandAreaPath(upper, lower, { left: 20, right: 380 });
    const points = pointsOf(d);
    // Top edge: flat from the left edge to the first point, then flat from the last to the right.
    expect(points[0]).toEqual([20, 40]);
    expect(points[1]).toEqual([100, 40]);
    const topEnd = points.findIndex(([x]) => x === 380);
    expect(points[topEnd]).toEqual([380, 30]);
    // Bottom edge comes back the same way and closes at the left edge.
    expect(points[topEnd + 1]).toEqual([380, 90]);
    expect(points[points.length - 1]).toEqual([20, 80]);
    expect(d.endsWith('Z')).toBe(true);
  });

  it('should pass through every bound without overshooting it', () => {
    const points = pointsOf(buildBandAreaPath(upper, lower));
    const topYs = points.slice(0, points.length / 2).map(([, y]) => y);
    expect(Math.min(...topYs)).toBeGreaterThanOrEqual(20);
    expect(Math.max(...topYs)).toBeLessThanOrEqual(40);
  });

  it('should draw nothing with fewer than two points', () => {
    expect(buildBandAreaPath([upper[0]], lower)).toBe('');
  });
});

describe('getExtendedBandEndFade', () => {
  it('should fade out completely over the stretches past the first and last point', () => {
    expect(getExtendedBandEndFade(100, 300, 0, 400)).toEqual({
      left: 0,
      right: 400,
      start: 0.25,
      end: 0.75,
      edgeOpacity: 0,
    });
  });

  it('should keep the offsets inside the plot', () => {
    expect(getExtendedBandEndFade(-50, 500, 0, 400)).toMatchObject({ start: 0, end: 1 });
  });

  it('should give nothing for a plot with no width', () => {
    expect(getExtendedBandEndFade(10, 20, 50, 50)).toBeNull();
  });
});

describe('getPointBandEndFade', () => {
  it('should soften the outer half-gap at each end to 32%, not to nothing', () => {
    const points = [0, 100, 200, 300, 400].map((x) => ({ x, y: 10 }));
    expect(getPointBandEndFade(points)).toEqual({
      left: 0,
      right: 400,
      start: 0.125,
      end: 0.875,
      edgeOpacity: 0.32,
    });
  });

  it('should give nothing with fewer than two points', () => {
    expect(getPointBandEndFade([{ x: 10, y: 10 }])).toBeNull();
  });
});

describe('getSeriesBandColorToken', () => {
  it('should use the faintest step of a categorical series colour', () => {
    expect(getSeriesBandColorToken('data.background.categorical.purple.moderate')).toBe(
      'data.background.categorical.purple.faint',
    );
    expect(getSeriesBandColorToken('data.background.categorical.blue.intense')).toBe(
      'data.background.categorical.blue.faint',
    );
  });

  it('should use the intense step for gray, whose lighter steps are near white', () => {
    expect(getSeriesBandColorToken('data.background.categorical.gray.moderate')).toBe(
      'data.background.categorical.gray.intense',
    );
  });

  it('should keep a sequential colour as it is', () => {
    expect(getSeriesBandColorToken('data.background.sequential.blue.200')).toBe(
      'data.background.sequential.blue.200',
    );
  });
});
