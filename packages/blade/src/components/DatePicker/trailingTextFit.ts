/**
 * Measurements used to decide whether the compact display's trailing date fits beside the preset
 * label. Kept in their own module so they can be stubbed in tests (jsdom has no layout).
 */

/**
 * Width available for text inside an input: its inner width without horizontal padding.
 */
const getInputContentWidth = (input: HTMLInputElement): number => {
  const style = window.getComputedStyle(input);
  const paddingLeft = parseFloat(style.paddingLeft) || 0;
  const paddingRight = parseFloat(style.paddingRight) || 0;
  return Math.max(0, input.clientWidth - paddingLeft - paddingRight);
};

let measurer: HTMLSpanElement | null = null;
// Widths by text and font: resize ticks re-measure the input, not the text, so most calls are hits
// and skip the style writes (and the forced layout) a measurement costs.
const widthCache = new Map<string, number>();
const MAX_CACHED_WIDTHS = 100;

/**
 * Rendered width of `text` in the font of `reference`, measured off-screen.
 */
const getTextWidth = (text: string, reference: HTMLElement): number => {
  if (typeof document === 'undefined') return 0;
  const style = window.getComputedStyle(reference);
  const font = {
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    fontStyle: style.fontStyle,
    letterSpacing: style.letterSpacing,
    textTransform: style.textTransform,
  };
  const cacheKey = `${Object.values(font).join('|')}|${text}`;
  const cachedWidth = widthCache.get(cacheKey);
  if (cachedWidth !== undefined) return cachedWidth;

  if (!measurer) {
    measurer = document.createElement('span');
    measurer.setAttribute('aria-hidden', 'true');
    Object.assign(measurer.style, {
      position: 'absolute',
      top: '-9999px',
      left: '-9999px',
      visibility: 'hidden',
      pointerEvents: 'none',
      whiteSpace: 'pre',
    });
  }
  if (!measurer.isConnected) {
    document.body.appendChild(measurer);
  }
  Object.assign(measurer.style, font);
  measurer.textContent = text;
  const width = measurer.getBoundingClientRect().width;
  if (widthCache.size >= MAX_CACHED_WIDTHS) widthCache.clear();
  widthCache.set(cacheKey, width);
  return width;
};

export { getInputContentWidth, getTextWidth };
