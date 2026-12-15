type GenUISpacingComponent = {
  component?: string;
  content?: string;
  text?: string;
};

const genUISpacingContract = {
  headingToText: 'spacing.3',
  textToH3: 'spacing.7',
  h3ToCardTable: 'spacing.3',
  textToCardTable: 'spacing.7',
  cardTableToNextH3: 'spacing.7',
  cardTableToFooterAction: 'spacing.7',
  textParagraphGap: 'spacing.3',
  compactCardPadding: 'spacing.5',
  compactCardRowGap: 'spacing.3',
} as const;

/** The vertical margin of the gradient ring around a block-level component, in px. */
const genUIBlockRingMarginPx = 12;

const cardTableComponentTypes = new Set(['CARD', 'TABLE']);
const actionComponentTypes = new Set(['BUTTON', 'LINK']);

const startsWithH3OrBelow = (content?: string): boolean => {
  return /^#{3,6}\s/.test(content?.trimStart() ?? '');
};

const endsWithH3OrBelow = (content?: string): boolean => {
  const lines = content
    ?.trim()
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const lastLine = lines?.[lines.length - 1];
  return /^#{3,6}\s/.test(lastLine ?? '');
};

/**
 * True when the TEXT content ends in a plain paragraph, not a heading, list, quote, table or code.
 */
const endsWithParagraph = (content?: string): boolean => {
  const lines = content
    ?.trim()
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const lastLine = lines?.[lines.length - 1];
  if (!lastLine) return false;
  return !/^(#{1,6}\s|[-*+]\s|\d+[.)]\s|>|\||```|~~~)/.test(lastLine);
};

const getGenUIComponentTopSpacing = (
  previousComponent?: GenUISpacingComponent,
  currentComponent?: GenUISpacingComponent,
): typeof genUISpacingContract[keyof typeof genUISpacingContract] | undefined => {
  if (!previousComponent?.component || !currentComponent?.component) return undefined;

  const previousType = previousComponent.component;
  const currentType = currentComponent.component;

  if (cardTableComponentTypes.has(currentType) && previousType === 'TEXT') {
    return endsWithH3OrBelow(previousComponent.content)
      ? genUISpacingContract.h3ToCardTable
      : genUISpacingContract.textToCardTable;
  }

  if (currentType === 'TEXT' && startsWithH3OrBelow(currentComponent.content)) {
    return cardTableComponentTypes.has(previousType)
      ? genUISpacingContract.cardTableToNextH3
      : genUISpacingContract.textToH3;
  }

  if (cardTableComponentTypes.has(previousType) && actionComponentTypes.has(currentType)) {
    return genUISpacingContract.cardTableToFooterAction;
  }

  // TEXT outside a card has no margin under its last paragraph, so the next block that is not a
  // CARD or TABLE gets the paragraph gap here instead. A TEXT that follows still sits 8px below.
  if (previousType === 'TEXT' && endsWithParagraph(previousComponent.content)) {
    return genUISpacingContract.textParagraphGap;
  }

  return undefined;
};

export { genUISpacingContract, genUIBlockRingMarginPx, getGenUIComponentTopSpacing };
