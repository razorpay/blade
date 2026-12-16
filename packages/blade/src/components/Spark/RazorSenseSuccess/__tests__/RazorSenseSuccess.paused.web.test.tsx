/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from 'react';
import { act } from '@testing-library/react';
import { RazorSenseSuccess } from '../index';
import renderWithTheme from '~utils/testing/renderWithTheme';

// isPaused holds the orb, and with it the badge, its label, onSettle and onComplete: they come when it plays again. That holds
// where the orb can't play too (the badge pops in alone), and through the wait for onComplete after the orb or the badge (the PR
// review: the badge alone played, and onSettle and onComplete came, while paused). The badge alone: it pops in over 0.8 s (2.56 to
// 3.36 s on its clock, its label in last), then onComplete at its end, 1.6 s later (4.96 s).
let run: any = null;
jest.mock('../../RazorSenseEngine', () => ({
  ...jest.requireActual('../../RazorSenseEngine'),
  runFreshStage: jest.fn((options: any) => {
    run = options;
    return () => undefined;
  }),
}));

type Driver = (engine: any, dt: number) => void;
const stageMock = (): { stage: any; engine: any; driver: () => Driver | null } => {
  let driver: Driver | null = null;
  const engine = { player: { seek: jest.fn() }, waitsOnGpu: jest.fn(() => false) };
  const stage = {
    mount: () => engine,
    setDriver: (d: Driver | null) => {
      driver = d;
    },
    setPaused: jest.fn(),
    hasEngine: () => true,
    isRunning: () => true,
    destroy: jest.fn(),
  };
  return { stage, engine, driver: () => driver };
};

const later = (ms: number): void => {
  act(() => {
    jest.advanceTimersByTime(ms);
  });
};

let setPaused: (isPaused: boolean) => void = () => undefined;
const Paused = ({
  initially,
  ...props
}: { initially: boolean } & Record<string, unknown>): React.ReactElement => {
  const [isPaused, set] = useState(initially);
  setPaused = set;
  return <RazorSenseSuccess {...props} isPaused={isPaused} />;
};

describe('<RazorSenseSuccess />: isPaused holds it, the badge alone and the wait for onComplete too', () => {
  beforeEach(() => {
    run = null;
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('paused, and its orb never starts: the badge alone waits, then plays in full once it plays again', () => {
    const onSettle = jest.fn();
    const onComplete = jest.fn();
    const onError = jest.fn();
    renderWithTheme(
      <Paused initially onSettle={onSettle} onComplete={onComplete} onError={onError} />,
    );
    // (on screen and not started within 2 s: the badge alone)
    later(2010);
    expect(onError).toHaveBeenCalledTimes(1);
    later(10000);
    expect(onSettle).not.toHaveBeenCalled();
    expect(onComplete).not.toHaveBeenCalled();

    act(() => setPaused(false));
    later(20);
    expect(onSettle).toHaveBeenCalledTimes(1);
    later(2300);
    expect(onComplete).not.toHaveBeenCalled();
    later(200);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onSettle).toHaveBeenCalledTimes(1);
  });

  it('paused while the badge alone pops in: it holds there, and the rest comes once it plays again', () => {
    const onComplete = jest.fn();
    renderWithTheme(<Paused initially={false} onComplete={onComplete} />);
    later(2010);
    // half way in (0.4 of its 0.8 s)
    later(400);
    act(() => setPaused(true));
    later(10000);
    expect(onComplete).not.toHaveBeenCalled();

    // the rest: 0.4 s of its pop-in, then 1.6 s to its end
    act(() => setPaused(false));
    later(1900);
    expect(onComplete).not.toHaveBeenCalled();
    later(200);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('paused while the badge alone pops in: no frame loop runs till it plays again (the PR review)', () => {
    const onComplete = jest.fn();
    renderWithTheme(<Paused initially={false} onComplete={onComplete} />);
    later(2010);
    later(400);
    act(() => setPaused(true));
    // (the frame that finds it paused)
    later(50);
    const frames = jest.spyOn(window, 'requestAnimationFrame');
    later(5000);
    expect(frames).not.toHaveBeenCalled();

    act(() => setPaused(false));
    later(20);
    expect(frames).toHaveBeenCalled();
    frames.mockRestore();
    // (and it carries on from where it was: 0.4 s of its pop-in, then 1.6 s to its end)
    later(1900);
    expect(onComplete).not.toHaveBeenCalled();
    later(200);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('paused while it waits for onComplete after the badge alone: the rest of that wait comes once it plays again', () => {
    const onComplete = jest.fn();
    renderWithTheme(<Paused initially={false} onComplete={onComplete} />);
    later(2010);
    // its pop-in done (0.8 s), 0.2 s into its 1.6 s wait
    later(1000);
    act(() => setPaused(true));
    later(10000);
    expect(onComplete).not.toHaveBeenCalled();

    act(() => setPaused(false));
    later(1300);
    expect(onComplete).not.toHaveBeenCalled();
    later(200);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('paused while it waits for onComplete after the orb has gone: the rest of that wait comes once it plays again', () => {
    const onComplete = jest.fn();
    renderWithTheme(<Paused initially={false} onComplete={onComplete} />);
    const { stage, engine, driver } = stageMock();
    run.stageRef.current = stage;
    act(() => {
      run.start(stage, {});
      run.onStarted();
      run.onDrawn();
    });
    // its clock to 3.4 s: the orb gone (3.36 s), its end (4.96 s) 1.56 s away
    for (let i = 0; i < 40; i++) act(() => driver()?.(engine, 0.1));
    expect(driver()).toBeNull();
    act(() => setPaused(true));
    later(10000);
    expect(onComplete).not.toHaveBeenCalled();

    act(() => setPaused(false));
    later(1500);
    expect(onComplete).not.toHaveBeenCalled();
    later(100);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
