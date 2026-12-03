import styled from 'styled-components';
import type { ColorSchemeNames } from '~tokens/theme';
import { getSurfaceBoxShadow, getSurfaceStyles } from '~utils/makeSurfaceStyles';
import BaseBox from '~components/Box/BaseBox';

type TableSurfaceProps = {
  colorScheme: ColorSchemeNames;
  isFrameless: boolean;
  keepSurfaceBackground: boolean;
};

const TableSurface = styled(BaseBox)<TableSurfaceProps>(
  ({ theme, colorScheme, isFrameless, keepSurfaceBackground }) => {
    const isDarkMode = colorScheme === 'dark';
    const { elevation, top } = getSurfaceBoxShadow(theme, colorScheme);
    const borderColor = theme.colors.interactive.border.gray.disabled;
    const surfaceStyles = getSurfaceStyles(theme, colorScheme);
    const surfaceBackground = {
      backgroundImage: surfaceStyles.backgroundImage as string,
      backgroundPosition: surfaceStyles.backgroundPosition as string,
      backgroundSize: surfaceStyles.backgroundSize as string,
      backgroundRepeat: surfaceStyles.backgroundRepeat as string,
    };

    return {
      width: '100%',
      display: 'flex',
      position: 'relative',
      flexDirection: 'column',
      boxSizing: 'border-box',
      // The inset box-shadow border from getSurfaceStyles is covered by child elements
      // (e.g. ReactTable) that have opaque backgrounds and fill edge-to-edge.
      // We use real CSS border instead, which stays visible because overflow:hidden
      // clips children to the padding box (inside the border).
      ...(!isFrameless && {
        ...surfaceStyles,
        boxShadow: `${elevation}, ${top}`,
        borderLeft: `1px solid ${borderColor}`,
        borderRight: `1px solid ${borderColor}`,
        borderBottom: `1px solid ${borderColor}`,
        ...(!isDarkMode && { borderTop: `1px solid ${borderColor}` }),
      }),
      // Frameless: the surface gradients only, with no border and no shadow.
      ...(isFrameless && keepSurfaceBackground && surfaceBackground),
    };
  },
);

export { TableSurface };
