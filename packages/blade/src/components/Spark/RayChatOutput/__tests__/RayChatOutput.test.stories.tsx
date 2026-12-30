/* eslint-disable @typescript-eslint/explicit-function-return-type */
/* eslint-disable import/no-extraneous-dependencies */
import type { StoryFn } from '@storybook/react-vite';
import { within, expect } from 'storybook/test';
import React from 'react';
import { RayChatOutput, rayChatOutputGenUI } from '../';
import { Box } from '~components/Box';
import { GenUIProvider, GenUISchemaRenderer } from '~components/GenUI';
import type { GenUIComponent } from '~components/GenUI';

/**
 * The full Markdown → DOM path in a real browser (Jest mocks the ESM-only react-markdown):
 * which blocks are drawn, the main title, the 12 / 16 / 24 gaps and the picked type sizes.
 */

const blocksOf = (canvasElement: HTMLElement, testID = 'answer'): HTMLElement[] =>
  Array.from(within(canvasElement).getByTestId(testID).children);
const style = (element: Element) => window.getComputedStyle(element);
const marginsTop = (blocks: HTMLElement[]) => blocks.map((block) => style(block).marginTop);

// `sb-unstyled` opts the stories out of Storybook's preview-head font overrides (they force
// Inter on every <p> with !important); apps don't have them.
const Unstyled = ({ children }: { children: React.ReactNode }) => (
  <div className="sb-unstyled">{children}</div>
);

const Answer = ({ children }: { children: string }) => (
  <Unstyled>
    <Box width="752px">
      <RayChatOutput testID="answer">{children}</RayChatOutput>
    </Box>
  </Unstyled>
);

export const SectionedReply: StoryFn = () => (
  <Answer>
    {[
      'Costs are mostly FX and tax.',
      '',
      '### First',
      'For a **resident**',
      'buy directly.',
      '',
      '- one',
      '- two',
      '',
      '---',
      '',
      'After 🎉',
    ].join('\n')}
  </Answer>
);
SectionedReply.play = async ({ canvasElement }) => {
  const blocks = blocksOf(canvasElement);
  await expect(blocks.map((block) => block.tagName)).toEqual(['P', 'H3', 'P', 'P', 'UL', 'P']);
  await expect(blocks[0]).toHaveAttribute('data-ray-chat-lead');
  await expect(canvasElement.querySelector('hr')).toBeNull();
  await expect(blocks[5]).toHaveTextContent(/^After$/);
  // none for the first, 24 before a section, 12 under a title, 12 for a paragraph's next line,
  // 16 between blocks, 24 after a divider
  await expect(marginsTop(blocks)).toEqual(['0px', '24px', '12px', '12px', '16px', '24px']);

  // the main title and titles: TASA Orbiter 500, 20/26
  const titleType = (title: Element) => {
    const { fontFamily, fontWeight, fontSize, lineHeight } = style(title);
    return [fontFamily.split(',')[0], fontWeight, fontSize, lineHeight];
  };
  await expect([titleType(blocks[0]), titleType(blocks[1])]).toEqual([
    ['"TASA Orbiter"', '500', '20px', '26px'],
    ['"TASA Orbiter"', '500', '20px', '26px'],
  ]);
  // body: Inter 400, 14/24, -1.3%
  await expect(style(blocks[2]).fontFamily).toContain('Inter');
  await expect(style(blocks[2]).fontSize).toBe('14px');
  await expect(style(blocks[2]).lineHeight).toBe('24px');
  await expect(style(blocks[2]).letterSpacing).toBe('-0.182px');
  // lists: 14/26
  await expect(style(blocks[4].querySelector('li') as Element).lineHeight).toBe('26px');
  // bold: the titles' colour, 600 in light
  const bold = blocks[2].querySelector('strong') as Element;
  await expect(style(bold).fontWeight).toBe('600');
  await expect(style(bold).color).toBe(style(blocks[1]).color);
};

export const BoldLineAndHeadings: StoryFn = () => (
  <>
    <Answer>
      {'Two things matter.\n\n**Important nuance:**\n\nYou can remit up to $250,000.'}
    </Answer>
    <Unstyled>
      <Box width="752px">
        <RayChatOutput testID="headings">{'# Big\n\nText'}</RayChatOutput>
      </Box>
    </Unstyled>
  </>
);
BoldLineAndHeadings.play = async ({ canvasElement }) => {
  // The opening paragraph is the main title; a bold line on its own stays bold body text, as Figma
  // draws it.
  const blocks = blocksOf(canvasElement);
  await expect(blocks.map((block) => block.tagName)).toEqual(['P', 'P', 'P']);
  await expect(blocks[0]).toHaveAttribute('data-ray-chat-lead');
  await expect(style(blocks[0]).fontSize).toBe('20px');
  await expect(blocks[1]).toHaveTextContent('Important nuance:');
  await expect(style(blocks[1]).fontSize).toBe('14px');
  await expect(marginsTop(blocks)).toEqual(['0px', '16px', '16px']);

  const headings = blocksOf(canvasElement, 'headings');
  await expect(headings.map((block) => block.tagName)).toEqual(['H1', 'P']);
  await expect(style(headings[0]).fontSize).toBe('20px');
};

export const NoSections: StoryFn = () => (
  <Answer>{'No paid orders were found on 21 Sep 2026.\n\nTry another date.'}</Answer>
);
NoSections.play = async ({ canvasElement }) => {
  // The opening paragraph is the main title, sections or not.
  const blocks = blocksOf(canvasElement);
  await expect(blocks.map((block) => block.hasAttribute('data-ray-chat-lead'))).toEqual([
    true,
    false,
  ]);
  await expect([style(blocks[0]).fontSize, style(blocks[1]).fontSize]).toEqual(['20px', '14px']);
  await expect(marginsTop(blocks)).toEqual(['0px', '16px']);
};

export const LinksHtmlImagesAndCode: StoryFn = () => (
  <Answer>
    {
      'See [the docs](https://razorpay.com/docs), *usually* fine. A <b>bold</b> claim ![a chart](https://x.test/c.png)\n\n```\nnpm i\n```'
    }
  </Answer>
);
LinksHtmlImagesAndCode.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  // Links are Blade's Link; code blocks are GenUI's, with a copy button
  const link = canvas.getByRole('link', { name: 'the docs' });
  await expect(link).toHaveAttribute('data-blade-component', 'link');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(canvasElement.querySelector('em, i, b, img')).toBeNull();
  await expect(canvas.getByTestId('answer')).toHaveTextContent(
    'usually fine. A bold claim a chart',
  );

  // The title is the first sentence, split after the link and italic; the rest is body, 12 below.
  const blocks = blocksOf(canvasElement);
  await expect(blocks.map((block) => block.tagName)).toEqual(['P', 'P', 'DIV']);
  await expect(blocks[0]).toHaveAttribute('data-ray-chat-lead');
  await expect(blocks[0]).toHaveTextContent(/^See the docs, usually fine\.$/);
  await expect(blocks[2].querySelector('pre code')).toHaveTextContent('npm i');
  await expect(canvas.getByRole('button', { name: 'Copy code block' })).toBeInTheDocument();
  await expect(marginsTop(blocks)).toEqual(['0px', '12px', '16px']);
};

export const TableInText: StoryFn = () => (
  <Answer>
    {'Your payments:\n\n| Date | Amount |\n|---|---:|\n| 21 Sep | **₹500** |\n| 22 Sep | ₹1,200 |'}
  </Answer>
);
TableInText.play = async ({ canvasElement }) => {
  // Tables are drawn as cards; in the chat text one is aligned plain text, not a code block.
  const blocks = blocksOf(canvasElement);
  await expect(blocks.map((block) => block.tagName)).toEqual(['P', 'DIV']);
  await expect(marginsTop(blocks)).toEqual(['0px', '16px']);
  await expect(canvasElement.querySelector('pre')).toBeNull();
  await expect(within(canvasElement).queryByRole('button', { name: 'Copy code block' })).toBeNull();

  const table = blocks[1].querySelector('table') as HTMLElement;
  const rows = Array.from(table.querySelectorAll('tr')).map((row) =>
    Array.from(row.children).map((cell) => cell.textContent),
  );
  await expect(rows).toEqual([
    ['Date', 'Amount'],
    ['21 Sep', '₹500'],
    ['22 Sep', '₹1,200'],
  ]);
  // the body font (which has ₹), tabular figures, the amount column aligned right
  await expect(style(table).fontFamily.replace(/"/g, '')).toMatch(/^Inter,/);
  await expect(style(table).fontVariantNumeric).toBe('tabular-nums');
  const amount = table.querySelectorAll('td')[1];
  await expect(style(amount).textAlign).toBe('right');
};

const STREAMED_REPLY = [
  'For an Indian investing in US stocks, the real costs are FX spread and tax.',
  '',
  '### First: what really costs you money',
  'For a **resident Indian** buying US stocks directly, think of four buckets.',
  '',
  '1. Getting money out',
  '2. Trading costs',
  '',
  '**Important nuance:**',
  'You can remit up to **$250,000** a year.',
  '',
  '| Route | Fee |',
  '|---|---:|',
  '| Direct | ₹500 |',
  '',
  '---',
  '',
  'Anything else?',
].join('\n');

// Word by word, as a model streams: each chunk is a word with the whitespace before it. A list
// of chunks streams as given, e.g. a first word split in pieces, as a model's tokens can be.
const chunksOf = (reply: string | string[]): string[] =>
  typeof reply === 'string' ? reply.match(/\s*\S+/g) ?? [] : reply;

const StreamingAnswer = ({ reply }: { reply: string | string[] }) => {
  const chunks = chunksOf(reply);
  const [shown, setShown] = React.useState(0);
  return (
    <>
      <button type="button" data-testid="next-chunk" onClick={() => setShown((n) => n + 1)}>
        Next chunk
      </button>
      <Answer>{chunks.slice(0, shown).join('')}</Answer>
    </>
  );
};

const isMainTitle = (block?: Element) => Boolean(block?.hasAttribute('data-ray-chat-lead'));

/**
 * Streams the story's reply chunk by chunk and watches every drawn block: its look (type, colour,
 * gap) must never change once it's drawn. Returns the changes, whether the opening paragraph was
 * the main title on the first chunk, and how many blocks each chunk drew.
 */
const streamReply = async (canvasElement: HTMLElement, reply: string | string[]) => {
  const look = (block: Element) => {
    const s = style(block);
    return [
      s.fontFamily.split(',')[0],
      s.fontSize,
      s.lineHeight,
      s.fontWeight,
      s.color,
      s.marginTop,
    ].join(' ');
  };
  const nextChunk = within(canvasElement).getByTestId('next-chunk');
  const firstLooks: string[] = [];
  const changes: string[] = [];
  let wasMainTitleAtFirstChunk = false;
  const drawnPerChunk: number[] = [];
  // Chunks arrive one after another, so each waits for the last one to be drawn.
  for (let chunk = 1; chunk <= chunksOf(reply).length; chunk++) {
    nextChunk.click();
    // eslint-disable-next-line no-await-in-loop
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const blocks = blocksOf(canvasElement);
    if (chunk === 1) wasMainTitleAtFirstChunk = isMainTitle(blocks[0]);
    drawnPerChunk.push(blocks.length);
    blocks.forEach((block, index) => {
      const now = look(block);
      firstLooks[index] = firstLooks[index] ?? now;
      if (now !== firstLooks[index]) {
        changes.push(`chunk ${chunk}, block ${index}: ${firstLooks[index]} → ${now}`);
        firstLooks[index] = now;
      }
    });
  }
  return { changes, wasMainTitleAtFirstChunk, drawnPerChunk };
};

const expectMainTitle = async (block: Element) => {
  await expect(isMainTitle(block)).toBe(true);
  await expect([style(block).fontFamily.split(',')[0], style(block).fontSize]).toEqual([
    '"TASA Orbiter"',
    '20px',
  ]);
};

export const StreamsWithoutJumps: StoryFn = () => <StreamingAnswer reply={STREAMED_REPLY} />;
StreamsWithoutJumps.play = async ({ canvasElement }) => {
  const { changes, wasMainTitleAtFirstChunk } = await streamReply(canvasElement, STREAMED_REPLY);
  // nothing drawn ever changes; the opening paragraph is the main title from its first word
  await expect(changes.join('\n')).toBe('');
  await expect(wasMainTitleAtFirstChunk).toBe(true);
  await expectMainTitle(blocksOf(canvasElement)[0]);
};

const SHORT_REPLY = 'No paid orders were found on 21 Sep 2026.';

export const ShortReplyIsTitleFromFirstWord: StoryFn = () => (
  <StreamingAnswer reply={SHORT_REPLY} />
);
ShortReplyIsTitleFromFirstWord.play = async ({ canvasElement }) => {
  const { changes, wasMainTitleAtFirstChunk } = await streamReply(canvasElement, SHORT_REPLY);
  await expect(changes.join('\n')).toBe('');
  await expect(wasMainTitleAtFirstChunk).toBe(true);
  const blocks = blocksOf(canvasElement);
  await expect(blocks).toHaveLength(1);
  await expectMainTitle(blocks[0]);
};

const BOLD_OPENING_REPLY = '**Important nuance:** you can remit up to $250,000 a year.';

export const BoldOpeningStaysBody: StoryFn = () => <StreamingAnswer reply={BOLD_OPENING_REPLY} />;
BoldOpeningStaysBody.play = async ({ canvasElement }) => {
  // An opening that starts in bold is bold body text, decided at its first ** so it never restyles.
  const { changes, wasMainTitleAtFirstChunk } = await streamReply(
    canvasElement,
    BOLD_OPENING_REPLY,
  );
  await expect(changes.join('\n')).toBe('');
  await expect(wasMainTitleAtFirstChunk).toBe(false);
  const [opening] = blocksOf(canvasElement);
  await expect(isMainTitle(opening)).toBe(false);
  await expect(style(opening).fontSize).toBe('14px');
};

const WORKING_LINE_REPLY =
  'Fetching your Payments details from the server\nNo paid orders were found on 21 Sep 2026.\n\nWant me to check another date?';

export const ProgressLineStaysBody: StoryFn = () => <StreamingAnswer reply={WORKING_LINE_REPLY} />;
ProgressLineStaysBody.play = async ({ canvasElement }) => {
  // RAY's "Fetching …" line is body text from its first word; the answer after it is the title.
  const { changes, wasMainTitleAtFirstChunk } = await streamReply(
    canvasElement,
    WORKING_LINE_REPLY,
  );
  await expect(changes.join('\n')).toBe('');
  await expect(wasMainTitleAtFirstChunk).toBe(false);
  const blocks = blocksOf(canvasElement);
  await expect(blocks.map(isMainTitle)).toEqual([false, true, false]);
  await expect(blocks.map((block) => style(block).fontSize)).toEqual(['14px', '20px', '14px']);
  await expectMainTitle(blocks[1]);
  await expect(marginsTop(blocks)).toEqual(['0px', '12px', '16px']);
};

const LONG_OPENING_REPLY = [
  'Buying U.S. Treasury bills from India costs about 4.5% a year in FX and tax, e.g. TCS above ₹1.2L. Brokerage is usually the smallest piece, and it varies widely. Want the full breakdown?',
  '',
  '### First: what really costs you money',
].join('\n');

export const LongOpeningTitlesFirstSentence: StoryFn = () => (
  <StreamingAnswer reply={LONG_OPENING_REPLY} />
);
LongOpeningTitlesFirstSentence.play = async ({ canvasElement }) => {
  // Only the first sentence is the title, past "U.S.", "4.5%", "e.g." and "₹1.2L"; the rest
  // carries on as body text. Text arrives in order, so the split never restyles the title.
  const { changes, wasMainTitleAtFirstChunk } = await streamReply(
    canvasElement,
    LONG_OPENING_REPLY,
  );
  await expect(changes.join('\n')).toBe('');
  await expect(wasMainTitleAtFirstChunk).toBe(true);
  const blocks = blocksOf(canvasElement);
  await expect(blocks.map((block) => block.tagName)).toEqual(['P', 'P', 'H3']);
  await expectMainTitle(blocks[0]);
  await expect(blocks[0]).toHaveTextContent(
    /^Buying U\.S\. Treasury bills from India costs about 4\.5% a year in FX and tax, e\.g\. TCS above ₹1\.2L\.$/,
  );
  await expect(blocks[1]).toHaveTextContent(/^Brokerage is usually .* Want the full breakdown\?$/);
  await expect(style(blocks[1]).fontSize).toBe('14px');
  await expect(marginsTop(blocks)).toEqual(['0px', '12px', '24px']);
};

// A first word that could still be a progress word, split as a model's tokens can be
const PARTIAL_PROGRESS_WORD = [
  'F',
  'et',
  'ch',
  'ing',
  ' your',
  ' details',
  '\nNo',
  ' paid',
  ' orders.',
];

export const PartialFirstWordWaits: StoryFn = () => (
  <StreamingAnswer reply={PARTIAL_PROGRESS_WORD} />
);
PartialFirstWordWaits.play = async ({ canvasElement }) => {
  // "F", "Fet", "Fetch" could be a progress line (body) or the answer (the title): the word waits
  // until it's decided, so it's drawn once, as body text, and the answer after it is the title.
  const { changes, drawnPerChunk } = await streamReply(canvasElement, PARTIAL_PROGRESS_WORD);
  await expect(changes.join('\n')).toBe('');
  await expect(drawnPerChunk.slice(0, 4)).toEqual([0, 0, 0, 1]);
  const blocks = blocksOf(canvasElement);
  await expect(blocks.map(isMainTitle)).toEqual([false, true]);
  await expectMainTitle(blocks[1]);
};

// A lone `*` could still open bold, a list or plain text
const LONE_STAR = ['*', '*Important', ' nuance:**', ' you', ' can', ' remit', ' $250,000.'];

export const LoneMarkerWaits: StoryFn = () => <StreamingAnswer reply={LONE_STAR} />;
LoneMarkerWaits.play = async ({ canvasElement }) => {
  // The `*` waits for what comes next, so the opening is drawn once, as bold body text.
  const { changes, drawnPerChunk } = await streamReply(canvasElement, LONE_STAR);
  await expect(changes.join('\n')).toBe('');
  await expect(drawnPerChunk.slice(0, 2)).toEqual([0, 1]);
  const [opening] = blocksOf(canvasElement);
  await expect(opening.tagName).toBe('P');
  await expect(isMainTitle(opening)).toBe(false);
  await expect(style(opening).fontSize).toBe('14px');
};

export const TitleKeepsRupee: StoryFn = () => (
  <Answer>{'Your settlement of ₹48,200 reached your bank.\n\n### Fees of ₹12'}</Answer>
);
TitleKeepsRupee.play = async ({ canvasElement }) => {
  // TASA Orbiter has no ₹: Blade's text font (Inter) comes right after it in the title stack, so
  // Inter supplies ₹ (not Arial). Checked on the main title; the ### title shares its CSS rule,
  // but Storybook's preview-head forces its own font stack on h3 even inside .sb-unstyled (its
  // rule excludes `.sb-unstyled h4` there).
  const [mainTitle] = blocksOf(canvasElement);
  const families = style(mainTitle)
    .fontFamily.split(',')
    .map((family) => family.trim().replace(/"/g, ''));
  await expect(families.indexOf('Inter')).toBe(families.indexOf('TASA Orbiter') + 1);
  // the ₹ drawn in the title's own font is Inter's ₹
  const { fontWeight, fontSize, fontFamily } = style(mainTitle);
  await document.fonts.load(`${fontWeight} ${fontSize} "Inter"`, '₹');
  const rupeeWidth = (font: string) => {
    const context = document.createElement('canvas').getContext('2d')!;
    context.font = font;
    return context.measureText('₹').width;
  };
  await expect(rupeeWidth(`${fontWeight} ${fontSize} ${fontFamily}`)).toBe(
    rupeeWidth(`${fontWeight} ${fontSize} "Inter"`),
  );
};

const GENUI_REPLY = [
  {
    component: 'TEXT',
    content: 'Your payouts are on time.\n\n### Settled this week\nTwo reached your bank.',
  },
  { component: 'CARD', title: 'Settlement', children: [{ component: 'AMOUNT', value: 48200 }] },
  { component: 'TEXT', content: '### What next\nAsk me about any payment ID.' },
] as GenUIComponent[];

export const InGenUI: StoryFn = () => (
  <Unstyled>
    <Box width="752px">
      <GenUIProvider config={{ components: { TEXT: rayChatOutputGenUI } }}>
        <GenUISchemaRenderer components={GENUI_REPLY} />
      </GenUIProvider>
    </Box>
  </Unstyled>
);
InGenUI.play = async ({ canvasElement }) => {
  const [before, after] = Array.from(
    canvasElement.querySelectorAll('[data-blade-component="ray-chat-output"]'),
  );
  const blocks = Array.from(before.children);
  await expect(blocks.map((block) => block.tagName)).toEqual(['P', 'H3', 'P']);
  // The opening is body text in GenUI: only the ### is a title
  await expect(blocks[0]).not.toHaveAttribute('data-ray-chat-lead');
  await expect(getComputedStyle(blocks[0]).fontSize).toBe(getComputedStyle(blocks[2]).fontSize);

  // 16 from the text to its card, and 24 from the card to the next section (GenUI's ring margin included).
  const card = (canvasElement.querySelector(
    '[data-blade-component="card"]',
  ) as Element).getBoundingClientRect();
  await expect([
    Math.round(card.top - before.getBoundingClientRect().bottom),
    Math.round(after.getBoundingClientRect().top - card.bottom),
  ]).toEqual([16, 24]);
};

const TITLE_THEN_CARD = [
  { component: 'TEXT', content: 'Your payouts are on time.\n\n### Settled this week' },
  { component: 'CARD', title: 'Settlement', children: [{ component: 'AMOUNT', value: 48200 }] },
] as GenUIComponent[];

export const TitleThenCardInGenUI: StoryFn = () => (
  <Unstyled>
    <Box width="752px">
      <GenUIProvider config={{ components: { TEXT: rayChatOutputGenUI } }}>
        <GenUISchemaRenderer components={TITLE_THEN_CARD} />
      </GenUIProvider>
    </Box>
  </Unstyled>
);
TitleThenCardInGenUI.play = async ({ canvasElement }) => {
  // A TEXT that ends in a title sits 16 from its card too.
  const output = canvasElement.querySelector('[data-blade-component="ray-chat-output"]') as Element;
  const card = canvasElement.querySelector('[data-blade-component="card"]') as Element;
  await expect(
    Math.round(card.getBoundingClientRect().top - output.getBoundingClientRect().bottom),
  ).toBe(16);
};

export default {
  title: 'Components/Interaction Tests/RayChatOutput',
  component: RayChatOutput,
  parameters: {
    controls: {
      disable: true,
    },
    a11y: { disable: true },
    essentials: { disable: true },
  },
};
