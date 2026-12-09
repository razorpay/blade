import type { HoverSlot } from '../hoverSlots';

type HoverSlots = {
  holdNearPointer: (
    element: HTMLElement,
    options: { isBusy: () => boolean; onHold: (isHeld: boolean) => void },
  ) => HoverSlot;
  followKeyboardFocus: (
    button: HTMLElement,
    slot: HoverSlot,
    onChange: (isFocused: boolean) => void,
  ) => { isFocused: () => boolean; stop: () => void };
};

// (only the GPU's check, which the slots don't use)
jest.mock('../../RazorSenseEngine/gpuCheck', () => ({ whyCantAnimate: () => null }));

/**
 * The page's slots are shared module state (the pointer, the last check's time, the timers): each test gets a fresh copy, on fake
 * timers and a fake clock (a slow runner can't stretch a 20 ms step past a 120 ms dwell), and every slot it made is taken out after
 * it, so no listener is left on the window
 */
let hoverSlots: HoverSlots;
let made: HoverSlot[] = [];
beforeEach(() => {
  jest.useFakeTimers();
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
    hoverSlots = require('../hoverSlots') as HoverSlots;
  });
});
afterEach(() => {
  made.forEach((slot) => slot.remove());
  made = [];
  jest.useRealTimers();
  document.body.innerHTML = '';
});

const holdNearPointer: HoverSlots['holdNearPointer'] = (element, options) => {
  const slot = hoverSlots.holdNearPointer(element, options);
  made.push(slot);
  return slot;
};

/** a 100 x 30 button with its top `top` px down the page */
const buttonAt = (top: number): HTMLElement => {
  const button = document.createElement('button');
  button.getBoundingClientRect = () =>
    ({
      left: 0,
      top,
      right: 100,
      bottom: top + 30,
      width: 100,
      height: 30,
      x: 0,
      y: top,
    } as DOMRect);
  document.body.append(button);
  return button;
};
/** the page's frames and timers run for this long */
const wait = (ms = 50): void => {
  jest.advanceTimersByTime(ms);
};
const moveTo = (x: number, y: number): void => {
  window.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: y }));
};

describe('holdNearPointer', () => {
  it('holds the button the pointer is on at once, the one it heads for as it comes, and one it stops next to', () => {
    const held: boolean[] = [];
    // five rows 40 px apart (10 px between them)
    const slots = [0, 40, 80, 120, 160].map((top, i) =>
      holdNearPointer(buttonAt(top), {
        isBusy: () => false,
        onHold: (isHeld) => {
          held[i] = isHeld;
        },
      }),
    );
    wait();
    // no pointer yet: nothing made
    expect(held.filter(Boolean)).toHaveLength(0);

    // on row 1: only row 1 (resting on a button doesn't make its neighbours)
    moveTo(50, 55);
    wait(200);
    expect(held).toEqual([undefined, true, undefined, undefined, undefined]);

    // off it and heading down for row 2: row 2 is held as the pointer comes (row 1 kept, still within reach)
    moveTo(50, 72);
    wait(20);
    moveTo(50, 76);
    wait();
    expect(held).toEqual([undefined, true, true, undefined, undefined]);

    // far away: all let go
    moveTo(50, 900);
    wait();
    expect(held.filter(Boolean)).toHaveLength(0);

    // after a pause, next to row 4 without coming towards it: row 4 waits for the pointer to stay
    wait(250);
    moveTo(90, 117);
    wait(20);
    expect(held[3]).not.toBe(true);
    wait(150);
    expect(held[3]).toBe(true);

    slots.forEach((slot) => slot.remove());
  });

  it("doesn't take a button added near the pointer as the one it's heading for", () => {
    let isHeld = false;
    // a button far off, so the pointer is followed, and the pointer resting (a check just run)
    const far = holdNearPointer(buttonAt(5000), { isBusy: () => false, onHold: () => undefined });
    wait();
    moveTo(50, 2060);
    wait(20);
    // then a button comes in 60 px below it: past dwelling reach, within approach, and the pointer isn't coming
    const slot = holdNearPointer(buttonAt(2060 + 60), {
      isBusy: () => false,
      onHold: (held) => {
        isHeld = held;
      },
    });
    wait(30);
    expect(isHeld).toBe(false);
    slot.remove();
    far.remove();
  });

  it('keeps a hover that is still running or fading, and holds at most three', () => {
    const held: boolean[] = [];
    let isBusy = false;
    const slots = [0, 40, 80, 120].map((top, i) =>
      holdNearPointer(buttonAt(top), {
        isBusy: () => isBusy,
        onHold: (isHeld) => {
          held[i] = isHeld;
        },
      }),
    );
    moveTo(50, 15);
    wait();
    expect(held[0]).toBe(true);
    // all four running (a quick pass over them): the three nearest the pointer kept
    isBusy = true;
    moveTo(50, 500);
    wait();
    expect(held.filter(Boolean)).toHaveLength(3);
    isBusy = false;
    slots[0].update();
    wait();
    expect(held.filter(Boolean)).toHaveLength(0);
    slots.forEach((slot) => slot.remove());
  });

  it('holds the button the pointer is on even when three others are still fading', () => {
    const held: boolean[] = [];
    // three just passed over (still fading), and the pointer on the fourth
    const slots = [3000, 3040, 3080, 3120].map((top, i) =>
      holdNearPointer(buttonAt(top), {
        isBusy: () => i < 3,
        onHold: (isHeld) => {
          held[i] = isHeld;
        },
      }),
    );
    moveTo(50, 3015);
    wait();
    moveTo(50, 3135);
    wait();
    expect(held[3]).toBe(true);
    expect(held.filter(Boolean)).toHaveLength(3);
    slots.forEach((slot) => slot.remove());
  });

  it('holds a keyboard-focused button wherever the pointer is, and lets it go once focus leaves', () => {
    let isHeld = false;
    const slot = holdNearPointer(buttonAt(6000), {
      isBusy: () => false,
      onHold: (held) => {
        isHeld = held;
      },
    });
    // the pointer far from it
    moveTo(50, 10);
    wait();
    expect(isHeld).toBe(false);
    slot.focus(true);
    // (held once it has kept focus a moment)
    wait(100);
    expect(isHeld).toBe(true);
    slot.focus(false);
    wait();
    expect(isHeld).toBe(false);
    slot.remove();
  });

  it('holds the keyboard-focused button even when three others are still fading', () => {
    const held: boolean[] = [];
    // three just passed over (still fading), and the fourth, far from the pointer, focused from the keyboard
    const slots = [7000, 7040, 7080, 9000].map((top, i) =>
      holdNearPointer(buttonAt(top), {
        isBusy: () => i < 3,
        onHold: (isHeld) => {
          held[i] = isHeld;
        },
      }),
    );
    moveTo(50, 7015);
    wait();
    slots[3].focus(true);
    wait(100);
    expect(held[3]).toBe(true);
    expect(held.filter(Boolean)).toHaveLength(3);
    slots.forEach((slot) => slot.remove());
  });

  it('holds nothing for a focus passing through (Tab held down a table), only the one that stays focused', () => {
    const held: boolean[] = [];
    const told: number[] = [];
    const slots = [0, 40, 80, 120, 160, 200].map((top, i) =>
      holdNearPointer(buttonAt(10000 + top), {
        isBusy: () => false,
        onHold: (isHeld) => {
          held[i] = isHeld;
          if (isHeld) told.push(i);
        },
      }),
    );
    moveTo(50, 10);
    wait(50);
    // a row every 30 ms (key repeat), stopping on the last
    slots.forEach((slot, i) => {
      if (i) slots[i - 1].focus(false);
      slot.focus(true);
      wait(30);
    });
    expect(told).toEqual([]);
    wait(100);
    expect(told).toEqual([5]);
    expect(held[5]).toBe(true);
  });

  it("tells a button it's held in a task of its own, not in the frame's callback (its stage is made there)", () => {
    const raf = window.requestAnimationFrame;
    let isInFrame = false;
    window.requestAnimationFrame = (callback) =>
      raf((t) => {
        isInFrame = true;
        try {
          callback(t);
        } finally {
          isInFrame = false;
        }
      });
    const told: boolean[] = [];
    const slot = holdNearPointer(buttonAt(12000), {
      isBusy: () => false,
      onHold: (isHeld) => {
        if (isHeld) told.push(isInFrame);
      },
    });
    moveTo(50, 12015);
    wait();
    expect(told).toEqual([false]);
    window.requestAnimationFrame = raf;
    slot.remove();
  });

  it('holds a hover from where its own event says the pointer is, with no move before it', () => {
    let isHeld = false;
    // (a pointer that never moved since: the page scrolled under it, say)
    const slot = holdNearPointer(buttonAt(1000), {
      isBusy: () => false,
      onHold: (held) => {
        isHeld = held;
      },
    });
    wait();
    expect(isHeld).toBe(false);
    slot.update([50, 1010]);
    wait();
    expect(isHeld).toBe(true);
    slot.remove();
  });

  it("keeps the pointer resting on a lone button through its effect's re-run (its slot taken out and put back)", () => {
    let isHeld = false;
    const onHold = (held: boolean): void => {
      isHeld = held;
    };
    const button = buttonAt(14000);
    const slot = holdNearPointer(button, { isBusy: () => false, onHold });
    moveTo(50, 14010);
    wait();
    expect(isHeld).toBe(true);
    // the page's last slot out (let go), and back at once: the pointer hasn't moved, and it's held again
    slot.remove();
    expect(isHeld).toBe(false);
    holdNearPointer(button, { isBusy: () => false, onHold });
    wait();
    expect(isHeld).toBe(true);
  });

  it('forgets the pointer once the page has had no slots for a while (it was not followed meanwhile)', () => {
    let isHeld = false;
    const onHold = (held: boolean): void => {
      isHeld = held;
    };
    const button = buttonAt(15000);
    const slot = holdNearPointer(button, { isBusy: () => false, onHold });
    moveTo(50, 15010);
    wait();
    expect(isHeld).toBe(true);
    slot.remove();
    wait(1500);
    holdNearPointer(button, { isBusy: () => false, onHold });
    wait();
    expect(isHeld).toBe(false);
  });
});

describe('followKeyboardFocus', () => {
  /** a slot that only records what it's told */
  const fakeSlot = (): HoverSlot & { focus: jest.Mock } => ({
    update: jest.fn(),
    focus: jest.fn(),
    remove: jest.fn(),
  });
  /** a button whose focus is from the keyboard (`:focus-visible`) or not (a click's) */
  const buttonWith = (isKeyboard: () => boolean): HTMLButtonElement => {
    const button = document.createElement('button');
    const matches = button.matches.bind(button);
    button.matches = (selector: string) =>
      selector === ':focus-visible' ? isKeyboard() : matches(selector);
    document.body.append(button);
    return button;
  };

  it('plays on a keyboard focus and ends on blur, holding its slot meanwhile', () => {
    const button = buttonWith(() => true);
    const slot = fakeSlot();
    const onChange = jest.fn();
    const keyboard = hoverSlots.followKeyboardFocus(button, slot, onChange);
    expect(onChange).not.toHaveBeenCalled();

    button.focus();
    expect(keyboard.isFocused()).toBe(true);
    expect(slot.focus).toHaveBeenLastCalledWith(true);
    expect(onChange).toHaveBeenLastCalledWith(true);

    button.blur();
    expect(keyboard.isFocused()).toBe(false);
    expect(slot.focus).toHaveBeenLastCalledWith(false);
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(onChange).toHaveBeenCalledTimes(2);
    keyboard.stop();
    button.remove();
  });

  it("doesn't play on a click's focus (not :focus-visible), nor end anything on its blur", () => {
    const button = buttonWith(() => false);
    const slot = fakeSlot();
    const onChange = jest.fn();
    const keyboard = hoverSlots.followKeyboardFocus(button, slot, onChange);
    button.focus();
    button.blur();
    expect(keyboard.isFocused()).toBe(false);
    expect(slot.focus).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    keyboard.stop();
    button.remove();
  });

  it('plays at once for a button already focused from the keyboard before its hover was in', () => {
    const button = buttonWith(() => true);
    button.focus();
    const slot = fakeSlot();
    const onChange = jest.fn();
    const keyboard = hoverSlots.followKeyboardFocus(button, slot, onChange);
    expect(keyboard.isFocused()).toBe(true);
    expect(onChange).toHaveBeenCalledWith(true);
    keyboard.stop();
    button.blur();
    button.remove();
  });

  it('follows nothing once stopped', () => {
    const button = buttonWith(() => true);
    const slot = fakeSlot();
    const onChange = jest.fn();
    hoverSlots.followKeyboardFocus(button, slot, onChange).stop();
    button.focus();
    button.blur();
    expect(slot.focus).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    button.remove();
  });

  it('treats a browser without :focus-visible as no keyboard focus', () => {
    const button = buttonWith(() => {
      throw new SyntaxError("':focus-visible' is not a valid selector");
    });
    const onChange = jest.fn();
    const keyboard = hoverSlots.followKeyboardFocus(button, fakeSlot(), onChange);
    button.focus();
    expect(onChange).not.toHaveBeenCalled();
    keyboard.stop();
    button.blur();
    button.remove();
  });
});
