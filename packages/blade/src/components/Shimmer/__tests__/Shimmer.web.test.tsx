import React from 'react';
import { act, waitFor } from '@testing-library/react';
import { Shimmer } from '../index';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import { Text } from '~components/Typography';
import { Link } from '~components/Link';

const REDUCED_MOTION_GUARD = /@media\s*\(prefers-reduced-motion:\s*no-preference\)\s*{/;

/**
 * The CSS declarations that apply to an element's own classes, either inside the
 * `prefers-reduced-motion: no-preference` guard or outside it.
 *
 * styled-components repeats classes for specificity (`.c0.c0.c0`), which toHaveStyleRule
 * can't resolve, so this reads the injected stylesheet directly, like EmptyState and TreeView tests do.
 */
const getDeclarations = (
  element: HTMLElement,
  { insideReducedMotionGuard }: { insideReducedMotionGuard: boolean },
): string => {
  const css = Array.from(document.querySelectorAll('style'))
    .map((styleTag) => styleTag.textContent ?? '')
    .join('');
  // Split the stylesheet into the guarded media blocks and everything else
  const guarded: string[] = [];
  let unguarded = css;
  let match = REDUCED_MOTION_GUARD.exec(unguarded);
  while (match) {
    const blockStart = match.index + match[0].length;
    let depth = 1;
    let blockEnd = blockStart;
    while (depth > 0 && blockEnd < unguarded.length) {
      if (unguarded[blockEnd] === '{') depth += 1;
      if (unguarded[blockEnd] === '}') depth -= 1;
      blockEnd += 1;
    }
    guarded.push(unguarded.slice(blockStart, blockEnd - 1));
    unguarded = unguarded.slice(0, match.index) + unguarded.slice(blockEnd);
    match = REDUCED_MOTION_GUARD.exec(unguarded);
  }
  const source = insideReducedMotionGuard ? guarded.join('') : unguarded;
  const classNames = element.className.split(' ').filter(Boolean);
  return Array.from(source.matchAll(/([^{}]+){([^{}]*)}/g))
    .filter(([, selector]) => classNames.some((className) => selector.includes(`.${className}`)))
    .map(([, , body]) => body)
    .join(';');
};

const getShimmerCss = (element: HTMLElement): string =>
  getDeclarations(element, { insideReducedMotionGuard: true });

/** Text elements in jsdom report a size of 0, so give each piece a box by its text. */
const mockTextBoxes = (boxes: Record<string, { left: number; width: number }>): void => {
  jest
    .spyOn(Element.prototype, 'getBoundingClientRect')
    .mockImplementation(function getTextBox(this: Element) {
      const box = boxes[this.textContent ?? ''] ?? { left: 0, width: 0 };
      return {
        left: box.left,
        right: box.left + box.width,
        width: box.width,
        top: 0,
        bottom: 20,
        height: box.width > 1 ? 20 : 1,
        x: box.left,
        y: 0,
        toJSON: () => ({}),
      };
    });
};

describe('<Shimmer />', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should render its children', () => {
    const { getByText, container } = renderWithTheme(
      <Shimmer>
        <Text>Big amount? Collect in instalments</Text>
      </Shimmer>,
    );
    expect(getByText('Big amount? Collect in instalments')).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });

  it('should paint the letters of Blade text, only when motion is allowed', () => {
    const { getByText } = renderWithTheme(
      <Shimmer>
        <Text>Shimmering text</Text>
      </Shimmer>,
    );
    const text = getByText('Shimmering text');
    expect(getShimmerCss(text)).toMatch(/background-clip:\s*text/);
    expect(getShimmerCss(text)).toMatch(/-webkit-text-fill-color:\s*transparent/);
    // Outside the reduced-motion guard the text is untouched
    expect(getDeclarations(text, { insideReducedMotionGuard: false })).not.toMatch(
      /text-fill-color/,
    );
  });

  it('should only paint in browsers that support text clipping and color-mix', () => {
    renderWithTheme(
      <Shimmer>
        <Text>Guarded text</Text>
      </Shimmer>,
    );
    // Without this guard, a browser missing color-mix() would drop the gradient but still hide the letters
    const css = Array.from(document.querySelectorAll('style'))
      .map((styleTag) => styleTag.textContent ?? '')
      .join('');
    expect(css).toMatch(
      /@supports\s*\(\(-webkit-background-clip:\s*text\)\s*or\s*\(background-clip:\s*text\)\)\s*and\s*\(color:\s*color-mix\(in srgb,\s*red 50%,\s*transparent\)\)\s*{[^}]*-webkit-text-fill-color:\s*transparent/,
    );
  });

  it('should play twice with the default timing', () => {
    const { getByText } = renderWithTheme(
      <Shimmer>
        <Text>Default timing</Text>
      </Shimmer>,
    );
    // xgentle sweep (640ms) + equal pause = 1280ms cycle, after a gentle (480ms) delay, twice
    expect(getShimmerCss(getByText('Default timing'))).toMatch(
      /animation:\s*\S+ 1280ms \S+ 480ms 2 both/,
    );
  });

  it('should follow duration, delay and repeat', () => {
    const { getByText } = renderWithTheme(
      <Shimmer duration="2xgentle" delay="2xquick" repeat="infinite">
        <Text>Thinking…</Text>
      </Shimmer>,
    );
    // 2xgentle sweep (960ms) + equal pause = 1920ms cycle, after a 2xquick (80ms) delay
    expect(getShimmerCss(getByText('Thinking…'))).toMatch(
      /animation:\s*\S+ 1920ms \S+ 80ms infinite both/,
    );
  });

  it('should leave text plain when isActive is false', () => {
    const { getByText } = renderWithTheme(
      <Shimmer isActive={false}>
        <Text>Still text</Text>
      </Shimmer>,
    );
    expect(getShimmerCss(getByText('Still text'))).toBe('');
  });

  it('should not affect Blade text outside it', () => {
    const { getByText } = renderWithTheme(
      <>
        <Shimmer>
          <Text>Inside</Text>
        </Shimmer>
        <Text>Outside</Text>
      </>,
    );
    expect(getShimmerCss(getByText('Inside'))).toMatch(/background-clip:\s*text/);
    expect(getShimmerCss(getByText('Outside'))).toBe('');
  });

  it('should shimmer the label of a Link', () => {
    const { getByText } = renderWithTheme(
      <Shimmer>
        <Link href="#">Collect in instalments</Link>
      </Shimmer>,
    );
    expect(getShimmerCss(getByText('Collect in instalments'))).toMatch(/background-clip:\s*text/);
  });

  it('should give every piece of text one shared band', async () => {
    mockTextBoxes({ '₹': { left: 10, width: 20 }, '1,250': { left: 30, width: 70 } });
    const { getByText } = renderWithTheme(
      <Shimmer>
        <Text>₹</Text>
        <Text>1,250</Text>
      </Shimmer>,
    );
    // The group spans 10 to 100, so it is 90 wide and the band image is three times that.
    // Measuring happens on the next animation frame.
    const rupee = getByText('₹');
    const number = getByText('1,250');
    await waitFor(() => expect(rupee.style.getPropertyValue('--blade-shimmer-size')).toBe('270px'));
    expect(number.style.getPropertyValue('--blade-shimmer-size')).toBe('270px');
    // Each piece's start is shifted by how far it sits from the group's left edge,
    // so the band lands on the same screen spot in both
    expect(rupee.style.getPropertyValue('--blade-shimmer-from')).toBe('-180px');
    expect(rupee.style.getPropertyValue('--blade-shimmer-to')).toBe('0px');
    expect(number.style.getPropertyValue('--blade-shimmer-from')).toBe('-200px');
    expect(number.style.getPropertyValue('--blade-shimmer-to')).toBe('-20px');
  });

  it('should leave hidden text out of the group size', async () => {
    // Like VisuallyHidden: 1px wide and parked far off-screen
    mockTextBoxes({ Visible: { left: 0, width: 100 }, Hidden: { left: -10000, width: 1 } });
    const { getByText } = renderWithTheme(
      <Shimmer>
        <Text>Visible</Text>
        <Text>Hidden</Text>
      </Shimmer>,
    );
    await waitFor(() =>
      expect(getByText('Visible').style.getPropertyValue('--blade-shimmer-size')).toBe('300px'),
    );
    expect(getByText('Hidden').style.getPropertyValue('--blade-shimmer-size')).toBe('');
  });

  it('should wait until the text scrolls into view with the in-view trigger', () => {
    let reportIntersection: (isIntersecting: boolean) => void = () => undefined;
    const originalIntersectionObserver = window.IntersectionObserver;
    window.IntersectionObserver = (jest.fn((callback: IntersectionObserverCallback) => {
      reportIntersection = (isIntersecting) =>
        callback([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver);
      return { observe: jest.fn(), unobserve: jest.fn(), disconnect: jest.fn() };
    }) as unknown) as typeof IntersectionObserver;

    const { getByText } = renderWithTheme(
      <Shimmer motionTriggers={['in-view']}>
        <Text>Below the fold</Text>
      </Shimmer>,
    );
    expect(getShimmerCss(getByText('Below the fold'))).toBe('');

    act(() => reportIntersection(true));
    expect(getShimmerCss(getByText('Below the fold'))).toMatch(/background-clip:\s*text/);

    window.IntersectionObserver = originalIntersectionObserver;
  });
});
