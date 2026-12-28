import React from 'react';
import type { BaseMenuItemProps } from '../types';

const getNodeText = (node: React.ReactNode): string => {
  if (typeof node === 'string' || typeof node === 'number') return String(node);

  if (Array.isArray(node)) return node.map(getNodeText).join('');

  if (React.isValidElement<Record<string, React.ReactNode>>(node)) {
    const { accessibilityLabel, alt, children, name } = node.props;
    return ` ${getNodeText(accessibilityLabel ?? alt ?? children ?? name)} `;
  }

  return '';
};

/**
 * Builds the name of a menu item from its visible parts, in reading order.
 *
 * Reads text from the props of the elements, so text that a custom component renders on its own
 * is not included. The ActionListItem* parts all take their text as props.
 */
const getMenuItemLabel = ({
  leading,
  title,
  titleSuffix,
  description,
  trailing,
}: Pick<
  BaseMenuItemProps,
  'leading' | 'title' | 'titleSuffix' | 'description' | 'trailing'
>): string =>
  [leading, title, titleSuffix, description, trailing]
    .map((part) => getNodeText(part).replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(', ');

export { getMenuItemLabel };
