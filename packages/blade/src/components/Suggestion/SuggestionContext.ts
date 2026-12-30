import React from 'react';
import type { SuggestionContextType } from './types';

/**
 * Set by SuggestionGroup for each suggestion: chip or row, its number in a stack, and the
 * group's handler and disabled state. Outside a group a suggestion is a chip on its own.
 */
const SuggestionContext = React.createContext<SuggestionContextType>({ variant: 'chip' });

export { SuggestionContext };
