/**
 * A remark plugin that applies RAY's chat rules to the Markdown tree's top-level blocks:
 *
 *   paragraph with line breaks       ─▶  one paragraph per line
 *   the opening paragraph            ─▶  its first sentence is the main title (data-ray-chat-lead),
 *                                        unless it starts in bold; the rest carries on as body
 *                                        text, 12 below, like a paragraph's next line
 *   a "Fetching …" opening line      ─▶  body text; the paragraph after it is the opening
 *   ---                              ─▶  removed; the block after it opens a section
 *   every block after the first      ─▶  data-ray-chat-gap:
 *                                          24  a title, or the block after a divider  (before a section)
 *                                          12  the block under a title, or the next line of a paragraph
 *                                              (Figma: 11, its paragraph spacing; 12 is Blade's nearest)
 *                                          16  any other block
 *
 * Every rule looks only at a block and the blocks before it, so a streaming reply never restyles
 * what it has drawn. The owner's picks (30 Nov):
 *   - "always title": a plain opening paragraph is the main title from its first word. One that
 *     starts in bold, like a bold line on its own, stays bold body text, as Figma draws it. While
 *     that bold streams in, its `**` is still literal text, so it's judged by how it starts.
 *   - "skip it as title": RAY's progress line ("Fetching your Payments details…") isn't the
 *     answer. It's judged by its whole first word; holdUndecidedOpening holds back a part of
 *     one ("Fet"), or a lone `*`, until title or body is decided.
 *   - "first sentence only": a long opening would be a wall of headline. The title ends where
 *     the first sentence does, and text arrives in order, so the split never restyles the title.
 *
 * Gaps live on the blocks as attributes so the styles map them to spacing tokens, and so they
 * can be tested without a layout engine.
 */

type MarkdownNode = {
  type: string;
  value?: string;
  depth?: number;
  children?: MarkdownNode[];
  data?: { hProperties?: Record<string, unknown> } & Record<string, unknown>;
};

type RemarkRayChatOptions = {
  /** Whether the opening paragraph can be the main title. Off for a later part of one reply. */
  hasMainTitle?: boolean;
};

type RayChatGap = '12' | '16' | '24';

// Top-level nodes that draw nothing: link definitions, and raw HTML (left out by skipHtml).
const DRAWS_NOTHING = new Set(['definition', 'html']);

const isBlank = (node: MarkdownNode): boolean => node.type === 'text' && !node.value?.trim();

/** "A line break inside a paragraph starts a new paragraph." */
const splitAtLineBreaks = (paragraph: MarkdownNode): MarkdownNode[] => {
  const lines: MarkdownNode[][] = [[]];
  for (const child of paragraph.children ?? []) {
    if (child.type === 'break') {
      lines.push([]);
    } else if (child.type === 'text' && child.value?.includes('\n')) {
      child.value.split('\n').forEach((piece, index) => {
        if (index > 0) lines.push([]);
        if (piece) lines[lines.length - 1].push({ ...child, value: piece });
      });
    } else {
      lines[lines.length - 1].push(child);
    }
  }
  return lines
    .filter((line) => line.some((node) => !isBlank(node)))
    .map((children) => ({ ...paragraph, children }));
};

/** Starts in bold: a closed `**…**`, or one still streaming in, whose `**` is literal text so far. */
const startsInBold = (paragraph: MarkdownNode): boolean => {
  const first = (paragraph.children ?? []).find((node) => !isBlank(node));
  if (first?.type === 'strong') return true;
  return first?.type === 'text' && /^\s*(\*\*|__)/.test(first.value ?? '');
};

// RAY's progress lines: "Fetching your Payments details…", "Fetched your settlements".
const WORKING_WORDS = ['fetching', 'fetched'];

/** The letters a text starts with, lowercased: "Fetching…" → "fetching". */
const firstWordOf = (text: string): string => (/^\s*(\p{L}*)/u.exec(text)?.[1] ?? '').toLowerCase();

/** A progress line, judged by its first word (whole: holdUndecidedOpening holds back a part). */
const isWorkingLine = (paragraph: MarkdownNode): boolean => {
  const first = (paragraph.children ?? []).find((node) => !isBlank(node));
  return first?.type === 'text' && WORKING_WORDS.includes(firstWordOf(first.value ?? ''));
};

// A lone marker could still open bold (`**`), a list (`- `) or plain text (`-5%`, `*italic*`).
const LONE_MARKER = /^[*_+-]$/;

/**
 * Holds back the opening's first word while it's still arriving and could still change how the
 * opening is drawn: part of a progress word ("Fet") could be a progress line (body text) or the
 * answer (the main title), and a lone `*`, `_`, `-` or `+` could still open bold, a list or plain
 * text. It shows once it's decided: whole (a space or punctuation after it) or no longer either
 * ("Fee"). So title or body is decided once and never restyles; a one-word wait isn't visible.
 * Every other first word shows at once, so a one-word reply ("Yes") never waits for an ending.
 */
const holdUndecidedOpening = (markdown: string): string => {
  const lineStart = markdown.lastIndexOf('\n') + 1;
  const lastLine = markdown.slice(lineStart).trimStart();
  if (!lastLine || /\s/.test(lastLine)) return markdown;
  // It's the opening only when everything before it is progress lines.
  const before = markdown.slice(0, lineStart).split('\n');
  if (!before.every((line) => !line.trim() || WORKING_WORDS.includes(firstWordOf(line)))) {
    return markdown;
  }
  const word = lastLine.toLowerCase();
  const isPartOfProgressWord =
    /^\p{L}+$/u.test(word) &&
    !WORKING_WORDS.includes(word) &&
    WORKING_WORDS.some((working) => working.startsWith(word));
  return isPartOfProgressWord || LONE_MARKER.test(lastLine)
    ? markdown.slice(0, lineStart)
    : markdown;
};

/**
 * A sentence ends at . ! or ? (and any closing quote or bracket), then a space, then what can
 * start a sentence. A decimal ("4.5", "₹1.2L") has no space after its dot, and a lowercase word
 * after a dot doesn't start a sentence. A dot that ends a dotted abbreviation ("U.S.", "e.g.",
 * "i.e.") or a short form ("Rs.", "Dr.", "vs.") doesn't end one either, nor does "No." before a
 * number ("Order No. 5 failed"); "No. Your payment failed" is an answer, so it does. (A `#` never
 * starts a sentence here, so "No. #5" doesn't end one either.)
 */
const SENTENCE_END = /[.!?]["'”’)\]]*\s+(?=[\p{Lu}\d₹$"'“‘(])/gu;
const DOTTED_ABBREVIATION = /(?:^|[^\p{L}])\p{L}\.(?:\p{L}\.)+$/u;
const SHORT_FORM = /(?:^|[^\p{L}])(?:mr|mrs|ms|dr|rs|vs|approx|pvt|ltd|inc)\.$/iu;
const NUMBER_SIGN = /(?:^|[^\p{L}])no\.$/iu;

/**
 * Ends the paragraph after its first sentence and returns the rest as a paragraph of its own, or
 * nothing while it's one sentence. Only text at the paragraph's top level is split, never inside
 * bold or a link. The title keeps the space after its stop, so its text never changes when the
 * rest arrives.
 */
const splitAfterFirstSentence = (paragraph: MarkdownNode): MarkdownNode | undefined => {
  const children = paragraph.children ?? [];
  for (const [index, child] of children.entries()) {
    if (child.type !== 'text' || !child.value) continue;
    for (const match of child.value.matchAll(SENTENCE_END)) {
      const stop = match.index ?? 0;
      const end = stop + match[0].length;
      const upToStop = child.value.slice(0, stop + 1);
      const isAbbreviation =
        upToStop.endsWith('.') &&
        (DOTTED_ABBREVIATION.test(upToStop) ||
          SHORT_FORM.test(upToStop) ||
          (NUMBER_SIGN.test(upToStop) && /\d/.test(child.value[end])));
      if (!isAbbreviation) {
        paragraph.children = [
          ...children.slice(0, index),
          { ...child, value: child.value.slice(0, end) },
        ];
        return {
          ...paragraph,
          children: [{ ...child, value: child.value.slice(end) }, ...children.slice(index + 1)],
        };
      }
    }
  }
  return undefined;
};

const setProperties = (node: MarkdownNode, properties: Record<string, unknown>): void => {
  node.data = { ...node.data, hProperties: { ...node.data?.hProperties, ...properties } };
};

const remarkRayChat = ({ hasMainTitle = true }: RemarkRayChatOptions = {}) => (
  tree: MarkdownNode,
): void => {
  // Blocks that are the second or later line of one paragraph in the source.
  const nextLines = new WeakSet<MarkdownNode>();
  const blocks = (tree.children ?? []).flatMap((node) => {
    if (node.type !== 'paragraph') return [node];
    const lines = splitAtLineBreaks(node);
    lines.slice(1).forEach((line) => nextLines.add(line));
    return lines;
  });

  // The opening (the first drawn block past any progress lines) is the main title if it's a
  // paragraph that doesn't start in bold. Only its first sentence: the rest goes on as body text.
  const opening = blocks.find(
    (node) =>
      !DRAWS_NOTHING.has(node.type) &&
      node.type !== 'thematicBreak' &&
      !(node.type === 'paragraph' && isWorkingLine(node)),
  );
  const mainTitle =
    hasMainTitle && opening?.type === 'paragraph' && !startsInBold(opening) ? opening : undefined;
  const titleRest = mainTitle && splitAfterFirstSentence(mainTitle);
  if (mainTitle && titleRest) {
    blocks.splice(blocks.indexOf(mainTitle) + 1, 0, titleRest);
    nextLines.add(titleRest);
  }

  const kept: MarkdownNode[] = [];
  let previous: MarkdownNode | undefined;
  let opensSection = false;
  for (const node of blocks) {
    if (node.type === 'thematicBreak') {
      opensSection = previous !== undefined;
      continue;
    }
    kept.push(node);
    if (DRAWS_NOTHING.has(node.type)) continue;

    if (node === mainTitle) setProperties(node, { dataRayChatLead: true });
    if (previous !== undefined) {
      let gap: RayChatGap = '16';
      if (node.type === 'heading' || opensSection) gap = '24';
      else if (previous.type === 'heading' || nextLines.has(node)) gap = '12';
      setProperties(node, { dataRayChatGap: gap });
    }
    previous = node;
    opensSection = false;
  }
  tree.children = kept;
};

export { remarkRayChat, holdUndecidedOpening };
export type { RemarkRayChatOptions };
