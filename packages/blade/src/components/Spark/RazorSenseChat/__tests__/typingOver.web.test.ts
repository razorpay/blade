import { findInputOver, watchTypingIn, watchTypingOver } from '../typingOver';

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

  it('counts only typing: a file picked, a box ticked, a slider or a select over the box is not (each fires `input` too)', () => {
    const box = at(document.createElement('div'), { left: 0, top: 600, w: 1440, h: 250 });
    const laidOver = { left: 400, top: 700, w: 600, h: 80 };
    const field = (type: string): HTMLInputElement => {
      const input = document.createElement('input');
      input.type = type;
      return at(input, laidOver);
    };
    const notTyping = [
      field('file'),
      field('checkbox'),
      field('range'),
      at(document.createElement('select'), laidOver),
    ];
    const typing = [
      field('text'),
      field('search'),
      at(document.createElement('textarea'), laidOver),
    ];
    document.body.append(box, ...notTyping, ...typing);
    const onType = jest.fn();
    const stop = watchTypingOver({ getBox: () => box, onType });
    notTyping.forEach((el) => el.dispatchEvent(new Event('input', { bubbles: true })));
    expect(onType).not.toHaveBeenCalled();
    typing.forEach((el) => el.dispatchEvent(new Event('input', { bubbles: true })));
    expect(onType).toHaveBeenCalledTimes(3);
    stop();
    // (and the input laid over it is one typed into)
    typing.forEach((el) => el.remove());
    expect(findInputOver(box)).toBeNull();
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

describe('typing in a box (RazorSenseBottomWave, RazorSenseChatBackground: the chat input they wrap)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('calls back for typing in it, not for a file picked in it (ChatInput’s upload) or a box ticked; till stopped', () => {
    const box = document.createElement('div');
    const text = document.createElement('textarea');
    const file = document.createElement('input');
    file.type = 'file';
    const tick = document.createElement('input');
    tick.type = 'checkbox';
    box.append(text, file, tick);
    document.body.append(box);
    const onType = jest.fn();
    const stop = watchTypingIn(box, onType);
    file.dispatchEvent(new Event('input', { bubbles: true }));
    tick.dispatchEvent(new Event('input', { bubbles: true }));
    expect(onType).not.toHaveBeenCalled();
    text.dispatchEvent(new Event('input', { bubbles: true }));
    expect(onType).toHaveBeenCalledTimes(1);
    stop();
    text.dispatchEvent(new Event('input', { bubbles: true }));
    expect(onType).toHaveBeenCalledTimes(1);
  });
});
