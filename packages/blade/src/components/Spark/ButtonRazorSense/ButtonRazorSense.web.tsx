import React from 'react';
import type { ButtonRazorSenseProps } from './types';
import { useLazyLayer } from '../useLazyLayer';
import { loadFreshEngine } from '../RazorSenseEngine/loadFreshEngine';

/**
 * The layer, and with it what it plays: the engine and the comps are fetched alongside, not once the layer is in (each is fetched
 * once a page and shared; a failure is the layer's to report as it asks for them again)
 */
const loadLayer = (): Promise<React.ComponentType<ButtonRazorSenseProps>> => {
  void loadFreshEngine().catch(() => undefined);
  void import('./comps').catch(() => undefined);
  return import('./ButtonRazorSenseLayer').then(
    ({ ButtonRazorSenseLayer }) => ButtonRazorSenseLayer,
  );
};

/**
 * ButtonRazorSense: Button's `hoverEffect="razorsense"` (internal; web). Its layer (ButtonRazorSenseLayer), the engine and its
 * comps are fetched only once the pointer comes near the button or a keyboard focuses it (useLazyLayer), so a Button without it
 * doesn't carry it, and one nobody goes near downloads none of it.
 */
const ButtonRazorSense = (props: ButtonRazorSenseProps): React.ReactElement | null => {
  const { Layer, markerRef } = useLazyLayer(loadLayer, props.isEnabled, 'razorsense');
  return Layer ? <Layer {...props} /> : <span ref={markerRef} hidden />;
};

export { ButtonRazorSense };
