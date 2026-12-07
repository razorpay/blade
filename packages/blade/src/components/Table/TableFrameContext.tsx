import React from 'react';

type TableFrameContextType = {
  /**
   * The parent draws the frame, so Table drops its own:
   * no border radius, no surface border, no shadow and a transparent background.
   */
  isFrameless: boolean;
  /**
   * Frameless only. Table keeps its surface background (colour and gradients)
   * in place of a transparent one.
   */
  keepSurfaceBackground?: boolean;
};

/**
 * Internal. Not exported from the Table index.
 * ListView and GenUI set it to draw a Table without its own frame.
 */
const TableFrameContext = React.createContext<TableFrameContextType>({
  isFrameless: false,
  keepSurfaceBackground: false,
});
const TableFrameProvider = TableFrameContext.Provider;

const useTableFrame = (): TableFrameContextType => {
  return React.useContext(TableFrameContext);
};

export { TableFrameProvider, useTableFrame };
export type { TableFrameContextType };
