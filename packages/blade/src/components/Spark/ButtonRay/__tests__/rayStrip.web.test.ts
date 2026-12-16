import { makeRayStrip, stripFrames, stripRegion } from '../rayStrip';

/**
 * Pixels of the RazorSense engine's own frames of the strip (Chrome, WebGL2; seeked to t, so dithered with seed 0): column, row
 * (top first), and premultiplied RGBA. Each a 4 x 3 grid over the strip and its most coloured pixel; the engine is the reference,
 * and the GPU's float rounding puts a pixel at most 1/255 from it (every frame of the play and the hold was compared this way,
 * at every Button size, light and dark, 1x, 1.5x and 2x).
 */
const ENGINE: {
  mode: 'light' | 'dark';
  w: number;
  h: number;
  dpr: number;
  frames: Record<string, number[][]>;
}[] = [
  {
    mode: 'light',
    w: 130,
    h: 36,
    dpr: 2,
    frames: {
      0.2: [
        [26, 10, 72, 73, 75, 75],
        [104, 10, 70, 71, 73, 73],
        [182, 10, 31, 31, 31, 31],
        [247, 10, 7, 7, 7, 7],
        [26, 36, 176, 181, 190, 190],
        [104, 36, 172, 177, 188, 188],
        [182, 36, 123, 125, 129, 130],
        [247, 36, 59, 59, 59, 60],
        [26, 61, 226, 232, 246, 246],
        [104, 61, 222, 230, 245, 246],
        [182, 61, 212, 215, 223, 223],
        [247, 61, 165, 165, 165, 166],
        [95, 64, 224, 232, 249, 249],
      ],
      0.6: [
        [26, 10, 0, 0, 0, 0],
        [104, 10, 7, 7, 7, 7],
        [182, 10, 38, 38, 38, 38],
        [247, 10, 70, 70, 71, 71],
        [26, 36, 5, 5, 5, 5],
        [104, 36, 56, 56, 56, 57],
        [182, 36, 137, 139, 142, 143],
        [247, 36, 176, 179, 186, 186],
        [26, 61, 33, 33, 33, 35],
        [104, 61, 159, 159, 159, 162],
        [182, 61, 220, 223, 229, 230],
        [247, 61, 225, 232, 245, 245],
        [258, 53, 215, 222, 236, 236],
      ],
      6: [
        [26, 10, 0, 0, 0, 0],
        [247, 10, 0, 0, 0, 0],
        [104, 36, 0, 0, 0, 0],
        [247, 36, 2, 2, 2, 2],
        [26, 61, 0, 0, 0, 0],
        [247, 61, 12, 12, 12, 13],
      ],
    },
  },
  {
    mode: 'dark',
    w: 161,
    h: 48,
    dpr: 1.5,
    frames: {
      0.2: [
        [24, 10, 1, 1, 3, 14],
        [96, 10, 2, 2, 4, 17],
        [169, 10, 0, 0, 1, 3],
        [229, 10, 0, 0, 0, 0],
        [24, 36, 14, 16, 39, 127],
        [96, 36, 14, 15, 39, 139],
        [169, 36, 7, 7, 17, 67],
        [229, 36, 1, 1, 2, 13],
        [24, 61, 23, 22, 57, 239],
        [96, 61, 27, 42, 102, 242],
        [169, 61, 21, 19, 48, 205],
        [229, 61, 10, 10, 22, 112],
        [94, 69, 28, 44, 108, 251],
      ],
      0.6: [
        [24, 10, 0, 0, 0, 0],
        [96, 10, 0, 0, 0, 0],
        [169, 10, 1, 1, 2, 8],
        [229, 10, 2, 2, 5, 19],
        [24, 36, 0, 0, 0, 0],
        [96, 36, 2, 2, 4, 21],
        [169, 36, 10, 11, 27, 99],
        [229, 36, 14, 13, 31, 143],
        [24, 61, 1, 1, 1, 8],
        [96, 61, 13, 12, 26, 136],
        [169, 61, 23, 22, 53, 227],
        [229, 61, 25, 30, 75, 244],
        [239, 68, 27, 40, 98, 251],
      ],
      6: [
        [24, 10, 0, 0, 0, 0],
        [229, 10, 0, 0, 0, 0],
        [96, 36, 0, 0, 0, 0],
        [229, 36, 0, 0, 0, 2],
        [229, 61, 3, 3, 6, 37],
        [241, 71, 9, 8, 17, 101],
      ],
    },
  },
];

describe('rayStrip', () => {
  it.each(ENGINE)(
    "draws the engine's frames ($mode, a $w x $h strip at $dpr x): each channel within 1/255",
    ({ mode, w, h, dpr, frames }) => {
      const strip = stripFrames(mode, stripRegion(w, h), w, h, dpr);
      expect([strip.width, strip.height]).toEqual([Math.round(w * dpr), Math.round(h * dpr)]);
      const out = new Uint8ClampedArray(strip.width * strip.height * 4);
      Object.entries(frames).forEach(([t, pixels]) => {
        strip.draw(Number(t), 0, out);
        pixels.forEach(([col, row, ...engine]) => {
          const at = 4 * (row * strip.width + col);
          const mine = [...out.slice(at, at + 4)];
          mine.forEach((value, c) => {
            if (Math.abs(value - engine[c]) > 1) {
              throw new Error(`t ${t}, pixel ${col},${row}: ${mine} (the engine's ${engine})`);
            }
          });
        });
      });
    },
  );

  it('holds once the sweep has arrived (its keyframe ends with the dither off)', () => {
    const light = stripFrames('light', stripRegion(130, 36), 130, 36, 2);
    expect(light.end).toBe(2.4168);
    expect(stripFrames('dark', stripRegion(130, 36), 130, 36, 2).end).toBe(2.4199);
    const atEnd = new Uint8ClampedArray(light.width * light.height * 4);
    const later = new Uint8ClampedArray(atEnd.length);
    light.draw(light.end, 0, atEnd);
    light.draw(30, 0, later);
    expect(later).toEqual(atEnd);
  });

  it("dithers each frame anew (the engine's own noise: under 1/255 a channel either way, so two frames are under 2/255 apart)", () => {
    const strip = stripFrames('dark', stripRegion(112, 32), 112, 32, 1);
    const one = new Uint8ClampedArray(strip.width * strip.height * 4);
    const next = new Uint8ClampedArray(one.length);
    strip.draw(0.5, 40, one);
    strip.draw(0.5, 41, next);
    expect(next).not.toEqual(one);
    expect(Math.max(...next.map((v, i) => Math.abs(v - one[i])))).toBeLessThanOrEqual(2);
  });

  it("draws nothing as it's made (it isn't shown till it plays), its first frame as it plays, and again as it resizes", () => {
    // (a 2D context and a ResizeObserver, which jsdom hasn't: the observer told by hand)
    const puts: number[] = [];
    const ctx = {
      createImageData: (w: number, h: number) => ({
        data: new Uint8ClampedArray(w * h * 4),
        width: w,
        height: h,
      }),
      putImageData: () => puts.push(performance.now()),
    };
    jest
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue((ctx as unknown) as CanvasRenderingContext2D);
    const resized: (() => void)[] = [];
    const saved = window.ResizeObserver;
    window.ResizeObserver = (class {
      constructor(callback: () => void) {
        resized.push(callback);
      }
      observe(): void {
        // (told by hand)
      }
      disconnect(): void {
        // (nothing to stop)
      }
    } as unknown) as typeof ResizeObserver;
    const frames: FrameRequestCallback[] = [];
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    try {
      const host = document.createElement('span');
      let width = 112;
      Object.defineProperty(host, 'clientWidth', { get: () => width });
      Object.defineProperty(host, 'clientHeight', { get: () => 32 });
      const strip = makeRayStrip(host, 'light', stripRegion(112, 32));
      resized.forEach((tell) => tell());
      expect(host.querySelector('canvas')).not.toBeNull();
      expect(puts).toHaveLength(0);

      strip?.restart();
      frames.shift()?.(1000);
      expect(puts).toHaveLength(1);

      // (resized mid-hover: its canvas is cleared, so its frame is drawn again at once)
      width = 120;
      resized.forEach((tell) => tell());
      expect(puts).toHaveLength(2);
      strip?.destroy();
      expect(host.childElementCount).toBe(0);
    } finally {
      window.ResizeObserver = saved;
      jest.restoreAllMocks();
    }
  });

  it("is null where there's no 2D canvas (the button keeps its own hover)", () => {
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    try {
      const host = document.createElement('span');
      expect(makeRayStrip(host, 'light', stripRegion(130, 36))).toBeNull();
      expect(host.childElementCount).toBe(0);
    } finally {
      jest.restoreAllMocks();
    }
  });
});
