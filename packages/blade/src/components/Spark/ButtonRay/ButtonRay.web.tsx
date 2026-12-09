import React from 'react';
import type { ButtonRayProps } from './types';
import { BUTTON_RAY_STATES } from './types';
import { loadButtonRayComp } from './comps';
import { useLazyLayer } from '../useLazyLayer';
import { loadFreshEngine } from '../RazorSenseEngine/loadFreshEngine';
import { loadRay } from '../Ray/loadRay';
import { useTheme } from '~components/BladeProvider';

/**
 * The layer, and with it what it plays: the engine, the strip's comp for this color scheme, and Ray's code with his film for this
 * action are fetched alongside, not once the layer is in (each is fetched once a page and shared; a failure is the layer's to
 * report as it asks for them again)
 */
const loadLayer = (
  variant: ButtonRayProps['variant'],
  mode: 'light' | 'dark',
): Promise<React.ComponentType<ButtonRayProps>> => {
  void loadFreshEngine().catch(() => undefined);
  void loadButtonRayComp(mode).catch(() => undefined);
  void loadRay(BUTTON_RAY_STATES[variant]);
  return import('./ButtonRayLayer').then(({ ButtonRayLayer }) => ButtonRayLayer);
};

/**
 * ButtonRay: Button's Ray hover (`hoverEffect="ray-…"`; internal; web). Its layer (Ray, his films, the RazorSense strip and the
 * text wash: ButtonRayLayer) and what it plays are fetched only once the pointer comes near the button or a keyboard focuses it
 * (useLazyLayer), so a Button without it doesn't carry Ray's runtime, and one nobody goes near downloads none of it.
 */
const ButtonRay = (props: ButtonRayProps): React.ReactElement | null => {
  const { colorScheme } = useTheme();
  const mode = colorScheme === 'dark' ? 'dark' : 'light';
  const { Layer, markerRef } = useLazyLayer(
    () => loadLayer(props.variant, mode),
    props.isEnabled,
    'ray',
  );
  return Layer ? <Layer {...props} /> : <span ref={markerRef} hidden />;
};

export { ButtonRay };
