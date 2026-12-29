import React from 'react';
import { useEasedFade, useFadeMemory } from '../useEasedFade';
import type { FadeMemory } from '../useEasedFade';
import { render } from '@testing-library/react';
import { BladeProvider } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';

type AnimateCall = [Keyframe[], KeyframeAnimationOptions];

const Mark = ({ memory, opacity }: { memory: FadeMemory; opacity: number }): React.ReactElement => {
  const ref = useEasedFade<SVGPathElement>({
    memory,
    markKey: 0,
    opacity,
    cssProperty: 'fillOpacity',
  });
  return <path ref={ref} d="M0,0 h10 v10 z" fillOpacity={opacity} />;
};

// Holds one memory for the chart, and can draw its mark as a new element, as Recharts does.
const Series = ({ opacity, redraw }: { opacity: number; redraw: number }): React.ReactElement => {
  const memory = useFadeMemory();
  return (
    <svg>
      <Mark key={redraw} memory={memory} opacity={opacity} />
    </svg>
  );
};

const Themed = ({ children }: { children: React.ReactNode }): React.ReactElement => (
  <BladeProvider themeTokens={bladeTheme} colorScheme="light">
    {children}
  </BladeProvider>
);
const renderSeries = (ui: React.ReactElement): ReturnType<typeof render> =>
  render(ui, { wrapper: Themed });

describe('useEasedFade', () => {
  const original = Element.prototype.animate;
  let calls: AnimateCall[];

  beforeEach(() => {
    calls = [];
    Element.prototype.animate = function animate(
      this: Element,
      keyframes: Keyframe[],
      options: KeyframeAnimationOptions,
    ): Animation {
      calls.push([keyframes, options]);
      return ({
        effect: { getComputedTiming: () => ({ progress: null }) },
      } as unknown) as Animation;
    } as typeof Element.prototype.animate;
  });

  afterAll(() => {
    Element.prototype.animate = original;
  });

  it('should not animate on the first draw', () => {
    renderSeries(<Series opacity={1} redraw={0} />);
    expect(calls).toHaveLength(0);
  });

  it('should ease to the new opacity over motion.duration.quick on the standard curve', () => {
    const { rerender } = renderSeries(<Series opacity={1} redraw={0} />);
    rerender(<Series opacity={0.24} redraw={0} />);
    expect(calls).toHaveLength(1);
    const [keyframes, options] = calls[0];
    expect(keyframes).toEqual([{ fillOpacity: 1 }, { fillOpacity: 0.24 }]);
    expect(options).toEqual({ duration: 200, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' });
  });

  it('should ease a mark that is drawn as a new element from where the old one was', () => {
    const { rerender } = renderSeries(<Series opacity={1} redraw={0} />);
    // Recharts swaps the element and its opacity in the same render.
    rerender(<Series opacity={0.24} redraw={1} />);
    expect(calls).toHaveLength(1);
    expect(calls[0][0]).toEqual([{ fillOpacity: 1 }, { fillOpacity: 0.24 }]);
  });

  it('should not animate a redrawn mark whose opacity is unchanged', () => {
    const { rerender } = renderSeries(<Series opacity={1} redraw={0} />);
    rerender(<Series opacity={1} redraw={1} />);
    expect(calls).toHaveLength(0);
  });

  it('should not animate with reduced motion', () => {
    const matchMedia = window.matchMedia;
    const noop = (): void => undefined;
    window.matchMedia = (((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addListener: noop,
      removeListener: noop,
      addEventListener: noop,
      removeEventListener: noop,
    })) as unknown) as typeof window.matchMedia;
    const { rerender } = renderSeries(<Series opacity={1} redraw={0} />);
    rerender(<Series opacity={0.24} redraw={0} />);
    expect(calls).toHaveLength(0);
    window.matchMedia = matchMedia;
  });
});
