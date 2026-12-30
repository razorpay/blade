import React from 'react';
import styled from 'styled-components';
import { suggestionFadeWidth } from './suggestionTokens';
import type { SuggestionScrollProps } from './types';
import BaseBox from '~components/Box/BaseBox';
import { makeSize } from '~utils/makeSize';
import { useTheme } from '~components/BladeProvider';

const fade = makeSize(suggestionFadeWidth);

const ScrollArea = styled(BaseBox)({
  scrollbarWidth: 'none',
  // Safari before 18.2 doesn't support scrollbar-width
  '&::-webkit-scrollbar': { display: 'none' },
});

/**
 * The edge fade is an alpha mask on the chips, not a coloured overlay, so it blends into any
 * surface behind the row. Each edge fades only while more chips are hidden past it.
 */
const getMask = ({ start, end }: { start: boolean; end: boolean }): string | undefined => {
  if (!start && !end) return undefined;
  const from = start ? `transparent 0, black ${fade}` : 'black 0';
  const to = end ? `black calc(100% - ${fade}), transparent 100%` : 'black 100%';
  return `linear-gradient(to right, ${from}, ${to})`;
};

/**
 * One line of chips that scrolls sideways, without a scrollbar. Keyboard focus scrolls the
 * focused chip into view.
 */
const SuggestionScroll = ({ children }: SuggestionScrollProps): React.ReactElement => {
  const { theme } = useTheme();
  // Room for the chips' focus rings, which the scroll area would otherwise clip. The negative
  // margin takes the room back, so the chips line up with the rest of the layout.
  const ringRoom = makeSize(theme.spacing[3]);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const rowRef = React.useRef<HTMLDivElement>(null);
  const [edges, setEdges] = React.useState({ start: false, end: false });

  const updateEdges = React.useCallback((): void => {
    const scroll = scrollRef.current;
    if (!scroll) return;
    const scrolled = Math.abs(scroll.scrollLeft);
    const hiddenPastEnd = scroll.scrollWidth - scroll.clientWidth - scrolled;
    setEdges((current) => {
      const next = { start: scrolled > 1, end: hiddenPastEnd > 1 };
      return next.start === current.start && next.end === current.end ? current : next;
    });
  }, []);

  React.useEffect(() => {
    updateEdges();
    if (typeof ResizeObserver === 'undefined') return undefined;
    // the row grows when chips change, the scroll area when the page resizes
    const observer = new ResizeObserver(updateEdges);
    if (scrollRef.current) observer.observe(scrollRef.current);
    if (rowRef.current) observer.observe(rowRef.current);
    return () => observer.disconnect();
  }, [updateEdges]);

  const mask = getMask(edges);

  return (
    <ScrollArea
      ref={scrollRef as never}
      overflowX="auto"
      onScroll={updateEdges}
      style={{
        padding: ringRoom,
        margin: `-${ringRoom}`,
        maskImage: mask,
        WebkitMaskImage: mask,
      }}
    >
      <BaseBox
        ref={rowRef as never}
        display="flex"
        flexDirection="row"
        gap="spacing.3"
        width="max-content"
      >
        {children}
      </BaseBox>
    </ScrollArea>
  );
};

export { SuggestionScroll };
