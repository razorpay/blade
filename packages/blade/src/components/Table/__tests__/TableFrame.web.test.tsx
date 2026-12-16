import { Table } from '../Table';
import { TableBody, TableCell, TableRow } from '../TableBody';
import { TableHeader, TableHeaderCell, TableHeaderRow } from '../TableHeader';
import { TableFrameProvider } from '../TableFrameContext';
import type { TableFrameContextType } from '../TableFrameContext';
import renderWithTheme from '~utils/testing/renderWithTheme';

const nodes = [
  { id: '1', name: 'John Doe' },
  { id: '2', name: 'Jane Doe' },
];

const SimpleTable = (): React.ReactElement => (
  <Table data={{ nodes }}>
    {(tableData) => (
      <>
        <TableHeader>
          <TableHeaderRow>
            <TableHeaderCell>Name</TableHeaderCell>
          </TableHeaderRow>
        </TableHeader>
        <TableBody>
          {tableData.map((tableItem) => (
            <TableRow item={tableItem} key={tableItem.id}>
              <TableCell>{tableItem.name}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </>
    )}
  </Table>
);

/** TableSurface is the parent of Table's root element. */
const renderTableSurface = (frame?: TableFrameContextType): CSSStyleDeclaration => {
  const { container } = renderWithTheme(
    frame ? (
      <TableFrameProvider value={frame}>
        <SimpleTable />
      </TableFrameProvider>
    ) : (
      <SimpleTable />
    ),
  );
  const surface = container.querySelector('[data-blade-component="table"]')!.parentElement!;
  return window.getComputedStyle(surface);
};

describe('<Table /> frame', () => {
  it('should draw its own frame by default', () => {
    const surface = renderTableSurface();
    expect(surface.borderRadius).toBe('12px');
    expect(surface.borderLeft).toContain('1px solid');
    expect(surface.boxShadow).not.toBe('');
  });

  // jsdom reads `transparent` as white and drops gradients, so these tests check the frame only.
  it.each<TableFrameContextType>([
    { isFrameless: true },
    { isFrameless: true, keepSurfaceBackground: true },
  ])('should drop border radius and surface border inside the frameless provider (%o)', (frame) => {
    const surface = renderTableSurface(frame);
    expect(surface.borderRadius).toBe('0px');
    expect(surface.borderLeft).toBe('');
    expect(surface.borderRight).toBe('');
    expect(surface.borderBottom).toBe('');
    expect(surface.borderTop).toBe('');
    expect(surface.boxShadow).toBe('');
  });
});
