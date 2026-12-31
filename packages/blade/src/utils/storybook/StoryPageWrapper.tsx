import React from 'react';
import { Controls, Primary, Stories } from '@storybook/addon-docs/blocks';
import dedent from 'dedent';
import styled from 'styled-components';
import { SandboxHighlighter } from './Sandbox/SandpackEditor';
import { componentData } from './componentStatusData';
import BaseBox from '~components/Box/BaseBox';
import { Alert } from '~components/Alert';
import { BladeProvider } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';
import { Box } from '~components/Box';
import type { HeadingProps } from '~components/Typography';
import { Display, Heading, Text } from '~components/Typography';
import { VisuallyHidden } from '~components/VisuallyHidden';
import { AnnouncementIcon, CheckIcon, CopyIcon, FigmaIcon, FileTextIcon } from '~components/Icons';
import { Button } from '~components/Button';

const Subtitle = (props: HeadingProps): React.ReactElement => {
  return (
    <Heading color="surface.text.gray.subtle" size="medium" weight="regular" as="span" {...props} />
  );
};

type StoryPageWrapperTypes = {
  figmaURL?: string;
  codeUrl?: string;
  argTableComponent?: unknown;
  componentDescription: string;
  propsDescription?: string;
  componentName: string;
  children?: React.ReactNode;
  note?: React.ReactChild;
  showStorybookControls?: boolean;
  showDefaultExample?: boolean;
  showArgsTable?: boolean;
  /**
   * Use this to override default API decision link generated from componentName
   */
  apiDecisionLink?: string | null;
  /**
   * Use this to override default imports
   */
  imports?: string;
  /**
   * Use this to override default API decision component name
   */
  apiDecisionComponentName?: string;
};

// Global Styles are not applied by default on `.mdx` pages of storybook. So just overriding few global styles here which are applied to both, stories and guide pages
const WithGlobalStyles = styled(BaseBox)`
  hr {
    border: none;
    border-top: 1px solid rgba(0, 0, 0, 0.1);
    clear: both;
    margin-bottom: 1.25rem;
  }

  table.props-table {
    border-collapse: collapse;
  }
  table.props-table tr:nth-of-type(2n) {
    background-color: #f8f8f8;
  }
  table.props-table td {
    vertical-align: top;
    border: 1px solid rgba(0, 0, 0, 0.1);
    color: rgb(19, 38, 68);
    margin: 0;
    padding: 6px 13px;
  }
`;

const ImportSnippet = ({ code }: { code: string }): React.ReactElement => {
  const [status, setStatus] = React.useState<'idle' | 'copied' | 'error'>('idle');

  React.useEffect(() => {
    if (status !== 'copied') return undefined;
    const timer = setTimeout(() => setStatus('idle'), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  const copyImports = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(dedent(code));
      setStatus('copied');
    } catch {
      setStatus('error');
    }
  };

  return (
    <>
      <Box
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        flexWrap="wrap"
        gap="spacing.3"
      >
        <Heading size="xlarge">Imports</Heading>
        <Button
          variant="tertiary"
          size="small"
          icon={status === 'copied' ? CheckIcon : CopyIcon}
          onClick={copyImports}
        >
          {status === 'copied' ? 'Copied' : 'Copy imports'}
        </Button>
      </Box>
      <div role="status">
        {status === 'copied' ? <VisuallyHidden>Imports copied to clipboard.</VisuallyHidden> : null}
        {status === 'error' ? (
          <Text size="small">Copy failed. Select and copy the code below.</Text>
        ) : null}
      </div>
      <SandboxHighlighter showLineNumbers={false} showTabs={false}>
        {code}
      </SandboxHighlighter>
    </>
  );
};

const StoryPageWrapper = (props: StoryPageWrapperTypes): React.ReactElement => {
  React.useEffect(() => {
    // Storybook renders inside iframe so by default it doesn't support scrolling to the sections.
    // So we manually read location.hash of parent window and scroll to that section on load
    if (window.top?.location.hash) {
      document.querySelector(window.top.location.hash)?.scrollIntoView();
    }
  }, []);

  const componentMetaInfo = componentData.find(
    (componentInfo) => componentInfo.name === props.componentName,
  );

  const { showStorybookControls = true, showArgsTable = true, showDefaultExample = true } = props;

  return (
    <BladeProvider themeTokens={bladeTheme}>
      <WithGlobalStyles>
        <Display size="small" marginBottom="spacing.3">
          {props.componentName}
        </Display>
        <Box marginBottom="spacing.4" paddingLeft="spacing.1">
          <Subtitle>{props.componentDescription}</Subtitle>
        </Box>
        <Box paddingBottom="spacing.4" display="flex" gap="spacing.4" marginBottom="spacing.6">
          {componentMetaInfo?.frameworks.react?.releasedIn ? (
            <Button
              href={`https://github.com/razorpay/blade/releases/tag/%40razorpay%2Fblade%40${componentMetaInfo.frameworks.react.releasedIn}`}
              variant="tertiary"
              icon={AnnouncementIcon}
              target="_blank"
            >
              Released In: v{componentMetaInfo.frameworks.react.releasedIn}
            </Button>
          ) : null}
          {props.figmaURL ? (
            <Button href={props.figmaURL} variant="tertiary" icon={FigmaIcon} target="_blank">
              View on Figma
            </Button>
          ) : null}
          {props.codeUrl ? (
            <Button href={props.codeUrl} variant="tertiary" icon={FileTextIcon} target="_blank">
              View Storybook file
            </Button>
          ) : null}
          {props.apiDecisionLink === '' || props.apiDecisionLink === null ? null : (
            <Button
              href={
                props.apiDecisionLink ??
                `https://github.com/razorpay/blade/blob/master/packages/blade/src/components/${
                  props.apiDecisionComponentName ?? props.componentName
                }/_decisions/decisions.md`
              }
              variant="tertiary"
              icon={FileTextIcon}
              target="_blank"
            >
              API Decisions
            </Button>
          )}
        </Box>
        {props.note ? (
          <Alert
            description={props.note}
            isFullWidth
            isDismissible={false}
            color="notice"
            marginBottom="spacing.5"
          />
        ) : null}
        {props.children}
        {props.imports === '' ? null : (
          <>
            <ImportSnippet
              key={props.componentName}
              code={
                props.imports
                  ? props.imports
                  : `import { ${props.componentName} } from '@razorpay/blade/components';\nimport type { ${props.componentName}Props } from '@razorpay/blade/components';`
              }
            />
            <br />
            <br />
          </>
        )}
        {showStorybookControls ? (
          <>
            {showDefaultExample ? (
              <>
                <Heading size="xlarge">Example</Heading>
                <Subtitle size="medium" marginY="spacing.4">
                  {`This is the default ${props.componentName}. You can change the properties using the controls below.`}
                </Subtitle>
                <Primary />
              </>
            ) : null}
            {showArgsTable ? (
              <>
                <BaseBox id="properties-ref">
                  <Heading size="xlarge">Properties</Heading>
                  {props.propsDescription ? (
                    // adding box with surface background so that when theme of storybook is changed, the alert doesn't become invisible
                    <Box backgroundColor="surface.background.gray.subtle">
                      <Alert
                        isFullWidth
                        marginTop="spacing.5"
                        isDismissible={false}
                        description={props.propsDescription}
                      />
                    </Box>
                  ) : null}
                </BaseBox>
                {props.argTableComponent ? <Controls of={props.argTableComponent} /> : <Controls />}
              </>
            ) : null}

            <Stories />
          </>
        ) : null}
      </WithGlobalStyles>
    </BladeProvider>
  );
};

export default StoryPageWrapper;
