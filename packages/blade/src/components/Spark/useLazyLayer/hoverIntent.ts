import { isKeyboardFocused } from './hoverDevice';

/**
 * When a Spark button hover's code is fetched (useLazyLayer): once the pointer comes within INTENT_DISTANCE px of its button, comes
 * onto it, or a keyboard focuses it. Nothing of it is fetched as the button mounts: a page showing a hover button paid ~58 KB
 * (RazorSense) or ~155 KB (Ray) gzipped on a first visit even when nobody went near it (the PR review). Why 150 px: see
 * Button's _decisions.
 *
 * In the page's own bundle, so it's light: one passive pointermove listener for every watched button, a check a frame at most,
 * and only for buttons on screen (an IntersectionObserver). Their boxes come from that observer's entries, never read here: a
 * scroll, a resize or a button's own resize asks the observer again (a fresh entry is measured by the browser as it renders), so
 * the pointer's moves read no layout. A button that moves without any of those (content added above it) is caught as the
 * pointer comes onto it. Each button is let go once its intent is seen; with none left, the listeners and observers go too.
 */
const INTENT_DISTANCE = 150;

type Watched = {
  button: HTMLElement;
  onIntent: () => void;
  /** its box (viewport px) from the observer's last entry: null off screen, or before the first */
  rect: DOMRectReadOnly | null;
  stop: () => void;
};

const watched = new Map<Element, Watched>();
/** the pointer's place (clientX, clientY), a mouse's or a pen's: touch has no hover */
let pointer: [number, number] | null = null;
let frame = 0;
let refreshFrame = 0;
let seen: IntersectionObserver | null = null;
let sized: ResizeObserver | null = null;

const distanceTo = (r: DOMRectReadOnly, [x, y]: [number, number]): number =>
  Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));

const check = (): void => {
  frame = 0;
  const at = pointer;
  if (!at) return;
  [...watched.values()]
    .filter(({ rect }) => rect && distanceTo(rect, at) <= INTENT_DISTANCE)
    .forEach(({ stop, onIntent }) => {
      stop();
      onIntent();
    });
};

const schedule = (): void => {
  if (!frame) frame = requestAnimationFrame(check);
};

const onPointerMove = (event: PointerEvent): void => {
  if (event.pointerType === 'touch') return;
  pointer = [event.clientX, event.clientY];
  schedule();
};

/** the on-screen buttons' boxes asked for again (observed afresh: the next entry has the box), once a frame */
const refresh = (): void => {
  refreshFrame = 0;
  watched.forEach(({ button, rect }) => {
    if (!rect) return;
    seen?.unobserve(button);
    seen?.observe(button);
  });
};
const onMoved = (): void => {
  if (!refreshFrame) refreshFrame = requestAnimationFrame(refresh);
};

const listen = (isOn: boolean): void => {
  const method = isOn ? 'addEventListener' : 'removeEventListener';
  window[method]('pointermove', onPointerMove as EventListener, { passive: true });
  // a scroll (any scroller) or a resize moves the buttons under the pointer
  window[method]('scroll', onMoved, { capture: true, passive: true });
  window[method]('resize', onMoved, { passive: true });
};

const start = (): void => {
  listen(true);
  if (typeof IntersectionObserver === 'undefined') return;
  seen = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const one = watched.get(entry.target);
        if (one) one.rect = entry.isIntersecting ? entry.boundingClientRect : null;
      });
      schedule();
    },
    // (a button just off screen is within reach of a pointer at the screen's edge)
    { rootMargin: `${INTENT_DISTANCE}px` },
  );
  if (typeof ResizeObserver === 'undefined') return;
  sized = new ResizeObserver((entries) =>
    entries.forEach(({ target }) => {
      if (!watched.has(target)) return;
      seen?.unobserve(target);
      seen?.observe(target);
    }),
  );
};

const end = (): void => {
  listen(false);
  seen?.disconnect();
  seen = null;
  sized?.disconnect();
  sized = null;
  cancelAnimationFrame(frame);
  frame = 0;
  cancelAnimationFrame(refreshFrame);
  refreshFrame = 0;
  // (not followed from here: a place kept would be stale by the next button)
  pointer = null;
};

/**
 * `onIntent()` once, as the pointer comes within INTENT_DISTANCE px of `button` or onto it (a mouse or a pen), or a keyboard focuses
 * it (now or later; a click's or a tap's focus isn't). Returns a stop.
 *
 * A pointer already on it as this starts counts (`:hover`): a button enabled, out of loading, or given its hover effect under a
 * resting mouse is the same element the pointer is on, so no pointerenter comes, and it would wait for the mouse to move (seen in
 * Chrome). (A tap leaves `:hover` too, but this runs only where a mouse or a pen can hover: useLazyLayer.)
 */
const whenHoverIntent = (button: HTMLElement, onIntent: () => void): (() => void) => {
  watched.get(button)?.stop();
  // (its stop is set below, once the listeners it takes off are made)
  const one: Watched = { button, onIntent, rect: null, stop: () => undefined };
  const onEnter = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') return;
    one.stop();
    onIntent();
  };
  const onFocus = (): void => {
    if (!isKeyboardFocused(button)) return;
    one.stop();
    onIntent();
  };
  one.stop = () => {
    if (watched.get(button) !== one) return;
    watched.delete(button);
    button.removeEventListener('pointerenter', onEnter as EventListener);
    button.removeEventListener('focus', onFocus);
    seen?.unobserve(button);
    sized?.unobserve(button);
    if (!watched.size) end();
  };
  if (
    button.matches(':hover') ||
    (document.activeElement === button && isKeyboardFocused(button))
  ) {
    onIntent();
    return () => undefined;
  }
  if (!watched.size) start();
  watched.set(button, one);
  button.addEventListener('pointerenter', onEnter as EventListener);
  button.addEventListener('focus', onFocus);
  seen?.observe(button);
  sized?.observe(button);
  return one.stop;
};

export { whenHoverIntent, INTENT_DISTANCE };
