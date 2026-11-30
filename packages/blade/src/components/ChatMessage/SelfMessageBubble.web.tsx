import React from 'react';
import styled from 'styled-components';
import type { CommonChatMessageProps } from './types';
import { chatMessageToken } from './token';
import BaseBox from '~components/Box/BaseBox';
import { FormHint } from '~components/Form/FormHint';
import { makeBorderSize } from '~utils/makeBorderSize';

const StyledSelfMessageBubble = styled(BaseBox)(() => {
  const corner = makeBorderSize(chatMessageToken.self.web.borderRadius.corner);
  const tail = makeBorderSize(chatMessageToken.self.web.borderRadius.tail);
  return { borderRadius: `${corner} ${corner} ${tail} ${corner}` };
});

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
      <StyledSelfMessageBubble
        backgroundColor={chatMessageToken.self.web.backgroundColor}
        padding={isChildText ? chatMessageToken.self.web.padding : 'spacing.0'}
        width="fit-content"
        height="auto"
        alignSelf="flex-end"
        border="thin"
        borderColor="surface.border.gray.muted"
      >
        {children}
      </StyledSelfMessageBubble>
      <BaseBox alignSelf="flex-end">
        {isError && <FormHint type="error" errorText={errorText} size="small" />}
      </BaseBox>
    </BaseBox>
  );
};

export { SelfMessageBubble };
