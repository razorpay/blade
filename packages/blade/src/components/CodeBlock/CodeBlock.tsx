import React from 'react';
import { CodeBlockScroll, codeBlockTextStyle, toDisplayCode } from './CodeBlockScroll';
import { useCodeBlockCopy } from './useCodeBlockCopy';
import { CodeBlockCopyPop } from './CodeBlockCopyPop';
import { codeBlockColors, codeBlockSpacing, codeBlockTitleSize } from './codeBlockTokens';
import type { CodeBlockProps } from './types';
import BaseBox from '~components/Box/BaseBox';
import { getStyledProps } from '~components/Box/styledProps';
import { IconButton } from '~components/Button/IconButton';
import { CheckIcon, CopyIcon } from '~components/Icons';
import type { IconComponent } from '~components/Icons';
import { BaseText } from '~components/Typography/BaseText';
import { Text } from '~components/Typography';
import { useTheme } from '~components/BladeProvider';
import getIn from '~utils/lodashButBetter/get';
import { makeAccessible } from '~utils/makeAccessible';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';

const CodeBlockCopiedContext = React.createContext(false);

/**
 * The copy button's icon: copy, or a check mark just after copying. It is one stable component
 * that reads the state from context, so only the icon animates and the button keeps its focus.
 */
const CodeBlockCopyIcon: IconComponent = (props) => {
  const isCopied = React.useContext(CodeBlockCopiedContext);
  const Icon = isCopied ? CheckIcon : CopyIcon;
  return (
    <CodeBlockCopyPop isCopied={isCopied}>
      <Icon {...props} />
    </CodeBlockCopyPop>
  );
};

// line numbers and code share these, so each number lines up with its line
const codeTextProps = {
  fontFamily: 'code',
  fontSize: 75,
  fontWeight: 'regular',
  lineHeight: 75,
  letterSpacing: 100,
} as const;

const _CodeBlock = ({
  code,
  title,
  language,
  size = 'medium',
  color = 'neutral',
  showLineNumbers = true,
  showHeader = true,
  onCopy,
  testID,
  ...rest
}: CodeBlockProps): React.ReactElement => {
  const { theme } = useTheme();
  const colors = codeBlockColors[color];
  const borderColor: string = getIn(theme.colors, colors.border);
  // a final line break ends the last line rather than starting an empty one
  const lineCount = code.replace(/\n$/, '').split('\n').length;
  const { canCopy, isCopied, copy } = useCodeBlockCopy({ code, onCopy });
  const hasHeader = showHeader && Boolean(title || language || canCopy);

  return (
    <BaseBox
      display="flex"
      flexDirection="column"
      backgroundColor={colors.background}
      borderWidth="thin"
      borderRadius="medium"
      overflow="hidden"
      style={{ borderColor }}
      {...metaAttribute({ name: MetaConstants.CodeBlock, testID })}
      {...getStyledProps(rest)}
      {...makeAnalyticsAttribute(rest)}
    >
      {hasHeader ? (
        <BaseBox
          display="flex"
          flexDirection="row"
          alignItems="center"
          gap="spacing.3"
          paddingY="spacing.2"
          paddingLeft="spacing.4"
          paddingRight="spacing.3"
          borderBottomWidth="thin"
          style={{ borderBottomColor: borderColor }}
        >
          <BaseBox flex={1} minWidth="0px">
            {title ? (
              <Text
                size={codeBlockTitleSize[size]}
                weight="medium"
                color={colors.title}
                truncateAfterLines={1}
              >
                {title}
              </Text>
            ) : null}
          </BaseBox>
          {language ? (
            <Text variant="caption" size="small" color="surface.text.gray.muted">
              {language}
            </Text>
          ) : null}
          {canCopy ? (
            <CodeBlockCopiedContext.Provider value={isCopied}>
              <IconButton
                icon={CodeBlockCopyIcon}
                size="small"
                emphasis="intense"
                accessibilityLabel={isCopied ? 'Copied' : 'Copy code'}
                onClick={copy}
              />
            </CodeBlockCopiedContext.Provider>
          ) : null}
        </BaseBox>
      ) : null}
      <BaseBox display="flex" flexDirection="row" gap="spacing.4" {...codeBlockSpacing[size]}>
        {showLineNumbers ? (
          <BaseBox {...makeAccessible({ hidden: true })}>
            <BaseText
              {...codeTextProps}
              color="surface.text.gray.disabled"
              textAlign="right"
              style={codeBlockTextStyle}
            >
              {Array.from({ length: lineCount }, (_, index) => index + 1).join('\n')}
            </BaseText>
          </BaseBox>
        ) : null}
        <CodeBlockScroll>
          <BaseText {...codeTextProps} color={colors.code} style={codeBlockTextStyle}>
            {toDisplayCode(code)}
          </BaseText>
        </CodeBlockScroll>
      </BaseBox>
    </BaseBox>
  );
};

/**
 * Shows code, JSON or terminal output as plain text, with a header (title, language and a copy
 * button) and line numbers. Use `color="negative"` for errors.
 *
 * @example
 * ```tsx
 * <CodeBlock title="refund.json" language="json" code={JSON.stringify(refund, null, 2)} />
 * ```
 */
const CodeBlock = assignWithoutSideEffects(_CodeBlock, {
  componentId: MetaConstants.CodeBlock,
});

export { CodeBlock };
