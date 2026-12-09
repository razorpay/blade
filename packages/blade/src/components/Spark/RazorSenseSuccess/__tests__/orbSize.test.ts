import { pieceWithOrbSize, withOrbSize, ORB_COMP } from '../orbSize';
import { successDark } from '../comps/successDark';
import { successLight } from '../comps/successLight';
import { successPieceDark, successPieceLight } from '../piece';
import type { FreshDoc } from '../../RazorSenseEngine/types';

type Key = { t: number; v: number };
const orbKeys = (doc: FreshDoc): Record<string, Key[]> =>
  (doc.stack as { id: string; doc: { K: Record<string, Key[]> } }[]).find((x) => x.id === ORB_COMP)!
    .doc.K;

describe("RazorSenseSuccess's orbSize", () => {
  it.each([
    ['light', successLight, successPieceLight],
    ['dark', successDark, successPieceDark],
  ] as const)(
    '%s: its size and blur from its arrival on are x orbSize; its rise starts as tuned; nothing else moves',
    (_mode, doc, piece) => {
      const top = piece.moments.top;
      const before = orbKeys(doc);
      const after = orbKeys(withOrbSize(doc, 0.7, top));
      for (const name of ['s:sDrop:s', 's:sDrop:bh', 's:sDrop:bv']) {
        after[name].forEach((k, i) => {
          const tuned = before[name][i].v;
          expect(k.v).toBeCloseTo(k.t >= top ? tuned * 0.7 : tuned);
        });
      }
      // (it still comes in big: the rise's first key is as tuned)
      expect(after['s:sDrop:s'][0].v).toBe(before['s:sDrop:s'][0].v);
      // (its path and fade aren't sizes)
      expect(after['s:sDrop:y']).toBe(before['s:sDrop:y']);
      expect(after['s:sDrop:op']).toBe(before['s:sDrop:op']);
      // (the tuned document itself is untouched)
      expect(orbKeys(doc)['s:sDrop:s']).toEqual(before['s:sDrop:s']);
    },
  );

  it('at 1 (the default, and RazorSense circleSlideUp) the tuned document and piece, as they are', () => {
    expect(withOrbSize(successLight, 1, successPieceLight.moments.top)).toBe(successLight);
    expect(pieceWithOrbSize(successPieceLight, 1)).toBe(successPieceLight);
  });

  it("the white tick over the orb scales with it; the check it turns into doesn't", () => {
    const sized = pieceWithOrbSize(successPieceLight, 0.7);
    expect(sized.tick.size).toBeCloseTo(successPieceLight.tick.size * 0.7);
    expect(sized.tick.stroke).toBeCloseTo(successPieceLight.tick.stroke * 0.7);
    expect(sized.hand).toBe(successPieceLight.hand);
    expect(sized.badge).toBe(successPieceLight.badge);
  });
});
