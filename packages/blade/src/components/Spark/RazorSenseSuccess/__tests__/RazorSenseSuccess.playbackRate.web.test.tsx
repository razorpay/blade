/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { act } from '@testing-library/react';
import { RazorSenseSuccess } from '../index';
import { RazorSenseSuccessBase } from '../RazorSenseSuccess';
import { successPieceLight } from '../piece';
import { ORB_COMP } from '../orbSize';
import renderWithTheme from '~utils/testing/renderWithTheme';

// `playbackRate` plays the whole piece faster or slower (the dashboard's all-clear card: 1.725), onSettle and onComplete with it, held
// between 0.5 and 2. And RazorSense's orb alone is sized whole, its rise too, where RazorSenseSuccess on a card rises in as big
// as tuned (the PR review). Its stage is driven by hand, as RazorSenseSuccess.showBadge's.
let mockRun: any = null;
jest.mock('../../RazorSenseEngine', () => ({
  ...jest.requireActual('../../RazorSenseEngine'),
  runFreshStage: jest.fn((options: any) => {
    mockRun = options;
    return () => undefined;
  }),
}));

/** started and drawing (its clock at its start): steps its clock a wall-clock time at a time, and keeps the document it mounted */
const play = (): { step: (seconds: number) => void; doc: () => any } => {
  let driver: any = null;
  let mounted: any = null;
  const engine = { player: { seek: jest.fn() }, waitsOnGpu: jest.fn(() => false) };
  const stage = {
    mount: (options: any) => {
      mounted = options.doc;
      return engine;
    },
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
  return { step, doc: () => mounted };
};

const later = (ms: number): void => {
  act(() => {
    jest.advanceTimersByTime(ms);
  });
};

const { land, gone, end } = successPieceLight.moments;

describe('<RazorSenseSuccess playbackRate />', () => {
  beforeEach(() => {
    mockRun = null;
    jest.useFakeTimers();
  });
  afterEach(() => jest.useRealTimers());

  const timings = (playbackRate?: number): { onSettle: jest.Mock; onComplete: jest.Mock } => {
    const onSettle = jest.fn();
    const onComplete = jest.fn();
    renderWithTheme(
      <RazorSenseSuccess playbackRate={playbackRate} onSettle={onSettle} onComplete={onComplete} />,
    );
    const { step } = play();
    const pace = playbackRate ?? 1;
    // its tick lands at land / playbackRate of wall time
    step(land / pace - 0.05);
    expect(onSettle).not.toHaveBeenCalled();
    step(0.1);
    expect(onSettle).toHaveBeenCalledTimes(1);
    // the orb gone, then the badge and its label play out: onComplete at end / playbackRate
    step((gone - land) / pace);
    later(((end - gone) / pace) * 1000 - 150);
    expect(onComplete).not.toHaveBeenCalled();
    later(300);
    expect(onComplete).toHaveBeenCalledTimes(1);
    return { onSettle, onComplete };
  };

  it('at 1 (as tuned): onSettle at its tick’s landing, onComplete at its end', () => {
    timings();
  });

  it('at 1.725 (the dashboard’s card): every moment 1.725x sooner, onSettle and onComplete with them', () => {
    timings(1.725);
  });

  it('held between 0.5 and 2, with a warning in development', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const onSettle = jest.fn();
    renderWithTheme(<RazorSenseSuccess playbackRate={3} onSettle={onSettle} />);
    const { step } = play();
    // (at 2: its tick lands at land / 2)
    step(land / 2 - 0.05);
    expect(onSettle).not.toHaveBeenCalled();
    step(0.1);
    expect(onSettle).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls.map(([message]) => String(message)).join()).toContain(
      'playbackRate 3 is outside 0.5 to 2',
    );
    warn.mockRestore();
  });

  it('with reduced motion nothing plays: onSettle and onComplete at once, whatever its playbackRate', () => {
    const own = window.matchMedia;
    window.matchMedia = (((query: string) => ({
      matches: query.includes('reduce'),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
    })) as unknown) as typeof window.matchMedia;
    try {
      const onSettle = jest.fn();
      const onComplete = jest.fn();
      renderWithTheme(
        <RazorSenseSuccess playbackRate={0.5} onSettle={onSettle} onComplete={onComplete} />,
      );
      expect(onSettle).toHaveBeenCalledTimes(1);
      expect(onComplete).toHaveBeenCalledTimes(1);
    } finally {
      window.matchMedia = own;
    }
  });
});

describe('the orb’s size keys', () => {
  beforeEach(() => {
    mockRun = null;
  });

  const sizeKeys = (doc: any): { t: number; v: number }[] =>
    doc.stack.find((layer: any) => layer.id === ORB_COMP).doc.K['s:sDrop:s'];
  const { successLight: comps } = jest.requireActual('../comps');
  const tuned = sizeKeys(comps);

  it('RazorSense’s orb alone (orbSize 0.5): sized whole, its rise too, as today’s circle is with its box', () => {
    renderWithTheme(<RazorSenseSuccessBase isOrbOnly orbSize={0.5} />);
    const keys = sizeKeys(play().doc());
    keys.forEach((key, i) => expect(key.v).toBeCloseTo(tuned[i].v * 0.5, 6));
  });

  it('the dashboard’s all-clear card (orbSize 0.47, the prototype’s): taken as it is, settling to 0.47 of the tuned size', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    renderWithTheme(<RazorSenseSuccess showBadge={false} orbSize={0.47} />);
    const keys = sizeKeys(play().doc());
    const last = keys[keys.length - 1];
    expect(last.v).toBeCloseTo(tuned[tuned.length - 1].v * 0.47, 6);
    expect(warn.mock.calls.map(([message]) => String(message)).join()).not.toContain('orbSize');
    warn.mockRestore();
  });

  it('orbSize held between 0.4 and 1.5, with a warning in development', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    renderWithTheme(<RazorSenseSuccess orbSize={0.3} />);
    const keys = sizeKeys(play().doc());
    expect(keys[keys.length - 1].v).toBeCloseTo(tuned[tuned.length - 1].v * 0.4, 6);
    expect(warn.mock.calls.map(([message]) => String(message)).join()).toContain(
      'orbSize 0.3 is outside 0.4 to 1.5',
    );
    warn.mockRestore();
  });

  it('RazorSenseSuccess on a card (orbSize 0.5): it rises in as big as tuned, then settles to its size', () => {
    renderWithTheme(<RazorSenseSuccess orbSize={0.5} />);
    const keys = sizeKeys(play().doc());
    const top = successPieceLight.moments.top ?? successPieceLight.moments.tick;
    keys.forEach((key, i) =>
      expect(key.v).toBeCloseTo(key.t >= top - 1e-3 ? tuned[i].v * 0.5 : tuned[i].v, 6),
    );
    // (its rise starts at its tuned size)
    expect(keys[0].v).toBe(tuned[0].v);
  });
});
