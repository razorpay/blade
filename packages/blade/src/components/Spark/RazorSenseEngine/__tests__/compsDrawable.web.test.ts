/* eslint-disable @typescript-eslint/no-var-requires */
// The engine leaves out what no comp uses (its build, scripts/razorsenseEngine/buildFreshEngine.js, the bundle reviews): the effects
// stack (fx, and the old fractal amount fAmt that became one), refraction (rOn), AE grain (a shape's gnk), the reading of documents
// older than v2, the studio's debug views, videos (a shape's vsrc) and the band overlays (soOn, so2On). A comp exported again from
// the studio with one of them would draw without it, with no error anywhere: this fails first, for every comp under Spark (found by
// name, so new ones are checked too). The build checks the same (its comps check): change both.
import fs from 'fs';
import path from 'path';

const SPARK = path.join(__dirname, '..', '..');

/** a comps module (voiceComps.ts), or a comp of a comps/ folder (each comp a module of its own; not its index.ts, which loads them) */
const isComps = (dir: string, name: string): boolean =>
  /comps\.ts$/i.test(name) ||
  (path.basename(dir) === 'comps' && name.endsWith('.ts') && name !== 'index.ts');

const compFiles = (dir: string): string[] =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory()
        ? entry.name === '__tests__'
          ? []
          : compFiles(path.join(dir, entry.name))
        : isComps(dir, entry.name)
        ? [path.join(dir, entry.name)]
        : [],
    );

/**
 * what in `value` the engine no longer draws or reads: an effect in a layer's list (on unless `on: false`), the old fractal amount
 * (made an effect), refraction, AE grain, a document (shapes and values) older than v2, a shape's video, or a band overlay
 */
const cutFeatures = (value: unknown): string[] => {
  if (!value || typeof value !== 'object') return [];
  const found: string[] = [];
  const { fx, fAmt, rOn, gnk, shapes, p, v, vsrc, soOn, so2On } = value as Record<string, unknown>;
  if (Array.isArray(fx) && fx.some((effect) => effect && (effect as { on?: unknown }).on !== false))
    found.push('an effect (fx)');
  if (fAmt !== undefined) found.push('a fractal amount (fAmt)');
  if (rOn) found.push('refraction (rOn)');
  if (gnk) found.push('AE grain (gnk)');
  if (Array.isArray(shapes) && p && v !== 2) found.push('a document older than v2 (v)');
  if (vsrc) found.push('a video (vsrc)');
  if (soOn || so2On) found.push('a band overlay (soOn, so2On)');
  return found.concat(Object.values(value).flatMap(cutFeatures));
};

describe('RazorSense comps', () => {
  const files = compFiles(SPARK).map((file) => path.relative(SPARK, file));

  it('are found', () => {
    expect(files).toEqual(
      expect.arrayContaining([
        'RazorSenseChat/comps/chatLight.ts',
        'RazorSenseChat/comps/chatDark.ts',
        'RazorSenseChatBackground/comps/chatBackgroundLight.ts',
        'RazorSenseLoader/comps/loaderSplashDark.ts',
        'RazorSenseBackground/comps/backgroundLight.ts',
        'RazorSenseSuccess/comps/successDark.ts',
        'ButtonRazorSense/comps/buttonSenseLight.ts',
        'ButtonRazorSense/comps/buttonSenseDark.ts',
        'ButtonRazorSense/comps/buttonSenseSquareLight.ts',
        'ButtonRazorSense/comps/buttonSenseSquareDark.ts',
      ]),
    );
  });

  it.each(files)('%s uses only what the engine draws', (file) => {
    const comps: Record<string, unknown> = require(path.join(SPARK, file));
    expect(Object.keys(comps).length).toBeGreaterThan(0);
    Object.entries(comps).forEach(([name, comp]) =>
      expect({ [name]: cutFeatures(comp) }).toEqual({ [name]: [] }),
    );
  });

  it('sees an effect or refraction turned on', () => {
    expect(
      cutFeatures({ layers: [{ p: { fx: [{ t: 'fractal', on: true }], rOn: false } }] }),
    ).toEqual(['an effect (fx)']);
    expect(
      cutFeatures({ layers: [{ p: { fx: [{ t: 'fractal', on: false }], rOn: true } }] }),
    ).toEqual(['refraction (rOn)']);
  });

  it('sees an effect with no on (the engine took it as on) and the old fractal amount', () => {
    expect(cutFeatures({ p: { fx: [{ t: 'grain' }] } })).toEqual(['an effect (fx)']);
    expect(cutFeatures({ p: { fAmt: 0.4 } })).toEqual(['a fractal amount (fAmt)']);
  });

  it('sees AE grain on a shape', () => {
    expect(cutFeatures({ shapes: [{ id: 's1', gnk: 'uniform' }], p: {}, v: 2 })).toEqual([
      'AE grain (gnk)',
    ]);
    expect(cutFeatures({ shapes: [{ id: 's1', gnk: '' }], p: {}, v: 2 })).toEqual([]);
  });

  it('sees a video on a shape, and a band overlay turned on', () => {
    expect(cutFeatures({ shapes: [{ id: 's1', vsrc: 'clip.mp4' }], p: {}, v: 2 })).toEqual([
      'a video (vsrc)',
    ]);
    expect(cutFeatures({ shapes: [{ id: 's1', vsrc: '' }], p: {}, v: 2 })).toEqual([]);
    expect(cutFeatures({ p: { soOn: false, so2On: true } })).toEqual([
      'a band overlay (soOn, so2On)',
    ]);
    expect(cutFeatures({ p: { soOn: false, so2On: false } })).toEqual([]);
  });

  it('sees a document older than v2, one in a stack of comps too', () => {
    expect(cutFeatures({ shapes: [], p: {} })).toEqual(['a document older than v2 (v)']);
    expect(
      cutFeatures({ shapes: [], p: {}, v: 2, stack: [{ doc: { shapes: [], p: {}, v: 1 } }] }),
    ).toEqual(['a document older than v2 (v)']);
  });
});

export {};
