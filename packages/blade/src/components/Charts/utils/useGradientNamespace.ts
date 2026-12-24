import React from 'react';
import { useId } from '~utils/useId';

/**
 * A gradient id namespace, unique per chart, made of letters and digits only so it is safe in
 * `url(#…)`. Without it, two charts on a page emit gradients with one id and every `url(#…)` fill
 * resolves to the first chart's. `React.useId` where React has it (React 18 and later): it is set
 * on the first render, and the server and the browser agree on it. React 17 has no `React.useId`,
 * so Blade's `useId` stands in, with `prefix`: its id is set after the first render.
 */
const useGradientNamespace = (prefix: string): string => {
  const reactUseId = ((React as unknown) as { useId?: () => string }).useId;
  // The branch depends on the React version only, so it is the same on every render.
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const id = reactUseId ? reactUseId() : useId(prefix);
  return id.replace(/[^a-zA-Z0-9]/g, '');
};

export { useGradientNamespace };
