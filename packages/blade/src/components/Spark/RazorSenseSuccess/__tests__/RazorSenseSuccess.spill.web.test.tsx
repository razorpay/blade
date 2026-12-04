/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { act } from '@testing-library/react';
import { RazorSenseSuccess } from '../index';
import { successPieceLight } from '../piece';
import renderWithTheme from '~utils/testing/renderWithTheme';

// its stage, driven by hand (as RazorSenseSuccess.showBadge's): its start, its first frame, its clock a step at a time
let mockRun: any = null;
jest.mock('../../RazorSenseEngine', () => ({
  ...jest.requireActual('../../RazorSenseEngine'),
  runFreshStage: jest.fn((options: any) => {
    mockRun = options;
    return () => undefined;
  }),
}));
// (the watch on its spill: Firefox's, a no-op elsewhere; stood in for to see when it stops)
const mockStopSpill = jest.fn();
jest.mock('../../RazorSenseEngine/spillClip', () => ({
  ...jest.requireActual('../../RazorSenseEngine/spillClip'),
  watchSpill: jest.fn(() => mockStopSpill),
}));

/** started and drawing: its clock at 0, stepped by hand */
const play = (): { step: (seconds: number) => void; engine: any } => {
  let driver: any = null;
  const engine = { player: { seek: jest.fn() }, waitsOnGpu: jest.fn(() => false) };
  const stage = {
    mount: () => engine,
    setDriver: (d: any) => {
      driver = d;
    },
    setPaused: jest.fn(),
    hasEngine: () => true,
    isRunning: () => true,
    destroy: jest.fn(),
  };
  mockRun.stageRef.current = stage;
  const { successLight: comps } = jest.requireActual('../comps');
  act(() => {
    mockRun.start(stage, { successLight: comps, successDark: comps });
    mockRun.onStarted();
    mockRun.onDrawn();
  });
  const step = (seconds: number): void => {
    act(() => {
      for (let t = 0; t < seconds - 1e-9; t += 0.02) driver?.(engine, 0.02);
    });
  };
  return { step, engine };
};

// Its orb's canvas (the whole comp, ~440 x 812 CSS px round the 80 px badge) spills past the component. Its badge box is
// layout-contained, so the spill is drawn but not counted for scrolling (Chrome, Safari): the page no longer grows while the orb
// plays (the PR review: 700 -> 789 px measured with it near the top of a page). Firefox, which counts it, has its canvas cut to
// what the page holds (spillClip: checked in the browser, jsdom lays nothing out).
describe('<RazorSenseSuccess /> and the page around it', () => {
  beforeEach(() => {
    mockRun = null;
    mockStopSpill.mockClear();
    jest.useFakeTimers();
  });
  afterEach(() => jest.useRealTimers());

  it('lays its orb’s canvas in a layout-contained badge box, so it doesn’t grow the page', () => {
    const { container } = renderWithTheme(<RazorSenseSuccess label="Payment received" />);
    const root = container.querySelector<HTMLElement>(
      '[data-blade-component="razorsense-success"]',
    );
    const badgeBox = root?.firstElementChild as HTMLElement | null;
    expect(badgeBox?.style.contain).toBe('layout');
    expect(badgeBox?.style.width).toBe('80px');
  });

  it('takes its white tick out of layout while it’s unseen (rising with the orb, far below the badge), so Firefox doesn’t scroll to it', () => {
    // (Firefox counted it, the badge box's containment notwithstanding: a 400 px scroll box round it grew to ~800 px: the PR review)
    const { container } = renderWithTheme(<RazorSenseSuccess showBadge={false} />);
    const { step } = play();
    const tick = (): SVGSVGElement | null => container.querySelector('svg');
    step(0.1);
    expect(tick()?.style.opacity).toBe('0');
    expect(tick()?.style.display).toBe('none');
    // (seen: on the orb in its place)
    step(successPieceLight.moments.land - 0.1);
    expect(Number(tick()?.style.opacity)).toBeGreaterThan(0);
    expect(tick()?.style.display).toBe('');
  });

  it('given up for its badge: stops watching its spill as its stage goes, not when the badge goes', () => {
    // (given up: its GPU held its frames past its wait, the badge pops in alone and stays on screen: the PR review)
    const { unmount } = renderWithTheme(<RazorSenseSuccess label="Payment received" />);
    const { step, engine } = play();
    step(0.1);
    expect(mockStopSpill).not.toHaveBeenCalled();
    engine.waitsOnGpu.mockReturnValue(true);
    step(1);
    expect(mockStopSpill).toHaveBeenCalledTimes(1);
    unmount();
    expect(mockStopSpill).toHaveBeenCalledTimes(1);
  });

  it('played out: stopped once, as its orb goes', () => {
    const { unmount } = renderWithTheme(<RazorSenseSuccess showBadge={false} />);
    const { step } = play();
    step(successPieceLight.moments.gone + 0.1);
    expect(mockStopSpill).toHaveBeenCalledTimes(1);
    unmount();
    expect(mockStopSpill).toHaveBeenCalledTimes(1);
  });
});
