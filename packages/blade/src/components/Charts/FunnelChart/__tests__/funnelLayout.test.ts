import { getFunnelLayout, getFunnelStageOpacity } from '../funnelLayout';

const plot = { x: 0, y: 0, width: 600, height: 300 };

describe('funnelLayout', () => {
  it('should stack the stages down a vertical funnel, with a 4px gap between them', () => {
    const layout = getFunnelLayout({
      counts: [40, 20, 10],
      plot,
      orientation: 'vertical',
      countGutter: 60,
      nameGutter: 120,
    });
    expect(layout).toHaveLength(3);
    // Stage centres run down the funnel, a third of the height apart.
    expect(layout.map((stage) => Math.round(stage.centre.y))).toEqual([49, 150, 251]);
    // Counts end left of the band; names start right of it.
    expect(layout[0].countAnchor.x).toBeLessThan(60);
    expect(layout[0].nameAnchor.x).toBeGreaterThan(layout[0].centre.x);
    // The first stage eases from 40 to 20: it is thickest at its top.
    expect(layout[0].path.startsWith('M')).toBe(true);
    expect(layout[1].thickness).toBeLessThan(layout[0].thickness);
  });

  it('should lay the stages left to right in a horizontal funnel', () => {
    const layout = getFunnelLayout({
      counts: [40, 20, 10],
      plot,
      orientation: 'horizontal',
      countGutter: 0,
      nameGutter: 24,
    });
    expect(layout.map((stage) => Math.round(stage.centre.x))).toEqual([99, 300, 501]);
    // Counts above the band, names below.
    expect(layout[0].countAnchor.y).toBeLessThan(layout[0].centre.y);
    expect(layout[0].nameAnchor.y).toBeGreaterThan(layout[0].centre.y);
  });

  it('should keep a stage with a tiny count visible and draw nothing with no counts', () => {
    const layout = getFunnelLayout({
      counts: [1000, 1],
      plot,
      orientation: 'vertical',
      countGutter: 0,
      nameGutter: 0,
    });
    expect(layout[1].thickness).toBeGreaterThanOrEqual(4);
    expect(
      getFunnelLayout({
        counts: [0, 0],
        plot,
        orientation: 'vertical',
        countGutter: 0,
        nameGutter: 0,
      }),
    ).toEqual([]);
  });

  it('should give a stage with no count no thickness, and ease the stage before it to a point', () => {
    const layout = getFunnelLayout({
      counts: [40, 20, 0],
      plot,
      orientation: 'vertical',
      countGutter: 0,
      nameGutter: 0,
    });
    expect(layout[2].thickness).toBe(0);
    // Half of the 20 count's width, as the stage eases from it to nothing.
    expect(layout[1].thickness).toBeCloseTo(layout[0].thickness / 3);
  });

  it('should give a stage with no count no thickness when the next stage has a count', () => {
    const layout = getFunnelLayout({
      counts: [40, 0, 20],
      plot,
      orientation: 'vertical',
      countGutter: 0,
      nameGutter: 0,
    });
    expect(layout[1].thickness).toBe(0);
    expect(layout[2].thickness).toBeGreaterThan(0);
  });

  it('should step each stage deeper, starting lighter in light mode than in dark', () => {
    expect(getFunnelStageOpacity({ index: 0, count: 4, colorScheme: 'light' })).toBe(0.32);
    expect(getFunnelStageOpacity({ index: 0, count: 4, colorScheme: 'dark' })).toBe(0.48);
    expect(getFunnelStageOpacity({ index: 3, count: 4, colorScheme: 'light' })).toBe(1);
    expect(getFunnelStageOpacity({ index: 0, count: 1, colorScheme: 'light' })).toBe(1);
  });
});

describe('funnelLayout corners', () => {
  it('should round the opening of the first stage and the far end of the last only', () => {
    const layout = getFunnelLayout({
      counts: [40, 20, 10],
      plot,
      orientation: 'vertical',
      countGutter: 60,
      nameGutter: 120,
    });
    const roundedEnds = (path: string): number =>
      (path.match(/Q(\S+) (\S+)/g) ?? []).filter((q) => {
        const [, a, b] = /Q(\S+) (\S+)/.exec(q) ?? [];
        return a !== b;
      }).length;
    expect(roundedEnds(layout[0].path)).toBe(2);
    expect(roundedEnds(layout[1].path)).toBe(0);
    expect(roundedEnds(layout[2].path)).toBe(2);
  });
});
