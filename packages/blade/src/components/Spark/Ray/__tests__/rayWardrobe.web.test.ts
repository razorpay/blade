/* eslint-disable @typescript-eslint/no-explicit-any */
// Blade doesn't ship Ray's wardrobe yet (it's in the character, but it's designed as a component first): the engine has no wardrobe
// code, and the films, which still ask for one as they draw him, get a stand-in that draws nothing.
import { LAZY } from '../engine';
import { FilmHost } from '../FilmHost';
import { wearStandIn } from '../rayWardrobe';

describe('rayWardrobe', () => {
  it('ships no wardrobe code', () => {
    expect(Object.keys(LAZY)).toEqual(['rayFlip']);
  });

  it("gives a film a stand-in that draws nothing, whatever it's told", () => {
    const standIn = wearStandIn() as any;
    const ctx = { drawImage: jest.fn(), fill: jest.fn(), stroke: jest.fn() };
    standIn.wearMsg({ ray: 'wear', q: { hair: 'spiky', eyewear: 'sunglasses', outfit: 'cape' } });
    standIn.wearDraw(ctx, {}, {}, 'light');
    expect(standIn.WEAR.q).toEqual({ hair: 'none', eyewear: 'none', outfit: 'none' });
    expect(ctx.drawImage).not.toHaveBeenCalled();
    expect(ctx.fill).not.toHaveBeenCalled();
    expect(ctx.stroke).not.toHaveBeenCalled();
  });

  it("hands each film its own stand-in for the wardrobe, and fails on a module it doesn't have", () => {
    const real = (global as any).MessageChannel; // (jsdom has none; nothing's said here)
    const port = (): unknown => ({ onmessage: null, postMessage: jest.fn(), close: jest.fn() });
    (global as any).MessageChannel = jest.fn(() => ({ port1: port(), port2: port() }));
    const host = (): FilmHost =>
      new FilmHost({
        film: { mount: jest.fn(), canvases: [], shared: {} } as any,
        tunes: {},
        shared: {},
        onMessage: jest.fn(),
      });
    const one = host();
    const other = host();
    (global as any).MessageChannel = real;
    expect(one.mod('rayWear')).toBe(one.mod('rayWear'));
    expect(one.mod('rayWear')).not.toBe(other.mod('rayWear'));
    expect(() => one.mod('rayTour')).toThrow('no shared module rayTour');
  });
});
