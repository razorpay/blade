import { getChartTooltipSurface } from '../chartTooltipSurface';
import { getLegendSwatchFade } from '../legendSwatchFade';
import type { Theme } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';

// The theme `useTheme` hands a component: the shared tokens plus one colour scheme's colours.
const themeFor = (scheme: 'onLight' | 'onDark'): Theme =>
  (({
    ...bladeTheme,
    colors: bladeTheme.colors[scheme],
    elevation: bladeTheme.elevation[scheme],
  } as unknown) as Theme);
const light = themeFor('onLight');
const dark = themeFor('onDark');

describe('getChartTooltipSurface', () => {
  it("should use Blade Tooltip's surface: popup background, 12px corners and padding", () => {
    const surface = getChartTooltipSurface(light, 'light');
    expect(surface).toMatchObject({
      backgroundColor: light.colors.popup.background.gray.intense,
      borderRadius: 12,
      padding: 12,
    });
    expect(surface.borderWidth).toBeUndefined();
  });

  it('should add a thin popup border in dark mode, as Blade Tooltip does', () => {
    const surface = getChartTooltipSurface(dark, 'dark');
    expect(surface).toMatchObject({
      borderWidth: 1,
      borderColor: dark.colors.popup.border.gray.intense,
    });
  });

  it("should take the Tooltip's shadow and background blur on web", () => {
    expect(getChartTooltipSurface(light, 'light')).toMatchObject({
      boxShadow: light.elevation.lowRaised,
      backdropFilter: 'blur(12px)',
    });
  });
});

describe('getLegendSwatchFade', () => {
  it('should fade bar and area swatches from full colour to 48%', () => {
    expect(getLegendSwatchFade('data.background.categorical.blue.intense', 'bar')).toEqual({
      startToken: 'data.background.categorical.blue.intense',
      endToken: 'data.background.categorical.blue.intense',
      startOpacity: 1,
      endOpacity: 0.48,
    });
  });

  it('should fade a donut swatch to the subtle step of its colour', () => {
    expect(getLegendSwatchFade('data.background.categorical.green.strong', 'donut')).toMatchObject({
      endToken: 'data.background.categorical.green.subtle',
      endOpacity: 1,
    });
  });

  it('should keep a sequential donut colour flat', () => {
    expect(getLegendSwatchFade('data.background.sequential.blue.400', 'donut')).toMatchObject({
      endToken: 'data.background.sequential.blue.400',
    });
  });
});
