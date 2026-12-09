import React from 'react';
import type { ButtonRazorSenseProps } from './types';
import { buttonSenseVariant, isSquare } from './compVariant';
import { loadButtonSenseComp } from './comps';
import { useLazyLayer } from '../useLazyLayer';
import { loadFreshEngine } from '../RazorSenseEngine/loadFreshEngine';
import { useTheme } from '~components/BladeProvider';

/**
 * The layer, and with it what it plays: the engine and the one comp this button draws (its color scheme's, wide or square) are
 * fetched alongside, not once the layer is in (each is fetched once a page and shared; a failure is the layer's to report as it
 * asks for them again)
 */
const loadLayer = (
  mode: 'light' | 'dark',
  button: HTMLElement | null,
): Promise<React.ComponentType<ButtonRazorSenseProps>> => {
  void loadFreshEngine().catch(() => undefined);
  void loadButtonSenseComp(buttonSenseVariant(mode, Boolean(button && isSquare(button)))).catch(
    () => undefined,
  );
  return import('./ButtonRazorSenseLayer').then(
    ({ ButtonRazorSenseLayer }) => ButtonRazorSenseLayer,
  );
};

/**
 * ButtonRazorSense: Button's `hoverEffect="razorsense"` (internal; web). Its layer (ButtonRazorSenseLayer), the engine and its
 * comp are fetched only once the pointer comes near the button or a keyboard focuses it (useLazyLayer), so a Button without it
 * doesn't carry it, and one nobody goes near downloads none of it.
 */
const ButtonRazorSense = (props: ButtonRazorSenseProps): React.ReactElement | null => {
  const { colorScheme } = useTheme();
  const mode = colorScheme === 'dark' ? 'dark' : 'light';
  const { Layer, markerRef } = useLazyLayer(
    (button) => loadLayer(mode, button),
    props.isEnabled,
    'razorsense',
  );
  return Layer ? <Layer {...props} /> : <span ref={markerRef} hidden />;
};

export { ButtonRazorSense };
