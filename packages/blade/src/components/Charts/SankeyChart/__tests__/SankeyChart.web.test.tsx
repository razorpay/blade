/**
 * SankeyChart tests
 *
 * Run with: SHARD='' yarn test:react --testPathPattern=SankeyChart
 */
import React from 'react';
import { fireEvent } from '@testing-library/react';
import { ChartSankeyWrapper, ChartSankey } from '../SankeyChart';
import type { SankeyDataNode } from '../types';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import assertAccessible from '~utils/testing/assertAccessible.web';

// ── Container size mock ────────────────────────────────────────────────────────
// The wrapper measures itself with getBoundingClientRect (and observes resizes), but jsdom
// lays nothing out, so every element measures 0×0. Reporting a fixed 800×400 makes the
// chart render synchronously with stable geometry — no waitFor needed.
const CONTAINER_RECT = {
  width: 800,
  height: 400,
  top: 0,
  left: 0,
  right: 800,
  bottom: 400,
  x: 0,
  y: 0,
  toJSON: () => ({}),
} as DOMRect;
beforeAll(() => {
  jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(CONTAINER_RECT);
});
afterAll(() => {
  jest.restoreAllMocks();
});

// ── Text measurement mock ──────────────────────────────────────────────────────
// Label widths feed the chart's layout. Real canvas measurement depends on the fonts
// installed on the machine, so the snapshot would differ wherever Inter is installed.
// 7px per character regardless of weight keeps the geometry the same everywhere.
jest.mock('../../CommonChartComponents/utils', () => ({
  calculateTextWidth: (text: string) => ({ width: text.length * 7, displayText: text }),
}));

// ── Test data ──────────────────────────────────────────────────────────────────

const nodes = [
  { id: 'total', name: 'Total' },
  { id: 'upi', name: 'UPI' },
  { id: 'card', name: 'Card' },
  { id: 'successful', name: 'Successful' },
  { id: 'failed', name: 'Failed' },
];

const links = [
  { source: 'total', target: 'upi', value: 4000 },
  { source: 'total', target: 'card', value: 3200 },
  { source: 'upi', target: 'successful', value: 3500 },
  { source: 'upi', target: 'failed', value: 500 },
  { source: 'card', target: 'successful', value: 2800 },
  { source: 'card', target: 'failed', value: 400 },
];

const data = { nodes, links };

// ── Helpers ────────────────────────────────────────────────────────────────────

const renderSankey = (wrapperProps = {}, sankeyProps = {}): ReturnType<typeof renderWithTheme> =>
  renderWithTheme(
    <ChartSankeyWrapper {...wrapperProps}>
      <ChartSankey data={data} {...sankeyProps} />
    </ChartSankeyWrapper>,
  );

afterEach(() => jest.clearAllMocks());

// ── Rendering ──────────────────────────────────────────────────────────────────

describe('SankeyChart — rendering', () => {
  it('renders without crashing', () => {
    const { container } = renderSankey();
    expect(container).toBeTruthy();
  });

  it('sets data-blade-component attribute on wrapper for analytics', () => {
    const { container } = renderSankey();
    expect(container.querySelector('[data-blade-component="ChartSankeyWrapper"]')).toBeTruthy();
  });

  it('renders the correct number of node rects after layout', () => {
    const { container } = renderSankey();
    expect(container.querySelectorAll('svg rect').length).toBeGreaterThanOrEqual(nodes.length);
  });

  it('renders the correct number of link paths', () => {
    const { container } = renderSankey();
    expect(container.querySelectorAll('svg path')).toHaveLength(links.length);
  });

  it('renders label chips with node names when showLabels is true', () => {
    const { container } = renderSankey({}, { showLabels: true });
    const tspans = Array.from(container.querySelectorAll('tspan'));
    const texts = tspans.map((t) => t.textContent ?? '');
    expect(texts).toContain('Total');
    expect(texts).toContain('UPI');
    expect(texts.some((t) => t.includes('Successful'))).toBe(true);
  });

  it('does not render label chips when showLabels is false', () => {
    const { container } = renderSankey({}, { showLabels: false });
    const tspans = Array.from(container.querySelectorAll('tspan'));
    const texts = tspans.map((t) => t.textContent ?? '');
    expect(texts).not.toContain('Total');
  });

  it('appends labelUnit to node value in chip', () => {
    const { container } = renderSankey({}, { showLabels: true, labelUnit: 'txn' });
    const tspans = Array.from(container.querySelectorAll('tspan'));
    const texts = tspans.map((t) => t.textContent ?? '');
    expect(texts.some((t) => t.includes('txn'))).toBe(true);
  });

  it('accepts testID and renders it as data-testid', () => {
    const { container } = renderSankey({ testID: 'sankey-chart' });
    expect(container.querySelector('[data-testid="sankey-chart"]')).toBeTruthy();
  });

  it('matches snapshot', () => {
    const { container } = renderSankey();
    expect(container).toMatchSnapshot();
  });

  it('has no accessibility violations', async () => {
    const { container } = renderSankey();
    await assertAccessible(container);
  });

  it('does not show percentage when showPercentage is false', () => {
    const { container } = renderSankey(
      {},
      { showLabels: true, showPercentage: false, labelUnit: 'txn' },
    );
    const tspans = Array.from(container.querySelectorAll('tspan'));
    const texts = tspans.map((t) => t.textContent ?? '');
    // When showPercentage is false, no text should contain a '%' character
    expect(texts.every((t) => !t.includes('%'))).toBe(true);
  });

  it('renders plain SVG text labels when showLabelChip is false', () => {
    const { container } = renderSankey({}, { showLabels: true, showLabelChip: false });
    // Plain text mode renders <text> elements, not foreignObject chip cards
    const foreignObjects = container.querySelectorAll('foreignObject');
    expect(foreignObjects).toHaveLength(0);
    // Node names still appear as SVG text
    const tspans = Array.from(container.querySelectorAll('tspan'));
    const texts = tspans.map((t) => t.textContent ?? '');
    expect(texts.some((t) => t.includes('Total') || t.includes('UPI'))).toBe(true);
  });
});

// ── Interactivity ──────────────────────────────────────────────────────────────

describe('SankeyChart — interactivity', () => {
  it('calls onNodeClick with the correct node and index when a node rect is clicked', () => {
    const handleNodeClick = jest.fn();
    const { container } = renderSankey({}, { onNodeClick: handleNodeClick });

    const rects = container.querySelectorAll('svg rect');
    fireEvent.click(rects[0]);

    expect(handleNodeClick).toHaveBeenCalledTimes(1);
    // Validate correctness: the returned node must exist in our test dataset,
    // not just have the right shape. expect.any(String) would pass for any node.
    const [clickedNode, clickedIndex] = handleNodeClick.mock.calls[0] as [SankeyDataNode, number];
    const matchingNode = nodes.find((n) => n.id === clickedNode.id);
    expect(matchingNode).toBeDefined();
    expect(clickedNode.name).toBe(matchingNode?.name);
    expect(clickedIndex).toBeGreaterThanOrEqual(0);
    expect(clickedIndex).toBeLessThan(nodes.length);
  });

  it('calls onLinkClick with the correct link and index when a link path is clicked', () => {
    const handleLinkClick = jest.fn();
    const { container } = renderSankey({}, { onLinkClick: handleLinkClick });

    const paths = container.querySelectorAll('svg path');
    fireEvent.click(paths[0]);

    expect(handleLinkClick).toHaveBeenCalledTimes(1);
    expect(handleLinkClick).toHaveBeenCalledWith(
      expect.objectContaining({
        source: expect.any(String),
        target: expect.any(String),
        value: expect.any(Number),
      }),
      0,
    );
    // The consumer's own link object comes back, not a copy: code that compares by reference or
    // reads its own fields off the link keeps working.
    const [clickedLink, clickedIndex] = handleLinkClick.mock.calls[0];
    expect(clickedLink).toBe(links[clickedIndex]);
  });

  it('shows a tooltip with the full node name and value on hover', () => {
    const { container } = renderSankey({}, { labelUnit: 'txn' });
    // Hover the node group of the first bar (events are attached to the node's <g>).
    const firstNodeGroup = container.querySelector('svg g[opacity]')!;
    fireEvent.mouseEnter(firstNodeGroup);
    const tooltip = container.querySelector('[data-blade-component="ChartSankeyTooltip"]');
    expect(tooltip).not.toBeNull();
    expect(tooltip?.textContent).toMatch(/: [\d,]+ txn$/);
    fireEvent.mouseLeave(firstNodeGroup);
    expect(container.querySelector('[data-blade-component="ChartSankeyTooltip"]')).toBeNull();
  });

  it('does not show tooltip when showTooltip is false', () => {
    const { container } = renderSankey({ showTooltip: false });
    const firstNodeGroup = container.querySelector('svg g[opacity]')!;
    fireEvent.mouseEnter(firstNodeGroup);
    expect(container.querySelector('[data-blade-component="ChartSankeyTooltip"]')).toBeNull();
  });

  it('renders node groups with opacity attribute wired up for hover dimming', () => {
    const { container } = renderSankey();
    // Node groups carry an `opacity` attribute that the hover handler mutates.
    // At rest, all groups should be fully opaque (opacity === 1).
    const groups = Array.from(container.querySelectorAll('svg g[opacity]'));
    expect(groups.length).toBeGreaterThan(0);
    groups.forEach((g) => {
      expect(parseFloat(g.getAttribute('opacity') ?? '1')).toBe(1);
    });
  });
});

// ── Color resolution ───────────────────────────────────────────────────────────

describe('SankeyChart — color token resolution', () => {
  it('applies nodeColorOverride to all node rects with a single resolved color', () => {
    const { container } = renderSankey(
      { nodeColorOverride: 'data.background.categorical.blue.intense' },
      { showLabels: false },
    );
    const allRects = Array.from(container.querySelectorAll('svg rect'));
    const fills = new Set(allRects.map((r) => r.getAttribute('fill')).filter(Boolean));
    // All nodes should share the same single resolved fill color
    expect(fills.size).toBe(1);
    // The resolved fill should be a real CSS color (not a Blade token string like 'data.background...')
    const [fill] = fills;
    expect(fill).toMatch(/^#|^rgb|^hsl/);
  });

  it('applies linkColorOverride to all link paths with a single resolved color', () => {
    const { container } = renderSankey(
      { linkColorOverride: 'data.background.categorical.blue.subtle' },
      { showLabels: false },
    );
    // Each flow is a gradient; with one link colour both of its ends are that colour.
    const stopColors = new Set(
      Array.from(container.querySelectorAll('svg linearGradient stop')).map((stop) =>
        stop.getAttribute('stop-color'),
      ),
    );
    expect(stopColors.size).toBe(1);
    const [stopColor] = stopColors;
    expect(stopColor).toMatch(/^#|^rgb|^hsl/);
  });

  it('runs each flow from its source colour at 48% to its target colour at 24%', () => {
    const { container } = renderWithTheme(
      <ChartSankeyWrapper>
        <ChartSankey
          data={{
            nodes: [
              { id: 'a', name: 'A', color: 'data.background.categorical.green.intense' },
              { id: 'b', name: 'B', color: 'data.background.categorical.purple.intense' },
            ],
            links: [{ source: 'a', target: 'b', value: 100 }],
          }}
          showLabels={false}
        />
      </ChartSankeyWrapper>,
    );
    const link = container.querySelector('svg path[fill^="url(#"]');
    const gradientId = link?.getAttribute('fill')?.slice(5, -1) ?? '';
    const stops = Array.from(container.querySelectorAll(`[id="${gradientId}"] stop`));
    expect(stops.map((stop) => stop.getAttribute('stop-opacity'))).toEqual(['0.48', '0.24']);
    expect(stops[0].getAttribute('stop-color')).not.toBe(stops[1].getAttribute('stop-color'));
  });

  it('applies per-node color from node.color field when no nodeColorOverride is set', () => {
    const coloredNodes = [
      { id: 'a', name: 'A', color: 'data.background.categorical.green.moderate' as const },
      { id: 'b', name: 'B' },
    ];
    const { container } = renderWithTheme(
      <ChartSankeyWrapper>
        <ChartSankey
          data={{ nodes: coloredNodes, links: [{ source: 'a', target: 'b', value: 100 }] }}
          showLabels={false}
        />
      </ChartSankeyWrapper>,
    );
    const rects = Array.from(container.querySelectorAll('svg rect'));
    const fills = new Set(rects.map((r) => r.getAttribute('fill')).filter(Boolean));
    // Node A has a custom color, node B gets a palette color — so fills should differ
    expect(fills.size).toBeGreaterThan(1);
  });

  it('renders with default categorical colors without crashing', () => {
    const { container } = renderSankey();
    expect(container.querySelector('svg')).toBeTruthy();
  });
});

// ── Layout ─────────────────────────────────────────────────────────────────────

describe('SankeyChart — layout', () => {
  it('renders the chart without a scroll wrapper', () => {
    const { container } = renderSankey();
    // No overflowX scroll wrapper — chart fills available width directly.
    const divs = Array.from(container.querySelectorAll('div'));
    const hasOverflowScroll = divs.some((div) => {
      const computed = window.getComputedStyle(div).overflowX;
      return computed === 'auto' || computed === 'scroll';
    });
    expect(hasOverflowScroll).toBe(false);
  });
});

// ── Edge cases ─────────────────────────────────────────────────────────────────

describe('SankeyChart — edge cases', () => {
  it('renders gracefully with a minimal 2-node graph', () => {
    const { container } = renderWithTheme(
      <ChartSankeyWrapper>
        <ChartSankey
          data={{
            nodes: [
              { id: 'a', name: 'A' },
              { id: 'b', name: 'B' },
            ],
            links: [{ source: 'a', target: 'b', value: 100 }],
          }}
        />
      </ChartSankeyWrapper>,
    );
    expect(container.querySelector('svg')).toBeTruthy();
  });

  it('renders without crashing when links array is empty', () => {
    expect(() =>
      renderWithTheme(
        <ChartSankeyWrapper>
          <ChartSankey
            data={{
              nodes: [{ id: 'x', name: 'Orphan' }],
              links: [],
            }}
          />
        </ChartSankeyWrapper>,
      ),
    ).not.toThrow();
  });

  it('names a ribbon tooltip "Source - Target", as the Recharts chart did', () => {
    const { container } = renderSankey();
    fireEvent.mouseEnter(container.querySelector('svg path:not([data-blade-component])')!);
    const tooltip = container.querySelector('[data-blade-component="ChartSankeyTooltip"]');
    expect(tooltip?.textContent).toBe('Total - UPI: 4,000');
  });

  it('still accepts every prop the released ChartSankey and ChartSankeyWrapper accept', () => {
    // Type-checked in CI (tests are included): a prop removed or renamed here would fail to
    // compile, which is exactly the break a consumer on the released version would hit.
    const { container } = renderWithTheme(
      <ChartSankeyWrapper
        showTooltip
        colorTheme="categorical"
        nodeColorOverride="data.background.categorical.blue.moderate"
        linkColorOverride="data.background.categorical.gray.moderate"
        testID="sankey"
        orientation="horizontal"
        width="900px"
        height="346px"
      >
        <ChartSankey
          data={data}
          showLabels
          showLabelChip
          showPercentage
          labelUnit="txn"
          labelDensity="normal"
          showColorIndicator={false}
          formatValue={(value) => String(value)}
          onNodeClick={() => undefined}
          onLinkClick={() => undefined}
          width={900}
          height={346}
        />
      </ChartSankeyWrapper>,
    );
    expect(container.querySelector('svg')).not.toBeNull();
  });

  it('draws nothing when no link survives, as the Recharts chart did', () => {
    // Nodes without any flow have nothing to lay out. The old chart rendered an empty canvas;
    // drawing 1px bars labelled "0 (0%)" instead would look broken, and the empty state is the
    // consumer's to show.
    const noLinks = renderWithTheme(
      <ChartSankeyWrapper>
        <ChartSankey data={{ nodes: [{ id: 'x', name: 'Orphan' }], links: [] }} />
      </ChartSankeyWrapper>,
    );
    expect(noLinks.container.querySelector('svg')).toBeNull();
    expect(
      noLinks.container.querySelector('[data-blade-component="ChartSankeyWrapper"]'),
    ).not.toBeNull();

    const onlyInvalidLinks = renderWithTheme(
      <ChartSankeyWrapper>
        <ChartSankey
          data={{
            nodes: [{ id: 'x', name: 'Orphan' }],
            links: [{ source: 'x', target: 'ghost', value: 10 }],
          }}
        />
      </ChartSankeyWrapper>,
    );
    expect(onlyInvalidLinks.container.querySelector('svg')).toBeNull();
  });

  it("accepts the dashboard card's props: deprecated width and height are typed and ignored", () => {
    // Recharts' ResponsiveContainer used to inject width/height, and the Analytics transaction
    // flow card passes them explicitly. They must still compile and must not change the layout,
    // which comes from the wrapper's measured size (800px here).
    const { container } = renderWithTheme(
      <ChartSankeyWrapper showTooltip width="900px" height="346px">
        <ChartSankey
          data={data}
          labelUnit="txn"
          formatValue={(value) => String(value)}
          width={300}
          height={120}
        />
      </ChartSankeyWrapper>,
    );
    const bars = Array.from(container.querySelectorAll<SVGRectElement>('svg rect:not([stroke])'));
    const lastColumnX = Math.max(...bars.map((r) => parseFloat(r.getAttribute('x') ?? '0')));
    expect(lastColumnX).toBeGreaterThan(300);
  });

  it('silently ignores links that reference unknown node ids', () => {
    const { container } = renderWithTheme(
      <ChartSankeyWrapper>
        <ChartSankey
          data={{
            nodes,
            links: [...links, { source: 'nonexistent', target: 'also-missing', value: 999 }],
          }}
        />
      </ChartSankeyWrapper>,
    );
    expect(container.querySelector('svg')).toBeTruthy();
  });

  it('throws a Blade error when ChartSankey is rendered outside ChartSankeyWrapper', () => {
    // Suppress the expected console.error from React's error boundary during the throw
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderWithTheme(<ChartSankey data={{ nodes, links }} />)).toThrow();
    consoleError.mockRestore();
  });
});
