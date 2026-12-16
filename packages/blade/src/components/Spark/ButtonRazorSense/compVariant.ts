/** ButtonRazorSense's comps (comps/, generated): its color scheme's, wide or square. In the page's bundle: the loader asks for one */
type ButtonSenseVariant = 'light' | 'dark' | 'squareLight' | 'squareDark';

/** a button about as wide as tall plays the square comp (flow 9's prim9.js: within 1.25x) */
const isSquare = (button: HTMLElement): boolean => button.offsetWidth <= button.offsetHeight * 1.25;

/** the comp a button draws, in a color scheme */
const buttonSenseVariant = (mode: 'light' | 'dark', square: boolean): ButtonSenseVariant => {
  if (!square) return mode;
  return mode === 'dark' ? 'squareDark' : 'squareLight';
};

export { isSquare, buttonSenseVariant };
export type { ButtonSenseVariant };
