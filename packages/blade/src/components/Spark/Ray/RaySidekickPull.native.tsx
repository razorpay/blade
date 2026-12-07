import type { RaySidekickPullProps } from './types';
import { throwBladeError } from '~utils/logger';

const RaySidekickPull = (_props: RaySidekickPullProps): null => {
  throwBladeError({
    message: 'RaySidekickPull is not yet implemented for React Native',
    moduleName: 'RaySidekickPull',
  });
  return null;
};

export { RaySidekickPull };
