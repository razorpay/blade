import type { ChartsCategoricalColorToken } from '../CommonChartComponents/types';
import type { BoxProps } from '~components/Box';
import type { DataAnalyticsAttribute, TestID } from '~utils/types';

type data = {
  [key: string]: string | number | null | undefined;
};

type ChartFunnelProps = {
  /**
   * Key of the count in each row of `ChartFunnelWrapper`'s `data`.
   */
  dataKey: string;
  /**
   * Key of the step name in each row of `ChartFunnelWrapper`'s `data`.
   * @default 'name'
   */
  nameKey?: string;
  /**
   * Colour of the funnel. Each step is a step deeper of it, from light at the first step to full at
   * the last. Hovering a step fades the others.
   * @default 'data.background.categorical.blue.intense' ('blue.strong' in dark mode)
   */
  color?: ChartsCategoricalColorToken;
};

type ChartFunnelWrapperProps = {
  /**
   * One row per step, in funnel order.
   */
  data: data[];
  /**
   * One `<ChartFunnel>`, plus an optional `<ChartTooltip>`.
   */
  children: React.ReactNode;
  /**
   * Which way the funnel flows: down from the first step (`vertical`), or to the right
   * (`horizontal`). A vertical funnel has the counts on its left and the step names on its right; a
   * horizontal one has the counts above and the names below.
   * @default 'vertical'
   */
  orientation?: 'vertical' | 'horizontal';
} & BoxProps &
  TestID &
  DataAnalyticsAttribute;

export type { ChartFunnelProps, ChartFunnelWrapperProps };
