import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import { useLazyLayer } from '../useLazyLayer';
import { hoverNotes } from '../hoverLog';

const Layer = (): React.ReactElement => <span>layer</span>;

/** a button with a hover layer, as ButtonRazorSense renders it: a marker in the button till the layer is in */
const Host = ({
  load,
  isEnabled = true,
  name,
}: {
  load: () => Promise<React.ComponentType>;
  isEnabled?: boolean;
  name?: string;
}): React.ReactElement => {
  const { Layer: Loaded, markerRef } = useLazyLayer(load, isEnabled, name);
  return (
    <button type="button" data-testid="host">
      {Loaded ? <Loaded /> : <span ref={markerRef} hidden />}
    </button>
  );
};

/** a reduced-motion setting the test can turn on and off, as the system's would (on a device that can hover, unless told) */
const motionSetting = (
  isReduced: boolean,
  canHoverHere = true,
): { set: (isReducedNow: boolean) => void } => {
  let matches = isReduced;
  const listeners = new Set<() => void>();
  window.matchMedia = (((query: string) => ({
    get matches() {
      return query.includes('any-hover') ? canHoverHere : matches && query.includes('reduce');
    },
    media: query,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  })) as unknown) as typeof window.matchMedia;
  return {
    set: (isReducedNow) => {
      matches = isReducedNow;
      listeners.forEach((listener) => listener());
    },
  };
};

/** a pointer event of a kind (a mouse's, unless told), as the browser sends it */
const pointer = (
  type: string,
  pointerType = 'mouse',
  at: [number, number] = [0, 0],
): MouseEvent => {
  const event = new MouseEvent(type, { clientX: at[0], clientY: at[1] });
  Object.defineProperty(event, 'pointerType', { value: pointerType });
  return event;
};

/** whether an element's focus is from the keyboard (`:focus-visible`): jsdom has no such thing, so it's told */
const focusedFrom = (element: HTMLElement): { isKeyboard: boolean } => {
  const state = { isKeyboard: false };
  const matches = element.matches.bind(element);
  element.matches = (selector: string) =>
    selector === ':focus-visible' ? state.isKeyboard : matches(selector);
  return state;
};

const settle = (): Promise<void> =>
  act(
    () => new Promise<void>((resolve) => setTimeout(resolve, 30)),
  );

describe('useLazyLayer', () => {
  const { matchMedia } = window;
  afterEach(() => {
    window.matchMedia = matchMedia;
  });

  it('imports nothing as the button mounts, and loads it once the pointer comes onto the button', async () => {
    motionSetting(false);
    const load = jest.fn(() => Promise.resolve(Layer));
    const { getByTestId, findByText } = render(<Host load={load} />);
    await settle();
    expect(load).not.toHaveBeenCalled();
    act(() => {
      getByTestId('host').dispatchEvent(pointer('pointerenter'));
    });
    expect(await findByText('layer')).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("loads it once the button is focused from the keyboard, not on a click's focus", async () => {
    motionSetting(false);
    const load = jest.fn(() => Promise.resolve(Layer));
    const { getByTestId, findByText } = render(<Host load={load} />);
    const button = getByTestId('host');
    const focus = focusedFrom(button);
    act(() => button.focus());
    await settle();
    expect(load).not.toHaveBeenCalled();
    act(() => button.blur());
    focus.isKeyboard = true;
    act(() => button.focus());
    expect(await findByText('layer')).toBeInTheDocument();
  });

  it("loads nothing for a touch on the button, or while it's disabled or loading", async () => {
    motionSetting(false);
    const load = jest.fn(() => Promise.resolve(Layer));
    const { getByTestId, rerender } = render(<Host load={load} />);
    act(() => {
      getByTestId('host').dispatchEvent(pointer('pointerenter', 'touch'));
    });
    await settle();
    expect(load).not.toHaveBeenCalled();
    rerender(<Host load={load} isEnabled={false} />);
    act(() => {
      getByTestId('host').dispatchEvent(pointer('pointerenter'));
    });
    await settle();
    expect(load).not.toHaveBeenCalled();
  });

  it('loads nothing with reduced motion, and loads once it is turned off', async () => {
    const setting = motionSetting(true);
    const load = jest.fn(() => Promise.resolve(Layer));
    const { getByTestId, queryByText, findByText } = render(<Host load={load} />);
    act(() => {
      getByTestId('host').dispatchEvent(pointer('pointerenter'));
    });
    await settle();
    expect(load).not.toHaveBeenCalled();
    expect(queryByText('layer')).toBeNull();
    act(() => setting.set(false));
    act(() => {
      getByTestId('host').dispatchEvent(pointer('pointerenter'));
    });
    expect(await findByText('layer')).toBeInTheDocument();
  });

  it('takes a loaded layer off when reduced motion is turned on, and puts it back after', async () => {
    const setting = motionSetting(false);
    const load = jest.fn(() => Promise.resolve(Layer));
    const { getByTestId, queryByText, findByText } = render(<Host load={load} />);
    act(() => {
      getByTestId('host').dispatchEvent(pointer('pointerenter'));
    });
    expect(await findByText('layer')).toBeInTheDocument();
    act(() => setting.set(true));
    expect(queryByText('layer')).toBeNull();
    act(() => setting.set(false));
    expect(queryByText('layer')).toBeInTheDocument();
    // (kept, not loaded again)
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("loads nothing on a device that can't hover (a phone) until a keyboard focuses the button (not a tap, not a text field)", async () => {
    motionSetting(false, false);
    const load = jest.fn(() => Promise.resolve(Layer));
    const { getByTestId, queryByText } = render(<Host load={load} />);
    const button = getByTestId('host');
    const buttonFocus = focusedFrom(button);
    const field = document.createElement('input');
    const fieldFocus = focusedFrom(field);
    document.body.append(field);
    await settle();
    expect(load).not.toHaveBeenCalled();

    // a tap on a text field: :focus-visible too (Chrome, Safari), and still nothing
    fieldFocus.isKeyboard = true;
    act(() => field.focus());
    await settle();
    expect(load).not.toHaveBeenCalled();
    act(() => field.blur());

    // a tap on the button: its pointer's a touch, its focus not the keyboard's
    act(() => {
      button.dispatchEvent(pointer('pointerenter', 'touch'));
      button.focus();
    });
    await settle();
    expect(load).not.toHaveBeenCalled();
    act(() => button.blur());

    // a keyboard's (a tablet's), on the button: loaded
    buttonFocus.isKeyboard = true;
    act(() => button.focus());
    await waitFor(() => expect(queryByText('layer')).not.toBeNull());
    expect(load).toHaveBeenCalledTimes(1);
    field.remove();
  });

  it("loads on a device that says it can't hover once a mouse moves and comes onto the button (a desktop that misreports it)", async () => {
    motionSetting(false, false);
    const load = jest.fn(() => Promise.resolve(Layer));
    const { getByTestId, queryByText } = render(<Host load={load} />);
    await settle();
    // (a touch moving: nothing)
    window.dispatchEvent(pointer('pointermove', 'touch'));
    await settle();
    expect(load).not.toHaveBeenCalled();
    act(() => {
      window.dispatchEvent(pointer('pointermove'));
    });
    await settle();
    // (it can hover now: loaded as the pointer comes onto the button)
    expect(load).not.toHaveBeenCalled();
    act(() => {
      getByTestId('host').dispatchEvent(pointer('pointerenter'));
    });
    await waitFor(() => expect(queryByText('layer')).not.toBeNull());
  });

  it("notes why a layer didn't load (no button says so otherwise: it keeps its own hover)", async () => {
    motionSetting(false);
    const load = jest.fn(() =>
      Promise.reject(new Error('Failed to fetch dynamically imported module')),
    );
    const { getByTestId } = render(<Host load={load} name="ray" />);
    expect(hoverNotes[hoverNotes.length - 1]).toMatchObject({
      hover: 'ray',
      what: 'waiting: the pointer to come near, or keyboard focus',
    });
    act(() => {
      getByTestId('host').dispatchEvent(pointer('pointerenter'));
    });
    await waitFor(() =>
      expect(hoverNotes[hoverNotes.length - 1]).toMatchObject({
        hover: 'ray',
        what: "off: its layer's code failed to load (Failed to fetch dynamically imported module)",
      }),
    );
  });

  it('notes a layer whose code never arrives (the button keeps its own hover meanwhile)', () => {
    jest.useFakeTimers();
    motionSetting(false);
    const { getByTestId } = render(
      <Host load={() => new Promise<React.ComponentType>(() => undefined)} name="razorsense" />,
    );
    act(() => {
      getByTestId('host').dispatchEvent(pointer('pointerenter'));
    });
    act(() => {
      jest.advanceTimersByTime(8100);
    });
    expect(hoverNotes[hoverNotes.length - 1]).toMatchObject({
      hover: 'razorsense',
      what: "loading: its layer's code hasn't arrived after 8 s",
    });
    jest.useRealTimers();
  });

  it("puts the hovers' notes on window in development, for a browser's console", () => {
    expect(
      ((window as unknown) as { __bladeHoverEffectNotes?: unknown }).__bladeHoverEffectNotes,
    ).toBe(hoverNotes);
  });
});
