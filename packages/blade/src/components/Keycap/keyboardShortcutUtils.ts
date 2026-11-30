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
  keys.map((key) => getKeyLabel(key, platform).spokenLabel).join(' ');

const isKeyPressed = (key: string, pressedKeys: string[]): boolean =>
  pressedKeys.some((pressedKey) => pressedKey.toLowerCase() === key.toLowerCase());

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

export { getKeyLabel, getSpokenLabel, isKeyPressed, isApplePlatform };
