import { findInputOver, watchTypingOver } from '../typingOver';

/** an element laid at `r` (jsdom lays nothing out) */
const at = <T extends HTMLElement>(
  el: T,
  r: { left: number; top: number; w: number; h: number },
): T => {
  el.getBoundingClientRect = () =>
    ({
      left: r.left,
      top: r.top,
      right: r.left + r.w,
      bottom: r.top + r.h,
      width: r.w,
      height: r.h,
      x: r.left,
      y: r.top,
      toJSON: () => undefined,
    } as DOMRect);
  return el;
};

describe("typing over RazorSense's bottomWave box", () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('calls back for typing in an input over the box, not one beside it; one listener on the document for all', () => {
    const box = at(document.createElement('div'), { left: 0, top: 600, w: 1440, h: 250 });
    const over = at(document.createElement('textarea'), { left: 400, top: 700, w: 600, h: 80 });
    const away = at(document.createElement('input'), { left: 0, top: 0, w: 300, h: 40 });
    document.body.append(box, over, away);
    const add = jest.spyOn(document, 'addEventListener');
    const remove = jest.spyOn(document, 'removeEventListener');
    const first = jest.fn();
    const second = jest.fn();
    const stopFirst = watchTypingOver({ getBox: () => box, onType: first });
    const stopSecond = watchTypingOver({ getBox: () => box, onType: second });
    expect(add.mock.calls.filter(([type]) => type === 'input')).toHaveLength(1);

    over.dispatchEvent(new Event('input', { bubbles: true }));
    away.dispatchEvent(new Event('input', { bubbles: true }));
    expect(first).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledWith(over);
    expect(second).toHaveBeenCalledTimes(1);

    stopFirst();
    expect(remove.mock.calls.filter(([type]) => type === 'input')).toHaveLength(0);
    stopSecond();
    expect(remove.mock.calls.filter(([type]) => type === 'input')).toHaveLength(1);
    over.dispatchEvent(new Event('input', { bubbles: true }));
    expect(first).toHaveBeenCalledTimes(1);
    add.mockRestore();
    remove.mockRestore();
  });

  it('finds the input laid over the box the most', () => {
    const box = at(document.createElement('div'), { left: 0, top: 600, w: 1440, h: 250 });
    const little = at(document.createElement('input'), { left: 0, top: 580, w: 200, h: 40 });
    const chat = at(document.createElement('textarea'), { left: 400, top: 650, w: 600, h: 100 });
    document.body.append(box, little, chat);
    expect(findInputOver(box)).toBe(chat);
    chat.remove();
    expect(findInputOver(box)).toBe(little);
    little.remove();
    expect(findInputOver(box)).toBeNull();
  });
});
