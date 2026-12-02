import type { FreshDoc, FreshSuccessPiece } from '../RazorSenseEngine/types';

/** the orb's own comp in the pack's document (its Comp 3) */
const ORB_COMP = 'cmvkmldz1';
/** the orb's keyed size and its blur (across, down): what `orbSize` scales from the orb's arrival on */
const SIZED_KEYS = ['s:sDrop:s', 's:sDrop:bh', 's:sDrop:bv'];

type Key = { t: number; v: number; [field: string]: unknown };
type Layer = {
  id?: string;
  doc?: { K?: Record<string, Key[] | undefined>; [field: string]: unknown };
  [field: string]: unknown;
};

/**
 * The orb's comp with its settled size x `orbSize`: its size and blur keys from its arrival (`top`, s) on, so it still rises in as
 * big as tuned and settles to the new size (as the cards page plays it). The same document at 1.
 */
const withOrbSize = (doc: FreshDoc, orbSize: number, top: number): FreshDoc => {
  const stack = doc.stack as Layer[] | undefined;
  if (orbSize === 1 || !stack) return doc;
  return {
    ...doc,
    stack: stack.map((layer) => {
      const keys = layer.id === ORB_COMP ? layer.doc?.K : undefined;
      if (!keys) return layer;
      const sized = { ...keys };
      for (const name of SIZED_KEYS) {
        sized[name] = keys[name]?.map((k) => (k.t >= top - 1e-3 ? { ...k, v: k.v * orbSize } : k));
      }
      return { ...layer, doc: { ...layer.doc, K: sized } };
    }),
  };
};

/** the piece with the white tick over the orb at `orbSize` too (its size and stroke; the check it turns into is Blade's own) */
const pieceWithOrbSize = (piece: FreshSuccessPiece, orbSize: number): FreshSuccessPiece =>
  orbSize === 1
    ? piece
    : {
        ...piece,
        tick: {
          ...piece.tick,
          size: piece.tick.size * orbSize,
          stroke: piece.tick.stroke * orbSize,
        },
      };

export { withOrbSize, pieceWithOrbSize, ORB_COMP };
