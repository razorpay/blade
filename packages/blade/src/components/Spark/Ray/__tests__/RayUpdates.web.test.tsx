/* eslint-disable @typescript-eslint/no-explicit-any */
// Changing his theme, his size or what he wears while he's on screen goes to the director he has (no new one, no restart), and his box follows his
// size. On a stand-in director, as if he could be drawn (jsdom has no canvas).
import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { Ray } from '../Ray';
import type { RayProps } from '../types';
import { RAY_BOX } from '../rayBox';
import { BladeProvider, useTheme } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';

const mockMounts: any[] = [];
jest.mock('../canDraw', () => ({ canDraw: () => true }));
jest.mock('../RayMount', () => ({
  __esModule: true,
  RayMount: class {
    options: any;
    onOutcomeOver?: () => void;
    onAway?: () => void;
    update = jest.fn((options: any) => {
      this.options = { ...this.options, ...options };
    });

    dispose = jest.fn();
    skipOutcome = jest.fn();
    setInputRef = jest.fn();
    setVoiceStream = jest.fn();

    constructor(_root: HTMLElement, options: any) {
      this.options = options;
      mockMounts.push(this);
    }
  },
}));

// (an app switches light and dark with its provider's setColorScheme: a new colorScheme prop is only the one it starts with)
const SchemeSwitch = (): React.ReactElement => {
  const { colorScheme, setColorScheme } = useTheme();
  return (
    <button type="button" onClick={() => setColorScheme(colorScheme === 'dark' ? 'light' : 'dark')}>
      scheme
    </button>
  );
};

const ui = (colorScheme: 'light' | 'dark', props: Partial<RayProps> = {}): React.ReactElement => (
  <BladeProvider themeTokens={bladeTheme} colorScheme={colorScheme}>
    <Ray testID="ray" idle="rest" {...props} />
    <SchemeSwitch />
  </BladeProvider>
);

beforeEach(() => {
  mockMounts.length = 0;
});

describe('<Ray /> while on screen', () => {
  it('switches light and dark on the director he has', async () => {
    const { getByRole } = render(ui('light'));
    await waitFor(() => expect(mockMounts).toHaveLength(1));
    expect(mockMounts[0].options.colorScheme).toBe('light');
    fireEvent.click(getByRole('button', { name: 'scheme' }));
    expect(mockMounts[0].update).toHaveBeenLastCalledWith(
      expect.objectContaining({ colorScheme: 'dark' }),
    );
    fireEvent.click(getByRole('button', { name: 'scheme' }));
    expect(mockMounts[0].update).toHaveBeenLastCalledWith(
      expect.objectContaining({ colorScheme: 'light' }),
    );
    expect(mockMounts).toHaveLength(1); // (no new director, no restart)
  });

  it('changes size on the director he has, and his box follows', async () => {
    const { rerender, getByTestId } = render(ui('light', { size: 'small' }));
    await waitFor(() => expect(mockMounts).toHaveLength(1));
    const box = (): HTMLElement => getByTestId('ray');
    expect(box()).toHaveStyle({ width: `${RAY_BOX.small.width}px` });
    rerender(ui('light', { size: 'medium' }));
    expect(mockMounts[0].update).toHaveBeenLastCalledWith(
      expect.objectContaining({ size: 'medium' }),
    );
    expect(box()).toHaveStyle({ width: `${RAY_BOX.medium.width}px` });
    expect(mockMounts).toHaveLength(1);
  });

  it("changes what he wears on the director he has, each item 'none' when it isn't given", async () => {
    const { rerender } = render(ui('light'));
    await waitFor(() => expect(mockMounts).toHaveLength(1));
    expect(mockMounts[0].options.wear).toEqual({ hair: 'none', eyewear: 'none', outfit: 'none' });
    rerender(ui('light', { _wear: { hair: 'spiky', outfit: 'cape' } }));
    expect(mockMounts[0].update).toHaveBeenLastCalledWith(
      expect.objectContaining({ wear: { hair: 'spiky', eyewear: 'none', outfit: 'cape' } }),
    );
    rerender(ui('light', { _wear: { hair: 'spiky', outfit: 'cape' } })); // (a new object, the same items: not sent again)
    expect(mockMounts[0].update).toHaveBeenCalledTimes(1);
    rerender(ui('light'));
    expect(mockMounts[0].update).toHaveBeenLastCalledWith(
      expect.objectContaining({ wear: { hair: 'none', eyewear: 'none', outfit: 'none' } }),
    );
    expect(mockMounts).toHaveLength(1); // (no new director)
  });
});
