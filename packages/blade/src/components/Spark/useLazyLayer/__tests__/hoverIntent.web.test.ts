import type { whenHoverIntent } from '../hoverIntent';

type HoverIntent = { whenHoverIntent: typeof whenHoverIntent };

/** an IntersectionObserver the test drives: `emit` delivers an entry, as the browser does when it renders */
class FakeObserver {
  static made: FakeObserver[] = [];
  targets = new Set<Element>();
  observed: Element[] = [];
  options: IntersectionObserverInit | undefined;
  callback: IntersectionObserverCallback;
  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.callback = callback;
    this.options = options;
    FakeObserver.made.push(this);
  }
  observe(target: Element): void {
    this.targets.add(target);
    this.observed.push(target);
  }
  unobserve(target: Element): void {
    this.targets.delete(target);
  }
  disconnect(): void {
    this.targets.clear();
  }
  emit(target: Element, box: [number, number, number, number], isIntersecting = true): void {
    const [left, top, width, height] = box;
    const boundingClientRect = {
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
    } as DOMRectReadOnly;
    this.callback(
      [({ target, isIntersecting, boundingClientRect } as unknown) as IntersectionObserverEntry],
      (this as unknown) as IntersectionObserver,
    );
  }
}

class FakeResizeObserver {
  observe = jest.fn();
  unobserve = jest.fn();
  disconnect = jest.fn();
}

/** a pointer event of a kind (a mouse's, unless told), as the browser sends it */
const pointer = (type: string, at: [number, number], pointerType = 'mouse'): MouseEvent => {
  const event = new MouseEvent(type, { clientX: at[0], clientY: at[1] });
  Object.defineProperty(event, 'pointerType', { value: pointerType });
  return event;
};

describe('whenHoverIntent', () => {
  let hoverIntent: HoverIntent,
    frames: FrameRequestCallback[],
    /** watched, and let go after the test (a watcher left on would hear the next test's pointer) */
    stops: (() => void)[];
  const saved = {
    IntersectionObserver: window.IntersectionObserver,
    ResizeObserver: window.ResizeObserver,
    requestAnimationFrame: window.requestAnimationFrame,
    cancelAnimationFrame: window.cancelAnimationFrame,
  };
  /** the frame's checks run */
  const flush = (): void => {
    const now = frames;
    frames = [];
    now.forEach((callback) => callback(0));
  };
  const observer = (): FakeObserver => FakeObserver.made[FakeObserver.made.length - 1];
  const makeButton = (): HTMLButtonElement =>
    document.body.appendChild(document.createElement('button'));
  const watch = (button: HTMLElement, onIntent: () => void): (() => void) => {
    const stop = hoverIntent.whenHoverIntent(button, onIntent);
    stops.push(stop);
    return stop;
  };

  beforeEach(() => {
    stops = [];
    frames = [];
    FakeObserver.made = [];
    Object.assign(window, {
      IntersectionObserver: FakeObserver,
      ResizeObserver: FakeResizeObserver,
      requestAnimationFrame: (callback: FrameRequestCallback) => frames.push(callback),
      cancelAnimationFrame: () => undefined,
    });
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
      hoverIntent = require('../hoverIntent');
    });
  });

  afterEach(() => {
    stops.forEach((stop) => stop());
    Object.assign(window, saved);
    jest.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('fires once the pointer comes within 150 px of a button on screen, not past that', () => {
    const button = makeButton();
    const onIntent = jest.fn();
    watch(button, onIntent);
    // (a button just off screen counts: a pointer at the screen's edge can be within reach of it)
    expect(observer().options?.rootMargin).toBe('150px');
    observer().emit(button, [400, 300, 100, 40]);
    window.dispatchEvent(pointer('pointermove', [400 - 151, 320]));
    flush();
    expect(onIntent).not.toHaveBeenCalled();
    window.dispatchEvent(pointer('pointermove', [400 - 150, 320]));
    flush();
    expect(onIntent).toHaveBeenCalledTimes(1);
    // (once)
    window.dispatchEvent(pointer('pointermove', [450, 320]));
    flush();
    expect(onIntent).toHaveBeenCalledTimes(1);
  });

  it('counts the distance to the nearest corner, and never a touch', () => {
    const button = makeButton();
    const onIntent = jest.fn();
    watch(button, onIntent);
    observer().emit(button, [400, 300, 100, 40]);
    // 110 px left and 110 px up of the box's corner: 155 px from it
    window.dispatchEvent(pointer('pointermove', [290, 190]));
    flush();
    expect(onIntent).not.toHaveBeenCalled();
    window.dispatchEvent(pointer('pointermove', [450, 320], 'touch'));
    flush();
    expect(onIntent).not.toHaveBeenCalled();
  });

  it('checks only buttons on screen', () => {
    const button = makeButton();
    const onIntent = jest.fn();
    watch(button, onIntent);
    // no entry yet: not known to be on screen
    window.dispatchEvent(pointer('pointermove', [450, 320]));
    flush();
    observer().emit(button, [400, 300, 100, 40], false);
    window.dispatchEvent(pointer('pointermove', [451, 320]));
    flush();
    expect(onIntent).not.toHaveBeenCalled();
  });

  it('fires as the pointer comes onto the button (a mouse or a pen), or a keyboard focuses it', () => {
    const entered = makeButton();
    const focused = makeButton();
    const onEnter = jest.fn();
    const onFocus = jest.fn();
    watch(entered, onEnter);
    watch(focused, onFocus);
    entered.dispatchEvent(pointer('pointerenter', [0, 0], 'touch'));
    expect(onEnter).not.toHaveBeenCalled();
    entered.dispatchEvent(pointer('pointerenter', [0, 0], 'pen'));
    expect(onEnter).toHaveBeenCalledTimes(1);
    // a click's focus isn't the keyboard's
    let isKeyboard = false;
    const matches = focused.matches.bind(focused);
    focused.matches = (selector: string) =>
      selector === ':focus-visible' ? isKeyboard : matches(selector);
    focused.focus();
    expect(onFocus).not.toHaveBeenCalled();
    focused.blur();
    isKeyboard = true;
    focused.focus();
    expect(onFocus).toHaveBeenCalledTimes(1);
  });

  it('shares one passive pointermove listener, checks once a frame, reads no layout, and goes once each button has fired', () => {
    const add = jest.spyOn(window, 'addEventListener');
    const remove = jest.spyOn(window, 'removeEventListener');
    const layout = jest.spyOn(Element.prototype, 'getBoundingClientRect');
    const buttons = [makeButton(), makeButton(), makeButton()];
    const onIntent = jest.fn();
    buttons.forEach((button) => watch(button, onIntent));
    const moves = add.mock.calls.filter(([type]) => type === 'pointermove');
    expect(moves).toHaveLength(1);
    expect(moves[0][2]).toMatchObject({ passive: true });
    buttons.forEach((button, i) => observer().emit(button, [100 + i * 300, 100, 80, 32]));
    flush();
    // many moves in a frame: one check
    [10, 20, 30, 40].forEach((x) => window.dispatchEvent(pointer('pointermove', [x, 0])));
    expect(frames).toHaveLength(1);
    flush();
    expect(onIntent).toHaveBeenCalledTimes(1);
    window.dispatchEvent(pointer('pointermove', [420, 110]));
    flush();
    window.dispatchEvent(pointer('pointermove', [720, 110]));
    flush();
    expect(onIntent).toHaveBeenCalledTimes(3);
    expect(layout).not.toHaveBeenCalled();
    // all three fired: the listener and the observer are gone
    expect(remove.mock.calls.filter(([type]) => type === 'pointermove')).toHaveLength(1);
    expect(observer().targets.size).toBe(0);
  });

  it("asks for the on-screen buttons' boxes again after a scroll (the next entries have them)", () => {
    const onScreen = makeButton();
    const offScreen = makeButton();
    const onIntent = jest.fn();
    watch(onScreen, onIntent);
    watch(offScreen, onIntent);
    observer().emit(onScreen, [400, 300, 100, 40]);
    observer().emit(offScreen, [400, 2000, 100, 40], false);
    observer().observed = [];
    window.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('scroll'));
    flush();
    expect(observer().observed).toEqual([onScreen]);
    // the page scrolled the button up under a still pointer: its new entry puts it in reach
    window.dispatchEvent(pointer('pointermove', [450, 100]));
    flush();
    expect(onIntent).not.toHaveBeenCalled();
    observer().emit(onScreen, [400, 80, 100, 40]);
    flush();
    expect(onIntent).toHaveBeenCalledTimes(1);
  });

  it('fires at once for a button the pointer is already on (enabled under a resting mouse: no pointerenter comes)', () => {
    const hovered = makeButton();
    hovered.matches = (selector: string) => selector === ':hover';
    const onHovered = jest.fn();
    watch(hovered, onHovered);
    expect(onHovered).toHaveBeenCalledTimes(1);
    // (nothing left watching it)
    expect(FakeObserver.made).toHaveLength(0);
  });

  it('fires at once for a button already focused from the keyboard, and a stop lets a button go', () => {
    const focused = makeButton();
    focused.matches = (selector: string) => selector === ':focus-visible';
    focused.focus();
    const onFocused = jest.fn();
    watch(focused, onFocused);
    expect(onFocused).toHaveBeenCalledTimes(1);

    const remove = jest.spyOn(window, 'removeEventListener');
    const button = makeButton();
    const onIntent = jest.fn();
    const stop = watch(button, onIntent);
    stop();
    expect(remove.mock.calls.filter(([type]) => type === 'pointermove')).toHaveLength(1);
    button.dispatchEvent(pointer('pointerenter', [0, 0]));
    expect(onIntent).not.toHaveBeenCalled();
  });
});
