import React from 'react';
import type { ButtonRayProps } from './types';
import { BUTTON_RAY_STATES } from './types';
import { useLazyLayer } from '../useLazyLayer';
import { loadRay } from '../Ray/loadRay';

/**
 * The layer (with the strip it draws: rayStrip, no engine or comp), and with it Ray's code with his film for this action, fetched
 * alongside, not once the layer is in (fetched once a page and shared; a failure is the layer's to report as it asks again)
 */
const loadLayer = (
  variant: ButtonRayProps['variant'],
): Promise<React.ComponentType<ButtonRayProps>> => {
  void loadRay(BUTTON_RAY_STATES[variant]);
  return import('./ButtonRayLayer').then(({ ButtonRayLayer }) => ButtonRayLayer);
};

/**
 * ButtonRay: Button's Ray hover (`hoverEffect="ray-…"`; internal; web). Its layer (Ray, his films, the RazorSense strip and the
 * text wash: ButtonRayLayer) and what it plays are fetched only once the pointer comes near the button or a keyboard focuses it
 * (useLazyLayer), so a Button without it doesn't carry Ray's runtime, and one nobody goes near downloads none of it.
 */
const ButtonRay = (props: ButtonRayProps): React.ReactElement | null => {
  const { Layer, markerRef } = useLazyLayer(() => loadLayer(props.variant), props.isEnabled, 'ray');
  return Layer ? <Layer {...props} /> : <span ref={markerRef} hidden />;
};

export { ButtonRay };
