import React from 'react';
import { ScrollView } from 'react-native';
import { codeBlockTabSize } from './codeBlockTokens';
import type { CodeBlockScrollProps } from './types';

const scrollStyle = { flex: 1 } as const;

/**
 * Long lines scroll sideways instead of wrapping, so the code keeps its shape.
 */
const CodeBlockScroll = ({ children }: CodeBlockScrollProps): React.ReactElement => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={scrollStyle}>
    {children}
  </ScrollView>
);

/**
 * React Native's Text keeps spaces and line breaks as they are
 */
const codeBlockTextStyle = undefined;

const tabAsSpaces = ' '.repeat(codeBlockTabSize);

/**
 * React Native has no `tab-size`, so each tab shows as `codeBlockTabSize` spaces. Copy still
 * gets the original code, tabs included.
 */
const toDisplayCode = (code: string): string => code.replace(/\t/g, tabAsSpaces);

export { CodeBlockScroll, codeBlockTextStyle, toDisplayCode };
