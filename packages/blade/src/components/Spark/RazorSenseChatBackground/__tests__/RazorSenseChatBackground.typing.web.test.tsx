import React from 'react';
import { act } from '@testing-library/react';
import { RazorSenseChatBackground } from '../index';
import renderWithTheme from '~utils/testing/renderWithTheme';
import { watchTypingIn } from '../../RazorSenseChat/typingOver';

// Its typing surge counts only typing in the chat input it wraps: a file picked with ChatInput's upload fires `input` too, and
// pulsed it (the PR review). It watches its box with the bottom wave's own watch, which counts only typing (typingOver's tests).
jest.mock('../stills/chatBackgroundLight', () => ({ chatBackgroundLight: 'still:chatBackground' }));
jest.mock('../../RazorSenseChat/typingOver', () => {
  const actual = jest.requireActual('../../RazorSenseChat/typingOver');
  return { ...actual, watchTypingIn: jest.fn(actual.watchTypingIn) };
});

describe('<RazorSenseChatBackground />: its typing surge', () => {
  it('watches the chat input it wraps for typing alone', async () => {
    const { container } = renderWithTheme(
      <RazorSenseChatBackground>
        <textarea aria-label="Ask anything" />
      </RazorSenseChatBackground>,
    );
    const input = container.querySelector('textarea');
    const watched = (watchTypingIn as jest.Mock).mock.calls.map(([box]) => box as HTMLElement);
    expect(watched).toHaveLength(1);
    expect(watched[0].contains(input)).toBe(true);
    // (its still's import lands inside act)
    await act(async () => {
      await Promise.resolve();
    });
  });
});
