import React from 'react';
import { ScrollView } from 'react-native';
import type { SuggestionScrollProps } from './types';
import { useTheme } from '~components/BladeProvider';

/**
 * One line of chips that scrolls sideways. React Native has no alpha mask in Blade, so the edges
 * don't fade here.
 */
const SuggestionScroll = ({ children }: SuggestionScrollProps): React.ReactElement => {
  const { theme } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ flexDirection: 'row', gap: theme.spacing[3] }}
    >
      {children}
    </ScrollView>
  );
};

export { SuggestionScroll };
