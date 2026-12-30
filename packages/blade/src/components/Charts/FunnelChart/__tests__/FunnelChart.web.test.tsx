import React from 'react';
import { act } from '@testing-library/react';
import { ChartFunnelWrapper, ChartFunnel } from '../FunnelChart';
import { ChartTooltip } from '../../CommonChartComponents';
import { measureTextWidth } from '../../CommonChartComponents/utils';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import assertAccessible from '~utils/testing/assertAccessible.web';

let mockChartWidth = 800;

jest.mock('recharts', () => {
  const OriginalModule = jest.requireActual('recharts');
  return {
    ...OriginalModule,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <OriginalModule.ResponsiveContainer width={mockChartWidth} height={400}>
        {children}
      </OriginalModule.ResponsiveContainer>
    ),
  };
});

/** How wide text measures against Blade's estimate: a fallback font can be narrower or wider. */
let mockTextWidthScale = 1;

jest.mock('../../CommonChartComponents/utils', () => {
  const OriginalModule = jest.requireActual('../../CommonChartComponents/utils');
  return {
    ...OriginalModule,
    measureTextWidth: (...args: unknown[]) =>
      OriginalModule.measureTextWidth(...args) * mockTextWidthScale,
  };
});

const steps = [
  { step: 'Carts abandoned', count: 34 },
  { step: 'Calls made', count: 19 },
  { step: 'Calls connected', count: 19 },
  { step: 'Ordered within 24 hours', count: 5 },
];

const Funnel = ({
  tooltip = <ChartTooltip />,
}: {
  tooltip?: React.ReactElement;
}): React.ReactElement => (
  <ChartFunnelWrapper data={steps} testID="funnel">
    {tooltip}
    <ChartFunnel dataKey="count" nameKey="step" />
  </ChartFunnelWrapper>
);

describe('<ChartFunnelWrapper />', () => {
  // Label widths are measured on a canvas, from the fonts of the machine running the test, so a
  // Mac and CI measure them a little differently. Without a canvas, Blade uses its own estimate of
  // a text's width, which is the same everywhere.
  beforeAll(() => {
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });
  afterAll(() => {
    jest.restoreAllMocks();
  });

  it('should draw one stage per step, with its count, share and name', () => {
    const { container, getByText, getAllByText } = renderWithTheme(<Funnel />);
    expect(container.querySelectorAll('.recharts-funnel-trapezoid')).toHaveLength(4);
    expect(getByText('Calls made')).toBeInTheDocument();
    expect(getAllByText('19')).toHaveLength(2);
    expect(getByText('15%')).toBeInTheDocument();
    expect(getByText('Ordered within 24 hours')).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });

  it('should step each stage deeper, from the lightest step to full', () => {
    const { container } = renderWithTheme(<Funnel />);
    const opacities = Array.from(
      container.querySelectorAll('.recharts-funnel-trapezoid [role="img"] > path'),
    ).map((path) => Number(path.getAttribute('fill-opacity')));
    expect(opacities[0]).toBe(0.32);
    expect(opacities[opacities.length - 1]).toBe(1);
    expect([...opacities].sort((a, b) => a - b)).toEqual(opacities);
  });

  it('should flow to the right with orientation horizontal', () => {
    const firstX = (container: HTMLElement): number[] =>
      Array.from(
        container.querySelectorAll('.recharts-funnel-trapezoid [role="img"] > path'),
      ).map((path) => Number(/^M([\d.]+)/.exec(path.getAttribute('d') ?? '')?.[1]));
    const { container } = renderWithTheme(
      <ChartFunnelWrapper data={steps} orientation="horizontal">
        <ChartFunnel dataKey="count" nameKey="step" />
      </ChartFunnelWrapper>,
    );
    const xs = firstX(container);
    expect(xs).toHaveLength(4);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    expect(new Set(xs).size).toBe(4);
  });

  describe('count labels in a horizontal funnel', () => {
    const manySteps = [
      48210,
      31560,
      27904,
      19870,
      15422,
      9811,
      7302,
      4120,
      210,
    ].map((count, index) => ({ step: `Step ${index}`, count }));
    const renderAtWidth = (
      width: number,
      orientation: 'vertical' | 'horizontal' = 'horizontal',
    ): ReturnType<typeof renderWithTheme> => {
      mockChartWidth = width;
      return renderWithTheme(
        <ChartFunnelWrapper data={manySteps} orientation={orientation}>
          <ChartTooltip defaultIndex={0} />
          <ChartFunnel dataKey="count" nameKey="step" />
        </ChartFunnelWrapper>,
      );
    };
    const getChips = (container: HTMLElement): { left: number; right: number }[] =>
      Array.from(container.querySelectorAll('.recharts-funnel-trapezoid')).map((stage) => {
        const rect = stage.querySelector('rect')!;
        const left = Number(rect.getAttribute('x'));
        return { left, right: left + Number(rect.getAttribute('width')) };
      });
    const getChipTexts = (container: HTMLElement): (string | null | undefined)[] =>
      Array.from(container.querySelectorAll('.recharts-funnel-trapezoid')).map(
        (stage) => stage.querySelector('rect + text')?.textContent,
      );

    afterEach(() => {
      mockChartWidth = 800;
    });

    it('should show full counts while each fits its step', () => {
      const { container } = renderAtWidth(800);
      expect(getChipTexts(container)).toEqual(manySteps.map(({ count }) => String(count)));
    });

    it('should shorten every count once one does not fit its step', () => {
      const { container } = renderAtWidth(440);
      expect(getChipTexts(container)).toEqual([
        '48K',
        '32K',
        '28K',
        '20K',
        '15K',
        '9.8K',
        '7.3K',
        '4.1K',
        '210',
      ]);
      // The exact count stays in the tooltip and for screen readers.
      expect(container.querySelector('.recharts-tooltip-wrapper')).toHaveTextContent('48210');
      expect(container.querySelector('[role="img"]')).toHaveAttribute(
        'aria-label',
        'Step 0 · 48210 · 100%',
      );
    });

    it('should never let two count chips touch', () => {
      [800, 480, 440, 360, 320].forEach((width) => {
        const { container, unmount } = renderAtWidth(width);
        const chips = getChips(container);
        expect(chips).toHaveLength(9);
        chips.slice(1).forEach((chip, index) => {
          expect(chip.left).toBeGreaterThan(chips[index].right);
        });
        unmount();
      });
    });

    it('should hide a label that does not fit even when shortened', () => {
      const { container } = renderAtWidth(200);
      expect(container.querySelectorAll('.recharts-funnel-trapezoid')).toHaveLength(9);
      expect(getChipTexts(container)[5]).toBeUndefined();
    });

    it('should keep full counts in a narrow vertical funnel, which has a column for them', () => {
      const { container } = renderAtWidth(320, 'vertical');
      expect(getChipTexts(container)[0]).toBe('48210');
    });
  });

  describe('in a narrow vertical funnel', () => {
    afterEach(() => {
      mockChartWidth = 800;
    });

    /** Each stage's share when it sits beside the band, and its name. */
    const getSideLabels = (width: number): { share?: Element; name: Element }[] => {
      mockChartWidth = width;
      const { container, unmount } = renderWithTheme(<Funnel />);
      const labels = Array.from(container.querySelectorAll('.recharts-funnel-trapezoid')).map(
        (stage) => {
          const texts = Array.from(stage.querySelectorAll('text[text-anchor="start"]'));
          return { share: texts.length > 1 ? texts[0] : undefined, name: texts[texts.length - 1] };
        },
      );
      unmount();
      return labels;
    };

    it('should never let a share beside the band reach the step name', () => {
      [140, 160, 180, 200, 220, 240, 280, 320].forEach((width) => {
        getSideLabels(width).forEach(({ share, name }) => {
          if (!share) return;
          const shareEnd =
            Number(share.getAttribute('x')) +
            measureTextWidth(share.textContent ?? '', {
              size: Number(share.getAttribute('font-size')),
              weight: share.getAttribute('font-weight')!,
              family: share.getAttribute('font-family')!,
            });
          expect(shareEnd).toBeLessThan(Number(name.getAttribute('x')));
        });
      });
    });

    it('should keep a share beside the band where there is room for it', () => {
      const { share } = getSideLabels(320)[3];
      expect(share).toHaveTextContent('15%');
    });
  });

  it('should measure the labels again once the web font loads', () => {
    const originalFonts = Object.getOwnPropertyDescriptor(document, 'fonts');
    const fonts = Object.assign(new EventTarget(), { ready: new Promise(() => undefined) });
    Object.defineProperty(document, 'fonts', { value: fonts, configurable: true });
    mockTextWidthScale = 0.5;
    const { container, unmount } = renderWithTheme(<Funnel />);
    try {
      const getChipWidth = (): number =>
        Number(container.querySelector('.recharts-funnel-trapezoid rect')!.getAttribute('width'));
      const getBandStart = (): number =>
        Number(
          /^M([\d.]+)/.exec(
            container
              .querySelector('.recharts-funnel-trapezoid [role="img"] > path')!
              .getAttribute('d')!,
          )![1],
        );
      const fallback = { chipWidth: getChipWidth(), bandStart: getBandStart() };

      mockTextWidthScale = 1;
      act(() => {
        fonts.dispatchEvent(new Event('loadingdone'));
      });

      expect(getChipWidth()).toBeGreaterThan(fallback.chipWidth);
      // The band moves too: it leaves room on its left for the widest count.
      expect(getBandStart()).not.toBe(fallback.bandStart);
    } finally {
      mockTextWidthScale = 1;
      // The chart stops listening to the fonts as it unmounts, so it goes before they do.
      unmount();
      if (originalFonts) Object.defineProperty(document, 'fonts', originalFonts);
      else delete (document as { fonts?: unknown }).fonts;
    }
  });

  it('should show the step and its count in the tooltip', () => {
    const { container } = renderWithTheme(<Funnel tooltip={<ChartTooltip defaultIndex={1} />} />);
    const tooltip = container.querySelector('.recharts-tooltip-wrapper');
    expect(tooltip).toHaveTextContent('Calls made');
    expect(tooltip).toHaveTextContent('19');
  });

  it('should draw nothing for empty data', () => {
    const { container } = renderWithTheme(
      <ChartFunnelWrapper data={[]}>
        <ChartFunnel dataKey="count" nameKey="step" />
      </ChartFunnelWrapper>,
    );
    expect(container.querySelectorAll('.recharts-funnel-trapezoid')).toHaveLength(0);
  });

  it('should name each step for screen readers', () => {
    const { getByRole } = renderWithTheme(<Funnel />);
    expect(getByRole('img', { name: 'Calls made · 19 · 56%' })).toBeInTheDocument();
  });

  it('should not add a keyboard stop with no keyboard behaviour', () => {
    const { container } = renderWithTheme(<Funnel />);
    expect(container.querySelector('[role="application"]')).toBeNull();
    expect(container.querySelector('svg[tabindex]')).toBeNull();
  });

  it('should throw without a ChartFunnel', () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      renderWithTheme(
        <ChartFunnelWrapper data={steps}>
          <ChartTooltip />
        </ChartFunnelWrapper>,
      ),
    ).toThrow('ChartFunnelWrapper needs exactly one ChartFunnel child');
  });

  it('should throw with two ChartFunnel children', () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      renderWithTheme(
        <ChartFunnelWrapper data={steps}>
          <ChartFunnel dataKey="count" nameKey="step" />
          <ChartFunnel dataKey="count" nameKey="step" />
        </ChartFunnelWrapper>,
      ),
    ).toThrow('exactly one ChartFunnel');
  });

  it('should throw when dataKey or nameKey is not in the data', () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      renderWithTheme(
        <ChartFunnelWrapper data={steps}>
          <ChartFunnel dataKey="count" nameKey="stage" />
        </ChartFunnelWrapper>,
      ),
    ).toThrow('nameKey "stage"');
  });

  it('should throw when no row has the dataKey', () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      renderWithTheme(
        <ChartFunnelWrapper
          data={[
            { step: 'A', count: 5 },
            { step: 'B', count: 3 },
          ]}
        >
          <ChartFunnel dataKey="cnt" nameKey="step" />
        </ChartFunnelWrapper>,
      ),
    ).toThrow('dataKey "cnt"');
  });

  it('should count a row without the dataKey as 0', () => {
    const { getByRole } = renderWithTheme(
      <ChartFunnelWrapper data={[{ step: 'A', count: 5 }, { step: 'B' }]}>
        <ChartFunnel dataKey="count" nameKey="step" />
      </ChartFunnelWrapper>,
    );
    expect(getByRole('img', { name: 'B · 0 · 0%' })).toBeInTheDocument();
  });

  it('should fill the steps with the given color', () => {
    const getFill = (container: HTMLElement): string | null | undefined =>
      container.querySelector('.recharts-funnel-trapezoid path')?.getAttribute('fill');
    const { container: defaultContainer } = renderWithTheme(<Funnel />);
    const { container } = renderWithTheme(
      <ChartFunnelWrapper data={steps}>
        <ChartFunnel
          dataKey="count"
          nameKey="step"
          color="data.background.categorical.green.moderate"
        />
      </ChartFunnelWrapper>,
    );
    expect(getFill(container)).toBeTruthy();
    expect(getFill(container)).not.toBe(getFill(defaultContainer));
  });

  it('should not have accessibility violations', async () => {
    const { container } = renderWithTheme(<Funnel />);
    await assertAccessible(container);
  });
});
