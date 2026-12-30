import React from 'react';
import { SuggestedTag } from './SuggestedTag';
import type { QuestionnaireOption } from './types';
import { EditIcon } from '~components/Icons';
import { Text } from '~components/Typography';
import { castWebType } from '~utils';
import { getPlatformType } from '~utils/getPlatformType';

/**
 * Internal: what the small key before a row's text shows, its number or a pencil
 */
const QuestionnaireRowKey = ({
  number,
  isMuted,
}: {
  number?: number;
  isMuted: boolean;
}): React.ReactElement =>
  number === undefined ? (
    <EditIcon
      size="small"
      color={isMuted ? 'surface.icon.gray.disabled' : 'surface.icon.gray.muted'}
    />
  ) : (
    <Text
      variant="caption"
      size="small"
      color={isMuted ? 'surface.text.gray.disabled' : 'surface.text.gray.muted'}
    >
      {number}
    </Text>
  );

/**
 * Internal: an option's title, "Suggested" tag and description. It is one run of text, so that it
 * can also be the label of a checkbox, which is a paragraph.
 */
const QuestionnaireRowLabel = ({
  title,
  description,
  isSuggested,
  isMuted,
}: Pick<QuestionnaireOption, 'title' | 'description' | 'isSuggested'> & {
  isMuted: boolean;
}): React.ReactElement => {
  const isNative = getPlatformType() === 'react-native';
  return (
    <>
      <Text
        as="span"
        color={isMuted ? 'surface.text.gray.disabled' : 'surface.text.gray.normal'}
        wordBreak="break-word"
        // on the title rather than the tag, so a tag that wraps starts at the edge
        marginRight={isSuggested && !isNative ? 'spacing.2' : undefined}
      >
        {title}
      </Text>
      {isSuggested ? (
        <>
          {' '}
          <SuggestedTag isMuted={isMuted} />
        </>
      ) : null}
      {description ? (
        <>
          {isNative ? '\n' : ' '}
          <Text
            as="span"
            size="small"
            color={isMuted ? 'surface.text.gray.disabled' : 'surface.text.gray.muted'}
            wordBreak="break-word"
            // on React Native the line break above does this
            display={isNative ? undefined : castWebType('block')}
            marginTop={isNative ? undefined : 'spacing.1'}
          >
            {description}
          </Text>
        </>
      ) : null}
    </>
  );
};

export { QuestionnaireRowKey, QuestionnaireRowLabel };
