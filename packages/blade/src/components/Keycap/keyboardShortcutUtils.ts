import type { KeyboardPlatform } from './types';

type KeyLabel = {
  /** What the cap shows */
  label: string;
  /** What a screen reader says */
  spokenLabel: string;
};

const namedKeys: Record<string, Record<KeyboardPlatform, KeyLabel>> = {
  mod: {
    mac: { label: '⌘', spokenLabel: 'Command' },
    windows: { label: 'Ctrl', spokenLabel: 'Control' },
  },
  alt: {
    mac: { label: '⌥', spokenLabel: 'Option' },
    windows: { label: 'Alt', spokenLabel: 'Alt' },
  },
  shift: {
    mac: { label: '⇧', spokenLabel: 'Shift' },
    windows: { label: 'Shift', spokenLabel: 'Shift' },
  },
  ctrl: {
    mac: { label: '⌃', spokenLabel: 'Control' },
    windows: { label: 'Ctrl', spokenLabel: 'Control' },
  },
  enter: {
    mac: { label: '↵', spokenLabel: 'Enter' },
    windows: { label: 'Enter', spokenLabel: 'Enter' },
  },
  esc: {
    mac: { label: 'Esc', spokenLabel: 'Escape' },
    windows: { label: 'Esc', spokenLabel: 'Escape' },
  },
  delete: {
    mac: { label: 'Del', spokenLabel: 'Delete' },
    windows: { label: 'Del', spokenLabel: 'Delete' },
  },
  backspace: {
    mac: { label: '⌫', spokenLabel: 'Backspace' },
    windows: { label: 'Backspace', spokenLabel: 'Backspace' },
  },
  tab: {
    mac: { label: 'Tab', spokenLabel: 'Tab' },
    windows: { label: 'Tab', spokenLabel: 'Tab' },
  },
  up: {
    mac: { label: '↑', spokenLabel: 'Up arrow' },
    windows: { label: '↑', spokenLabel: 'Up arrow' },
  },
  down: {
    mac: { label: '↓', spokenLabel: 'Down arrow' },
    windows: { label: '↓', spokenLabel: 'Down arrow' },
  },
  left: {
    mac: { label: '←', spokenLabel: 'Left arrow' },
    windows: { label: '←', spokenLabel: 'Left arrow' },
  },
  right: {
    mac: { label: '→', spokenLabel: 'Right arrow' },
    windows: { label: '→', spokenLabel: 'Right arrow' },
  },
};

// Modifier order by OS convention: Mac ⌃ ⌥ ⇧ ⌘, Windows Ctrl Alt Shift.
// On Windows, mod and ctrl are the same key.
const modifierOrder: Record<KeyboardPlatform, Record<string, number>> = {
  mac: { ctrl: 0, alt: 1, shift: 2, mod: 3 },
  windows: { mod: 0, ctrl: 0, alt: 1, shift: 2 },
};

/**
 * Puts modifiers first, in the OS order, then the other keys in the order given.
 * On Windows, `mod` and `ctrl` both show Ctrl, so Ctrl shows once.
 */
const sortKeys = (keys: string[], platform: KeyboardPlatform): string[] => {
  const order = modifierOrder[platform];
  const modifiers = keys
    .filter((key) => key.toLowerCase() in order)
    // a stable sort keeps the given order for keys with the same rank
    .sort((a, b) => order[a.toLowerCase()] - order[b.toLowerCase()])
    .filter(
      (key, index, sorted) =>
        index === 0 || order[key.toLowerCase()] !== order[sorted[index - 1].toLowerCase()],
    );
  const otherKeys = keys.filter((key) => !(key.toLowerCase() in order));
  return [...modifiers, ...otherKeys];
};

/**
 * Returns the cap label and the spoken label of one key.
 * A single letter shows in upper case, as printed on a keyboard. Any other key shows as given.
 */
const getKeyLabel = (key: string, platform: KeyboardPlatform): KeyLabel => {
  const namedKey = namedKeys[key.toLowerCase()];
  if (namedKey) {
    return namedKey[platform];
  }
  const label = key.length === 1 ? key.toUpperCase() : key;
  return { label, spokenLabel: label };
};

/**
 * One spoken label for the whole combo, for example "Command K".
 */
const getSpokenLabel = (keys: string[], platform: KeyboardPlatform): string =>
  sortKeys(keys, platform)
    .map((key) => getKeyLabel(key, platform).spokenLabel)
    .join(' ');

/**
 * On Windows, `mod` and `ctrl` are the same key, so either name presses the Ctrl cap.
 */
const toPressName = (key: string, platform: KeyboardPlatform): string => {
  const name = key.toLowerCase();
  return platform === 'windows' && name === 'mod' ? 'ctrl' : name;
};

const isKeyPressed = (key: string, pressedKeys: string[], platform: KeyboardPlatform): boolean =>
  pressedKeys.some(
    (pressedKey) => toPressName(pressedKey, platform) === toPressName(key, platform),
  );

type NavigatorWithUserAgentData = Navigator & { userAgentData?: { platform?: string } };

/**
 * Reads the platform from User-Agent Client Hints, then `navigator.platform`.
 * Returns `false` when there is no navigator, for example on the server.
 */
const isApplePlatform = (): boolean => {
  if (typeof navigator === 'undefined') {
    return false;
  }
  const platform =
    // `||` on purpose: an empty platform string falls through to the next source.
    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
    (navigator as NavigatorWithUserAgentData).userAgentData?.platform || navigator.platform || '';
  return /Mac|iPhone|iPad|macOS|iOS/.test(platform);
};

export { getKeyLabel, getSpokenLabel, sortKeys, isKeyPressed, isApplePlatform };
