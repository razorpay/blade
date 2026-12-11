/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { waitFor } from '@testing-library/react';
import { RazorSenseBackground } from '../index';
import renderWithTheme from '~utils/testing/renderWithTheme';

// Paused from its mount (a login page), its still is all it shows: no engine runs. A still that can't load (its chunk gone, or
// offline) left it showing nothing and saying nothing (the PR review). It says so through onError, once, and onLoad doesn't come
// (nothing shows).
jest.mock('../stills/backgroundLight', () => {
  throw new Error('chunk failed');
});

let mockRuns: any[] = [];
jest.mock('../../RazorSenseEngine', () => ({
  ...jest.requireActual('../../RazorSenseEngine'),
  runFreshStage: jest.fn((options: any) => {
    mockRuns.push(options);
    return () => undefined;
  }),
}));

beforeEach(() => {
  mockRuns = [];
});

describe('<RazorSenseBackground isPaused /> with a still that can’t load', () => {
  it('says so through onError, once; no engine runs and onLoad doesn’t come', async () => {
    const onError = jest.fn();
    const onLoad = jest.fn();
    const { container } = renderWithTheme(
      <RazorSenseBackground isPaused onError={onError} onLoad={onLoad} />,
    );
    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(onError.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(mockRuns).toHaveLength(0);
    expect(onLoad).not.toHaveBeenCalled();
    expect(container.querySelector('img')).toBeNull();
  });
});
