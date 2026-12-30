import React from 'react';
import { codeBlockTabSize } from './codeBlockTokens';
import type { CodeBlockScrollProps } from './types';
import BaseBox from '~components/Box/BaseBox';

/**
 * Long lines scroll sideways instead of wrapping, so the code keeps its shape.
 */
const CodeBlockScroll = ({ children }: CodeBlockScrollProps): React.ReactElement => (
  <BaseBox flex={1} minWidth="0px" overflowX="auto">
    {children}
  </BaseBox>
);

/**
 * Keeps the code's spaces and line breaks, and shows each tab as `codeBlockTabSize` spaces wide
 */
const codeBlockTextStyle: React.CSSProperties = { whiteSpace: 'pre', tabSize: codeBlockTabSize };

/**
 * The browser sizes tabs through `tab-size`, so the code shows as written
 */
const toDisplayCode = (code: string): string => code;

export { CodeBlockScroll, codeBlockTextStyle, toDisplayCode };
