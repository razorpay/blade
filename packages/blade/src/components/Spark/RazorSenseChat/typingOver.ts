/**
 * Typing into an input that sits over a box: one `input` listener on the document for every box that asks, measuring only as
 * someone types (`RazorSense`'s `bottomWave` pulses with typing in a chat input laid over it, which it doesn't wrap).
 */
type TypingOver = {
  /** the box the input has to overlap */
  getBox: () => HTMLElement | null;
  /** typed into `input`, which overlaps the box */
  onType: (input: HTMLElement) => void;
};

const watchers = new Set<TypingOver>();

/** the inputs typed into: a file picked (ChatInput's upload), a box ticked or a slider moved fires `input` too, and isn't typing */
const TYPED_INPUTS = new Set(['text', 'search', 'email', 'url', 'tel', 'password', 'number']);

/** a text input, a textarea or an editable element (the ones a chat input types into) */
const isTypable = (el: EventTarget | null): el is HTMLElement =>
  el instanceof HTMLElement &&
  ((el.tagName === 'INPUT' && TYPED_INPUTS.has((el as HTMLInputElement).type)) ||
    el.tagName === 'TEXTAREA' ||
    el.isContentEditable);

const overlaps = (a: DOMRect, b: DOMRect): boolean =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

const onInput = (event: Event): void => {
  const input = event.target;
  if (!isTypable(input)) return;
  const at = input.getBoundingClientRect();
  watchers.forEach((watcher) => {
    const box = watcher.getBox();
    if (box && overlaps(at, box.getBoundingClientRect())) watcher.onType(input);
  });
};

/** watches typing over a box (the document's listener is added with the first and removed with the last); returns the stop */
const watchTypingOver = (watcher: TypingOver): (() => void) => {
  if (typeof document === 'undefined') return () => undefined;
  if (watchers.size === 0) document.addEventListener('input', onInput, true);
  watchers.add(watcher);
  return () => {
    watchers.delete(watcher);
    if (watchers.size === 0) document.removeEventListener('input', onInput, true);
  };
};

/** the input laid over `box` the most (an input, a textarea or an editable element), or null */
const findInputOver = (box: HTMLElement): HTMLElement | null => {
  if (typeof document === 'undefined') return null;
  const at = box.getBoundingClientRect();
  let best: HTMLElement | null = null;
  let bestArea = 0;
  document.querySelectorAll<HTMLElement>('input, textarea, [contenteditable]').forEach((input) => {
    if (!isTypable(input) || box.contains(input)) return;
    const r = input.getBoundingClientRect();
    const area =
      Math.max(0, Math.min(r.right, at.right) - Math.max(r.left, at.left)) *
      Math.max(0, Math.min(r.bottom, at.bottom) - Math.max(r.top, at.top));
    if (area > bestArea) {
      best = input;
      bestArea = area;
    }
  });
  return best;
};

/** watches typing in the chat input inside `box` (RazorSenseBottomWave, RazorSenseChatBackground); returns the stop */
const watchTypingIn = (box: HTMLElement, onType: () => void): (() => void) => {
  const onBoxInput = (event: Event): void => {
    if (isTypable(event.target)) onType();
  };
  box.addEventListener('input', onBoxInput);
  return () => box.removeEventListener('input', onBoxInput);
};

export { watchTypingOver, watchTypingIn, findInputOver, isTypable };
