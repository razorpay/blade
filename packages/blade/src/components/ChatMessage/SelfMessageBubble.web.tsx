import React from 'react';
import type { CommonChatMessageProps } from './types';
import { chatMessageToken } from './token';
import BaseBox from '~components/Box/BaseBox';
import { FormHint } from '~components/Form/FormHint';

const SelfMessageBubble = ({
  children,
  validationState,
  errorText = 'Message not sent. Tap to retry.',
  isChildText,
}: Pick<CommonChatMessageProps, 'children' | 'validationState' | 'errorText'> & {
  // is child is text then only add padding otherwise no need to add padding
  isChildText: boolean;
}): React.ReactElement => {
  const isError = validationState === 'error';

  return (
    <BaseBox display="flex" flexDirection="column">
      <BaseBox
        backgroundColor={chatMessageToken.self.backgroundColor.default}
        paddingX={isChildText ? chatMessageToken.self.paddingX : 'spacing.0'}
        paddingY={isChildText ? chatMessageToken.self.paddingY : 'spacing.0'}
        borderRadius={chatMessageToken.self.borderRadius}
        width="fit-content"
        height="auto"
        alignSelf="flex-end"
      >
        {children}
      </BaseBox>
      <BaseBox alignSelf="flex-end">
        {isError && <FormHint type="error" errorText={errorText} size="small" />}
      </BaseBox>
    </BaseBox>
  );
};

export { SelfMessageBubble };
