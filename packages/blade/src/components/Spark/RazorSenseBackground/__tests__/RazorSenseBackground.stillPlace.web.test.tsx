/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useLayoutEffect } from 'react';
import { RazorSenseBackground } from '../index';
import renderWithTheme from '~utils/testing/renderWithTheme';

// Its still is placed in its box before the browser paints it: placed in a passive effect, it painted a frame at its own size in the
// box's top-left first (the PR review). Its still is given at once here, so it's in the first commit, and the frame the browser
// would paint is read in a layout effect of the component round it (run after its children's, before any passive effect).
jest.mock('../../RazorSenseEngine/useStill', () => ({
  ...jest.requireActual('../../RazorSenseEngine/useStill'),
  useStill: (isNeeded: boolean) => (isNeeded ? 'still:backgroundLight' : null),
}));
jest.mock('../../RazorSenseEngine', () => ({
  ...jest.requireActual('../../RazorSenseEngine'),
  runFreshStage: jest.fn(() => () => undefined),
}));

beforeAll(() => {
  jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1512);
  jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(862);
});
afterAll(() => jest.restoreAllMocks());

const AtFirstPaint = ({
  children,
  onPaint,
}: {
  children: React.ReactElement;
  onPaint: (still: HTMLImageElement | null) => void;
}): React.ReactElement => {
  const ref = React.useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    onPaint(ref.current?.querySelector('img') ?? null);
  }, [onPaint]);
  return <div ref={ref}>{children}</div>;
};

describe('<RazorSenseBackground />: its still', () => {
  it('is placed in its box by the first frame it’s painted in', () => {
    let atPaint: { width: string; transform: string } | null = null;
    const onPaint = (still: HTMLImageElement | null): void => {
      atPaint = still ? { width: still.style.width, transform: still.style.transform } : null;
    };
    renderWithTheme(
      <AtFirstPaint onPaint={onPaint}>
        <RazorSenseBackground isPaused />
      </AtFirstPaint>,
    );
    expect(atPaint).not.toBeNull();
    // (its own size and no transform: not placed yet)
    expect(atPaint!.width).toMatch(/px$/);
    expect(atPaint!.transform).not.toBe('');
  });
});
