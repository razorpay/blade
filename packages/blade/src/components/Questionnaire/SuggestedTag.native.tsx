import React from 'react';
import { View } from 'react-native';
import { badgeHeight } from '~components/Badge/badgeTokens';
import { useTheme } from '~components/BladeProvider';
import { Text } from '~components/Typography';

/**
 * Internal: the "Suggested" tag, in the same line of text as the option's title
 */
const SuggestedTag = ({ isMuted }: { isMuted: boolean }): React.ReactElement => {
  const { theme } = useTheme();
  return (
    <View
      style={{
        justifyContent: 'center',
        height: badgeHeight.small,
        paddingHorizontal: theme.spacing[1] + theme.spacing[2],
        borderRadius: theme.border.radius.max,
        backgroundColor: theme.colors.feedback.background.neutral.subtle,
      }}
    >
      <Text
        size="xsmall"
        weight="medium"
        color={isMuted ? 'surface.text.gray.disabled' : 'feedback.text.neutral.intense'}
      >
        Suggested
      </Text>
    </View>
  );
};

export { SuggestedTag };
