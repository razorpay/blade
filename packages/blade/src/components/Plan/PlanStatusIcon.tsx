import React from 'react';
import type { PlanStatus } from './types';
import { Svg, Circle, Path } from '~components/Icons/_Svg';
import { useTheme } from '~components/BladeProvider';
import BaseBox from '~components/Box/BaseBox';
import { makeAccessible } from '~utils/makeAccessible';

// Chat Message's four-pointed star, drawn as Figma's agent headers have it
const starPath =
  'M5.28136 14.2396C5.18471 14.5008 4.81529 14.5008 4.71865 14.2396L3.69742 11.4798C3.66703 11.3977 3.60229 11.333 3.52017 11.3026L0.760353 10.2814C0.499167 10.1847 0.499167 9.81529 0.760353 9.71864L3.52017 8.69742C3.60229 8.66703 3.66703 8.60229 3.69742 8.52017L4.71865 5.76035C4.81529 5.49917 5.18471 5.49917 5.28136 5.76035L6.30258 8.52017C6.33297 8.60229 6.39771 8.66703 6.47983 8.69742L9.23965 9.71864C9.50083 9.81529 9.50084 10.1847 9.23965 10.2814L6.47983 11.3026C6.39771 11.333 6.33297 11.3977 6.30258 11.4798L5.28136 14.2396Z';

/**
 * Internal: the shape before a plan's title: a blue star while the agent works through it, a
 * blue dot once done, and a grey ring when it was cut off part way. Decorative; the title, the
 * count and each step's status say the same in words.
 */
const PlanStatusIcon = ({ status }: { status: PlanStatus }): React.ReactElement => {
  const { theme } = useTheme();
  const blue = theme.colors.interactive.background.primary.default;
  // the star needs a 20px box; the dot and the ring fit the 17px line of text
  const height = status === 'running' ? 20 : 17;
  // the ring sits in a 12px box, as trace markers do
  const width = status === 'interrupted' ? 12 : 10;

  const shape = {
    running: <Path d={starPath} fill={blue} />,
    interrupted: (
      <Circle
        cx="6"
        cy="8.5"
        r="3.5"
        fill="none"
        stroke={theme.colors.surface.icon.gray.muted}
        strokeWidth="1"
      />
    ),
    done: <Circle cx="5" cy="8.5" r="3" fill={blue} />,
  }[status];

  return (
    <BaseBox display="flex" flexShrink={0} {...makeAccessible({ hidden: true })}>
      <Svg
        width={`${width}px`}
        height={`${height}px`}
        viewBox={`0 0 ${width} ${height}`}
        fill="none"
      >
        {shape}
      </Svg>
    </BaseBox>
  );
};

export { PlanStatusIcon };
