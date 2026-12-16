import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';
import { Ray } from '../Ray';
import { RAY_BOX } from '../rayBox';
import { rayBoxSize } from '../RayMount';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import { BladeProvider } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';

describe('<Ray />', () => {
  it('should render Ray with default props', () => {
    const { container } = renderWithTheme(<Ray />);
    expect(container).toMatchSnapshot();
  });

  it('should render his box at his rest size for each size', () => {
    const medium = renderWithTheme(<Ray testID="ray-medium" />);
    expect(medium.getByTestId('ray-medium')).toHaveStyle({ width: '48px' });
    const small = renderWithTheme(<Ray testID="ray-small" size="small" />);
    expect(small.getByTestId('ray-small')).toHaveStyle({ width: '38px' });
  });

  it('should be hidden from assistive tech when no accessibilityLabel is passed', () => {
    const { getByTestId } = renderWithTheme(<Ray testID="ray-test" />);
    expect(getByTestId('ray-test')).toHaveAttribute('aria-hidden', 'true');
  });

  it('should say his label in a status region, one that stays as the label changes, so each change is announced', () => {
    jest.useFakeTimers();
    const themed = (ray: React.ReactElement): React.ReactElement => (
      <BladeProvider themeTokens={bladeTheme}>{ray}</BladeProvider>
    );
    const { getByRole, rerender } = render(
      themed(<Ray accessibilityLabel="Searching your settlements…" state="searching" />),
    );
    act(() => {
      jest.advanceTimersByTime(100); // (filled once it's there: below)
    });
    const status = getByRole('status');
    expect(status).toHaveTextContent('Searching your settlements…');
    expect(status).toHaveAttribute('aria-live', 'polite');
    rerender(themed(<Ray accessibilityLabel="Done" state="idle" />)); // (the answer's done: back at rest)
    expect(getByRole('status')).toBe(status); // (the same region: a changed role or a new one isn't announced)
    expect(status).toHaveTextContent('Done'); // (at once: a change to a region that's there)
    jest.useRealTimers();
  });

  it('should hide his picture from assistive tech, and have no image role', () => {
    const { container, queryByRole } = renderWithTheme(
      <Ray accessibilityLabel="Ray, the assistant" />,
    );
    expect(queryByRole('img')).not.toBeInTheDocument();
    container.querySelectorAll('canvas').forEach((canvas) => {
      expect(canvas.closest('[aria-hidden="true"]')).not.toBeNull();
    });
  });

  it('should fill his status region 100 ms after it appears (on mount, when his box comes back, when he gets a label), so the first label is announced', () => {
    // (screen readers announce a live region's text as it changes, not the text it has as it appears, and only once the region is in
    // their accessibility tree: filled in the task it's added in, VoiceOver on Chrome says nothing)
    jest.useFakeTimers();
    const themed = (isVisible: boolean, label?: string): React.ReactElement => (
      <BladeProvider themeTokens={bladeTheme}>
        <Ray
          accessibilityLabel={label}
          state="searching"
          isVisible={isVisible}
          shouldUnmountWhenHidden
        />
      </BladeProvider>
    );
    const label = 'Searching your settlements…';
    const later = (ms: number): void =>
      act(() => {
        jest.advanceTimersByTime(ms);
      });
    const { getByRole, rerender, queryByRole } = render(themed(true, label));
    expect(getByRole('status')).toHaveTextContent(''); // (on mount: there, empty)
    later(99);
    expect(getByRole('status')).toHaveTextContent('');
    later(1);
    expect(getByRole('status')).toHaveTextContent(label);

    rerender(themed(false, label)); // (hidden, with nothing drawing him: his box is removed)
    expect(queryByRole('status')).not.toBeInTheDocument();
    rerender(themed(true, label)); // (back)
    expect(getByRole('status')).toHaveTextContent('');
    later(100);
    expect(getByRole('status')).toHaveTextContent(label);

    rerender(themed(true)); // (his label taken away: decorative, no region)
    expect(queryByRole('status')).not.toBeInTheDocument();
    rerender(themed(true, label)); // (given one again)
    expect(getByRole('status')).toHaveTextContent('');
    later(100);
    expect(getByRole('status')).toHaveTextContent(label);
    jest.useRealTimers();
  });

  it('should drop the fill when he goes before it, on unmount or when his box is removed first', () => {
    jest.useFakeTimers();
    const themed = (isVisible: boolean): React.ReactElement => (
      <BladeProvider themeTokens={bladeTheme}>
        <Ray accessibilityLabel="Searching" isVisible={isVisible} shouldUnmountWhenHidden />
      </BladeProvider>
    );
    const { unmount, rerender, getByRole } = render(themed(true));
    const timers = jest.getTimerCount();
    rerender(themed(false)); // (removed before it's filled)
    expect(jest.getTimerCount()).toBe(timers - 1);
    rerender(themed(true));
    expect(getByRole('status')).toHaveTextContent(''); // (back: empty, filled later, not at once)
    expect(jest.getTimerCount()).toBe(timers);
    unmount();
    expect(jest.getTimerCount()).toBe(timers - 1);
    jest.useRealTimers();
  });

  it('should say nothing while he is not visible', () => {
    const { getByRole, queryByText } = renderWithTheme(
      <Ray testID="ray-test" accessibilityLabel="Ray is searching" isVisible={false} />,
    );
    expect(queryByText('Ray is searching')).not.toBeInTheDocument();
    expect(getByRole('status')).toHaveTextContent(''); // (still there, empty: shown again, its text is announced)
  });

  it('should remove his box while hidden with shouldUnmountWhenHidden, and lay it out again when shown', () => {
    const Row = (): React.ReactElement => {
      const [isVisible, setIsVisible] = React.useState(true);
      return (
        <>
          <Ray testID="ray-test" shouldUnmountWhenHidden isVisible={isVisible} />
          <button onClick={() => setIsVisible((v) => !v)}>toggle</button>
        </>
      );
    };
    const { queryByTestId, getByRole } = renderWithTheme(<Row />);
    expect(queryByTestId('ray-test')).toBeInTheDocument();
    fireEvent.click(getByRole('button'));
    expect(queryByTestId('ray-test')).not.toBeInTheDocument();
    fireEvent.click(getByRole('button'));
    expect(queryByTestId('ray-test')).toBeInTheDocument();
  });

  it('should keep his box while hidden without shouldUnmountWhenHidden', () => {
    const { getByTestId } = renderWithTheme(<Ray testID="ray-test" isVisible={false} />);
    expect(getByTestId('ray-test')).toBeInTheDocument();
  });

  it('should lay out his box at the size his engine works out (without loading it)', () => {
    (['small', 'medium'] as const).forEach((size) =>
      expect(RAY_BOX[size]).toEqual(rayBoxSize(size)),
    );
  });

  it('should take the ref an app makes for its text field (React 18 and 19 types)', () => {
    const ChatBox = (): React.ReactElement => {
      const textareaRef = React.useRef<HTMLTextAreaElement>(null);
      const inputRef = React.useRef<HTMLInputElement | null>(null);
      return (
        <>
          <Ray testID="ray-textarea" watchedInputRef={textareaRef} />
          <Ray testID="ray-input" watchedInputRef={inputRef} />
          <textarea ref={textareaRef} />
          <input ref={inputRef} />
        </>
      );
    };
    const { getByTestId } = renderWithTheme(<ChatBox />);
    expect(getByTestId('ray-textarea')).toBeInTheDocument();
    expect(getByTestId('ray-input')).toBeInTheDocument();
  });

  it('should pass data-analytics attributes to his box', () => {
    const { getByTestId } = renderWithTheme(
      <Ray testID="ray-test" data-analytics-section="chat" data-analytics-action="ray" />,
    );
    expect(getByTestId('ray-test')).toHaveAttribute('data-analytics-section', 'chat');
    expect(getByTestId('ray-test')).toHaveAttribute('data-analytics-action', 'ray');
  });

  it('should render without a canvas to draw on (jsdom) for every state', () => {
    const states = [
      'idle',
      'searching',
      'thinking',
      'reading',
      'calling',
      'writing',
      'working',
    ] as const;
    states.forEach((state) => {
      const { getByTestId, unmount } = renderWithTheme(
        <Ray testID={`ray-${state}`} state={state} isVisible={state !== 'working'} />,
      );
      expect(getByTestId(`ray-${state}`)).toBeInTheDocument();
      unmount();
    });
  });
});
