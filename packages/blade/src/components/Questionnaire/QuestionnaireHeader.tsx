import React from 'react';
import type { QuestionnaireQuestion } from './types';
import BaseBox from '~components/Box/BaseBox';
import { IconButton } from '~components/Button/IconButton';
import { ChevronLeftIcon, ChevronRightIcon } from '~components/Icons';
import { Text } from '~components/Typography';

type QuestionnaireHeaderProps = {
  question: QuestionnaireQuestion;
  titleId: string;
  descriptionId: string;
  index: number;
  count: number;
  canGoBack: boolean;
  canGoForward: boolean;
  onBack: () => void;
  onForward: () => void;
};

/**
 * Internal: the question, and "1 of 2" with arrows when there is more than one
 */
const QuestionnaireHeader = ({
  question,
  titleId,
  descriptionId,
  index,
  count,
  canGoBack,
  canGoForward,
  onBack,
  onForward,
}: QuestionnaireHeaderProps): React.ReactElement => (
  <BaseBox display="flex" flexDirection="row" alignItems="flex-start" gap="spacing.4">
    <BaseBox display="flex" flexDirection="column" gap="spacing.1" flex={1} minWidth="0px">
      <BaseBox id={titleId}>
        <Text weight="semibold" color="surface.text.gray.normal" wordBreak="break-word">
          {question.title}
        </Text>
      </BaseBox>
      {question.description ? (
        <BaseBox id={descriptionId}>
          <Text size="small" color="surface.text.gray.muted" wordBreak="break-word">
            {question.description}
          </Text>
        </BaseBox>
      ) : null}
    </BaseBox>
    {count > 1 ? (
      <BaseBox
        display="flex"
        flexDirection="row"
        alignItems="center"
        gap="spacing.2"
        flexShrink={0}
        height="20px"
      >
        <IconButton
          icon={ChevronLeftIcon}
          accessibilityLabel="Previous question"
          isDisabled={!canGoBack}
          onClick={onBack}
        />
        <Text variant="caption" size="small" color="surface.text.gray.muted">
          {index + 1} of {count}
        </Text>
        <IconButton
          icon={ChevronRightIcon}
          accessibilityLabel="Next question"
          isDisabled={!canGoForward}
          onClick={onForward}
        />
      </BaseBox>
    ) : null}
  </BaseBox>
);

export { QuestionnaireHeader };
