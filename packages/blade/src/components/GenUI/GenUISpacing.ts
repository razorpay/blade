type GenUISpacingComponent = {
  component?: string;
  content?: string;
  text?: string;
};

/**
 * CARD and TABLE sit in the animated ring's container, whose 12px vertical margin adds to the
 * gaps around them. Text (or a title) to a card is therefore 4px (`spacing.2`), so that with the
 * ring's margin the text sits 16px from the card and the card reads as part of the same answer, as
 * in RAY's chat. A card to the next section is 12px (`spacing.4`), 24px with the margin.
 */
const genUISpacingContract = {
  headingToText: 'spacing.3',
  textToH3: 'spacing.7',
  h3ToCardTable: 'spacing.2',
  textToCardTable: 'spacing.2',
  cardTableToNextH3: 'spacing.4',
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

  return undefined;
};

export { genUISpacingContract, genUIBlockRingMarginPx, getGenUIComponentTopSpacing };
