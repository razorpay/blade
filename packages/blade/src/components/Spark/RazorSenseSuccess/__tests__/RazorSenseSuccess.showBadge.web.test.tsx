/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { act, render } from '@testing-library/react';
import { RazorSenseSuccess } from '../index';
import { successPieceLight } from '../piece';
import { makeOverlay, overlayAt, tickOnlyAt, tickOnlyFor } from '../successOverlay';
import { orbFadeOf } from '../orbSize';
import renderWithTheme from '~utils/testing/renderWithTheme';
import { BladeProvider } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';

// its stage, driven by hand (as RazorSenseSuccess.noFrame's): its start, its first frame, its clock a step at a time
let mockRun: any = null;
jest.mock('../../RazorSenseEngine', () => ({
  ...jest.requireActual('../../RazorSenseEngine'),
  runFreshStage: jest.fn((options: any) => {
    mockRun = options;
    return () => undefined;
  }),
}));

const stageMock = (): { stage: any; engine: any; driver: () => any } => {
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
  return { stage, engine, driver: () => driver };
};

/** started and drawing: its clock at 0 */
const play = (): { engine: any; step: (seconds: number) => void } => {
  const { stage, engine, driver } = stageMock();
  mockRun.stageRef.current = stage;
  const { successLight: comps } = jest.requireActual('../comps');
  act(() => {
    mockRun.start(stage, { successLight: comps, successDark: comps });
    mockRun.onStarted();
    mockRun.onDrawn();
  });
  const step = (seconds: number): void => {
    act(() => {
      for (let t = 0; t < seconds - 1e-9; t += 0.02) driver()?.(engine, 0.02);
    });
  };
  return { engine, step };
};

const later = (ms: number): void => {
  act(() => {
    jest.advanceTimersByTime(ms);
  });
};

const reducedMotion = (): (() => void) => {
  const own = window.matchMedia;
  window.matchMedia = (((query: string) => ({
    matches: query.includes('reduce'),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
  })) as unknown) as typeof window.matchMedia;
  return () => {
    window.matchMedia = own;
  };
};

const { land, gone } = successPieceLight.moments;

describe('<RazorSenseSuccess showBadge onSettle />', () => {
  beforeEach(() => {
    mockRun = null;
    jest.useFakeTimers();
  });
  afterEach(() => jest.useRealTimers());

  it('showBadge={false}: the orb and its white tick, no badge, check or label, nothing announced; onComplete once the orb has gone', () => {
    const onComplete = jest.fn();
    const onSettle = jest.fn();
    const { container } = renderWithTheme(
      <RazorSenseSuccess
        showBadge={false}
        label="All clear"
        onSettle={onSettle}
        onComplete={onComplete}
      />,
    );
    const { step } = play();
    step(land - 0.05);
    // (its white tick is drawn; no badge, nor its check, and no label)
    expect(container.querySelectorAll('svg')).toHaveLength(1);
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(container.textContent).toBe('');
    expect(container.querySelector('[aria-live]')).toBeNull();
    expect(onSettle).not.toHaveBeenCalled();
    step(0.1);
    expect(onSettle).toHaveBeenCalledTimes(1);
    step(gone - land);
    later(1);
    expect(onComplete).toHaveBeenCalledTimes(1);
    // (and nothing left: no badge, no tick)
    expect(container.querySelector('svg')).toBeNull();
    expect(onSettle).toHaveBeenCalledTimes(1);
  });

  it('showBadge (the default): onSettle as its tick lands, before Blade’s badge pops in; its badge and check stay', () => {
    const onSettle = jest.fn();
    const onComplete = jest.fn();
    const { container } = renderWithTheme(
      <RazorSenseSuccess onSettle={onSettle} onComplete={onComplete} />,
    );
    const { step } = play();
    step(land - 0.05);
    expect(onSettle).not.toHaveBeenCalled();
    step(0.1);
    expect(onSettle).toHaveBeenCalledTimes(1);
    step(gone - land);
    expect(onComplete).not.toHaveBeenCalled();
    later(successPieceLight.moments.end * 1000);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[role="img"]')).not.toBeNull();
  });

  it('reduced motion, showBadge={false}: nothing shows, no stage; onSettle and onComplete at once, onLoad not', () => {
    const restore = reducedMotion();
    try {
      const onSettle = jest.fn();
      const onComplete = jest.fn();
      const onLoad = jest.fn();
      const { container } = renderWithTheme(
        <RazorSenseSuccess
          showBadge={false}
          onSettle={onSettle}
          onComplete={onComplete}
          onLoad={onLoad}
        />,
      );
      expect(mockRun).toBeNull();
      expect(onSettle).toHaveBeenCalledTimes(1);
      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(onLoad).not.toHaveBeenCalled();
      expect(container.querySelector('svg')).toBeNull();
      expect(container.querySelector('[role="img"]')).toBeNull();
    } finally {
      restore();
    }
  });

  it('reduced motion, with its badge: the badge with its check; onSettle and onComplete at once', () => {
    const restore = reducedMotion();
    try {
      const onSettle = jest.fn();
      const onComplete = jest.fn();
      const { container } = renderWithTheme(
        <RazorSenseSuccess onSettle={onSettle} onComplete={onComplete} />,
      );
      expect(onSettle).toHaveBeenCalledTimes(1);
      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(container.querySelector('[role="img"] svg')).not.toBeNull();
    } finally {
      restore();
    }
  });

  it('can’t animate, showBadge={false}: onError, then onSettle and onComplete at once (the screen brings its own badge in)', () => {
    const onError = jest.fn();
    const onSettle = jest.fn();
    const onComplete = jest.fn();
    renderWithTheme(
      <RazorSenseSuccess
        showBadge={false}
        onError={onError}
        onSettle={onSettle}
        onComplete={onComplete}
      />,
    );
    act(() => {
      mockRun.onFail(new Error('no WebGL2'));
    });
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onSettle).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

describe('the white tick with no badge (tickOnlyAt)', () => {
  const { successLight: comps } = jest.requireActual('../comps');
  const fade = orbFadeOf(comps)!;
  const tick = tickOnlyFor(successPieceLight, fade);
  const { f0 } = successPieceLight.moments;

  it('reads the orb’s own opacity and size keys', () => {
    expect(fade.op.length).toBeGreaterThan(1);
    expect(fade.s.length).toBeGreaterThan(1);
  });

  it('stays white on the orb (never turns into the check) and follows it out: smaller and fainter, gone with it', () => {
    const settled = tickOnlyAt(tick, f0, makeOverlay());
    const withBadge = overlayAt(successPieceLight, f0, null, makeOverlay());
    expect(settled.tick.opacity).toBe(1);
    expect(settled.tick.scale).toBeCloseTo(withBadge.tick.scale);
    const halfway = tickOnlyAt(tick, (f0 + gone) / 2, makeOverlay());
    expect(halfway.tick.color).toEqual([255, 255, 255]);
    expect(halfway.tick.scale).toBeLessThan(settled.tick.scale);
    expect(halfway.tick.opacity).toBeLessThan(1);
    expect(halfway.badge.isShown).toBe(false);
    expect(tickOnlyAt(tick, gone, makeOverlay()).tick.opacity).toBeCloseTo(0);
  });
});

describe('<RazorSenseSuccess /> and a colour-scheme change', () => {
  beforeEach(() => {
    mockRun = null;
    jest.useFakeTimers();
  });
  afterEach(() => jest.useRealTimers());

  it('mid-way, the orb carries on from where it was in the new colours: it plays once, not again from its start', () => {
    const onLoad = jest.fn();
    const inScheme = (colorScheme: 'light' | 'dark'): React.ReactElement => (
      <BladeProvider themeTokens={bladeTheme} colorScheme={colorScheme}>
        <RazorSenseSuccess label="Payment received" onLoad={onLoad} />
      </BladeProvider>
    );
    const { rerender } = render(inScheme('light'));
    play().step(1);
    rerender(inScheme('dark'));
    // (its new colours on its engine: its first frame, then on)
    const { engine, step } = play();
    step(0.1);
    const seconds = engine.player.seek.mock.calls.map(([t]: number[]) => t);
    expect(seconds[0]).toBeGreaterThan(1);
    expect(seconds[seconds.length - 1]).toBeCloseTo(1.1, 1);
    expect(onLoad).toHaveBeenCalledTimes(1);
  });
});
