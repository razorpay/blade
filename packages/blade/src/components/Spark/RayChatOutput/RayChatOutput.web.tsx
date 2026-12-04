import React from 'react';
import ReactMarkdown from 'react-markdown';
import type { Components, Options } from 'react-markdown';
import type { Element } from 'hast';
import styled from 'styled-components';
import { cleanRayText, TABLE_BLOCK } from './cleanRayText';
import { holdUndecidedOpening, remarkRayChat } from './remarkRayChat';
import type { RayChatOutputProps } from './types';
import BaseBox from '~components/Box/BaseBox';
import { MarkdownCodeBlockRenderer } from '~components/GenUI/MarkdownCodeBlock';
import { Link } from '~components/Link';
import { getStyledProps } from '~components/Box/styledProps';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import { useTheme } from '~components/BladeProvider';
import { makeBorderSize, makeSpace, makeTypographySize } from '~utils';
import { makeLetterSpacing } from '~utils/makeLetterSpacing';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { MetaConstants, metaAttribute } from '~utils/metaAttribute';
import type { BladeElementRef } from '~utils/types';

/**
 * RAY's chat text, drawn by the owner's chat rules (Figma: Agentic Dashboard 2947:31563,
 * values picked on 24 Nov 2026). Three text styles, all Blade tokens:
 *
 *   main title, titles   TASA Orbiter 500, 20/26, gray.normal
 *   body                 Inter 400, 14/24, -1.3%, gray.subtle   (lists 14/26)
 *   bold                 gray.normal, 600 in light, 700 in dark
 *
 * Gaps come from remarkRayChat as data-ray-chat-gap: 12 under a title and between a paragraph's
 * lines, 16 between blocks, 24 before a section. The main title (data-ray-chat-lead) is the opening
 * paragraph's first sentence, decided at its first word, so a streaming reply never restyles what
 * it has drawn.
 */

const StyledRayChatOutput = styled(BaseBox)<{ $isDark: boolean }>`
  ${({ theme, $isDark }) => {
    const { fonts, lineHeights, letterSpacings } = theme.typography;
    const { colors, spacing, border } = theme;
    const tint = colors.interactive.background.gray.faded;
    // TASA Orbiter has no ₹: Blade's text font (Inter) comes right after it, so Inter supplies ₹
    // and any other missing glyph, before TASA's own loading fallbacks.
    const [headingFace, ...headingFallbacks] = fonts.family.heading
      .split(',')
      .map((family) => family.trim());
    const titleFamily = [headingFace, fonts.family.text, ...headingFallbacks].join(', ');

    return `
      font-family: ${fonts.family.text};
      font-size: ${makeTypographySize(fonts.size[100])};
      font-weight: ${fonts.weight.regular};
      line-height: ${makeTypographySize(lineHeights[200])};
      letter-spacing: ${makeLetterSpacing(letterSpacings[50], fonts.size[100])};
      color: ${colors.surface.text.gray.subtle};
      overflow-wrap: break-word;

      & > * { margin: 0; }

      & p { margin: 0; text-wrap: pretty; }

      & h1, & h2, & h3, & h4, & h5, & h6, & [data-ray-chat-lead] {
        margin: 0;
        font-family: ${titleFamily};
        font-size: ${makeTypographySize(fonts.size[400])};
        font-weight: ${fonts.weight.medium};
        line-height: ${makeTypographySize(lineHeights[400])};
        letter-spacing: ${makeLetterSpacing(letterSpacings[100], fonts.size[400])};
        color: ${colors.surface.text.gray.normal};
        text-wrap: balance;
      }

      /* After the title rule, which they tie with: a main title after a progress line keeps its gap. */
      & > [data-ray-chat-gap='12'] { margin-top: ${makeSpace(spacing[4])}; }
      & > [data-ray-chat-gap='16'] { margin-top: ${makeSpace(spacing[5])}; }
      & > [data-ray-chat-gap='24'] { margin-top: ${makeSpace(spacing[7])}; }

      & strong {
        font-weight: ${$isDark ? fonts.weight.bold : fonts.weight.semibold};
        color: ${colors.surface.text.gray.normal};
      }

      & ul, & ol {
        margin: 0;
        padding-left: ${makeSpace(spacing[6])};
        line-height: ${makeTypographySize(lineHeights[400])};
      }

      /* IDs and inline code: Inter on a light tint. Code blocks are GenUI's (language, copy). */
      & :not(pre) > code {
        font-family: ${fonts.family.text};
        font-size: inherit;
        background: ${tint};
        border-radius: ${makeBorderSize(border.radius.xsmall)};
        padding: 0 ${makeSpace(spacing[2])};
      }
      /* The block's own top margin would add to the gap; long lines wrap, as the chat rule says. */
      & pre { margin: 0; }
      & pre code { white-space: pre-wrap; overflow-wrap: anywhere; }

      /* A table RAY wrote: aligned plain text in the body font, no lines; it scrolls only if wide. */
      & [data-ray-chat-table-scroll] { overflow-x: auto; }
      & [data-ray-chat-table] {
        border-collapse: collapse;
        font-variant-numeric: tabular-nums;
      }
      & [data-ray-chat-table] th, & [data-ray-chat-table] td {
        padding: 0 ${makeSpace(spacing[6])} 0 0;
        text-align: left;
        vertical-align: top;
        white-space: nowrap;
      }
      & [data-ray-chat-table] th {
        font-weight: ${$isDark ? fonts.weight.bold : fonts.weight.semibold};
        color: ${colors.surface.text.gray.normal};
      }
      & [data-ray-chat-table] [data-align='right'] { text-align: right; }
      & [data-ray-chat-table] th:last-child, & [data-ray-chat-table] td:last-child { padding-right: 0; }

      & blockquote { margin: 0; padding: 0; }
      & blockquote > * + * { margin-top: ${makeSpace(spacing[5])}; }
    `;
  }}
`;

/** The text of a hast element. */
const textOf = (element: Element): string =>
  element.children.map((child) => (child.type === 'text' ? child.value : '')).join('');

/**
 * A table RAY wrote (cleanRayText's ray-table block: one row per line, cells split by tabs, the
 * columns' alignment after the block's name) as aligned plain text. Not a code block: the body
 * font, tabular figures, no copy button.
 */
const RayChatTable = ({ code }: { code: Element }): React.ReactElement => {
  const alignments = String((code.data as { meta?: string } | undefined)?.meta ?? '').split(' ');
  const alignOf = (column: number): 'left' | 'right' =>
    alignments[column] === 'r' ? 'right' : 'left';
  const [header = [], ...rows] = textOf(code)
    .replace(/\n$/, '')
    .split('\n')
    .map((line) => line.split('\t'));
  return (
    <div data-ray-chat-table-scroll="">
      <table data-ray-chat-table="">
        <thead>
          <tr>
            {header.map((cell, column) => (
              // eslint-disable-next-line react/no-array-index-key
              <th key={column} data-align={alignOf(column)}>
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            // eslint-disable-next-line react/no-array-index-key
            <tr key={index}>
              {row.map((cell, column) => (
                // eslint-disable-next-line react/no-array-index-key
                <td key={column} data-align={alignOf(column)}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const isTableBlock = (element?: Element['children'][number]): element is Element =>
  element?.type === 'element' &&
  ((element.properties.className as string[] | undefined) ?? []).includes(
    `language-${TABLE_BLOCK}`,
  );

/** A code block's gap is set on its `code`; the block around it needs it. */
const gapOfFirstChild = (node?: Element): string | undefined => {
  const first = node?.children[0];
  return first?.type === 'element' ? (first.properties.dataRayChatGap as string) : undefined;
};

// Kept at module level so a streaming reply re-renders without remounting its elements.
const remarkPlugins = [remarkRayChat] as Options['remarkPlugins'];
const remarkPluginsWithoutMainTitle = [
  [remarkRayChat, { hasMainTitle: false }],
] as Options['remarkPlugins'];
const markdownComponents: Components = {
  // Italic is drawn as plain text.
  em: ({ children }) => <span>{children}</span>,
  // Blade's Link, as GenUI's TEXT draws links.
  a: ({ href, children }) => (
    <Link
      href={href}
      size="medium"
      variant="anchor"
      color="primary"
      target="_blank"
      rel="noopener noreferrer"
    >
      {(children as unknown) as string}
    </Link>
  ),
  // An image is drawn as its alt text.
  img: ({ alt }) => <span>{alt}</span>,
  // GenUI's code block (language and copy button), or a table RAY wrote as aligned plain text,
  // in a block that carries the chat's gap.
  pre: ({ node, children }) => {
    const code = node?.children[0];
    return (
      <div data-ray-chat-gap={gapOfFirstChild(node)}>
        {isTableBlock(code) ? (
          <RayChatTable code={code} />
        ) : (
          <MarkdownCodeBlockRenderer>{children}</MarkdownCodeBlockRenderer>
        )}
      </div>
    );
  },
};

type BaseRayChatOutputProps = RayChatOutputProps & {
  /** Internal: rehype plugins run on the drawn tree, e.g. GenUI's streaming word fade. */
  rehypePlugins?: Options['rehypePlugins'];
  /** Internal: false for a later part of one reply (GenUI's second TEXT on), so it has no main title. */
  hasMainTitle?: boolean;
};

const _BaseRayChatOutput = (
  { children, testID, rehypePlugins, hasMainTitle = true, ...rest }: BaseRayChatOutputProps,
  ref: React.Ref<BladeElementRef>,
): React.ReactElement => {
  const { colorScheme } = useTheme();
  const markdown = React.useMemo(() => {
    const text = cleanRayText(typeof children === 'string' ? children : '');
    return hasMainTitle ? holdUndecidedOpening(text) : text;
  }, [children, hasMainTitle]);

  return (
    <StyledRayChatOutput
      ref={ref as never}
      $isDark={colorScheme === 'dark'}
      {...metaAttribute({ name: MetaConstants.RayChatOutput, testID })}
      {...getStyledProps(rest)}
      {...makeAnalyticsAttribute(rest)}
    >
      <ReactMarkdown
        skipHtml
        remarkPlugins={hasMainTitle ? remarkPlugins : remarkPluginsWithoutMainTitle}
        rehypePlugins={rehypePlugins}
        components={markdownComponents}
      >
        {markdown}
      </ReactMarkdown>
    </StyledRayChatOutput>
  );
};

const BaseRayChatOutput = React.forwardRef(_BaseRayChatOutput);

/**
 * Draws one RAY chat message, its Markdown, the way RAY's chat looks: the opening paragraph's
 * first sentence (the answer) as the main title from its first word, short replies included, then
 * titles, body, lists and code by the chat rules. An opening that starts in bold, or RAY's
 * "Fetching …" progress line, stays body text. Nothing a streaming reply has drawn is restyled.
 *
 * RAY's text is always tidied first, by design: this is RAY's component. Its JSON wrapper is
 * unwrapped, a literal `\n` becomes a line break, emoji are dropped, and a Markdown table becomes
 * aligned plain text. Code is left as written. It draws the chat's own typography, not GenUI's
 * TEXT; only apps that pass `rayChatOutputGenUI` to GenUI get it there.
 *
 * @example
 * <RayChatOutput>{reply}</RayChatOutput>
 */
const RayChatOutput = assignWithoutSideEffects(
  React.forwardRef<BladeElementRef, RayChatOutputProps>((props, ref) => (
    <BaseRayChatOutput {...props} ref={ref} />
  )),
  { displayName: 'RayChatOutput', componentId: MetaConstants.RayChatOutput },
);

export { RayChatOutput, BaseRayChatOutput };
