import { getCategoryColumn } from '../useBarReferenceBand';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** A bar chart surface as recharts draws it: a clip rect for the plot and the gridlines. */
const makeSurface = (gridYs: number[]): Element => {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.innerHTML = `
    <defs><clipPath><rect x="40" y="10" width="400" height="300"></rect></clipPath></defs>
    <g class="recharts-cartesian-grid-horizontal">
      ${gridYs.map((y) => `<line x1="40" x2="440" y1="${y}" y2="${y}"></line>`).join('')}
    </g>`;
  return svg;
};

describe('getCategoryColumn', () => {
  it('runs the hovered column from the top of the plot when the border hides the top gridline', () => {
    // The border draws the top and the base, so the gridlines at 10 and 310 are not drawn.
    const column = getCategoryColumn(makeSurface([85, 160, 235]), [90, 190, 290, 390], 1, 4);
    expect(column).toEqual({ x: 140, width: 100, y: 10, height: 300 });
  });

  it('runs the column from the top of the plot with every gridline drawn', () => {
    const column = getCategoryColumn(makeSurface([10, 85, 160, 235, 310]), [90, 190], 0, 2);
    expect(column).toEqual({ x: 40, width: 200, y: 10, height: 300 });
  });
});
