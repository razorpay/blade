import type { FreshDoc, FreshKey, FreshSuccessPiece } from '../RazorSenseEngine/types';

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
 * big as tuned and settles to the new size (as the cards page plays it). `top` 0 sizes it whole, its rise too (RazorSense's orb
 * alone, sized with its box as today's circle is). The same document at 1.
 */
/** the orb's comp's keys in the document */
const orbKeysOf = (doc: FreshDoc): Record<string, Key[] | undefined> | undefined =>
  (doc.stack as Layer[] | undefined)?.find((layer) => layer.id === ORB_COMP)?.doc?.K;

const withOrbSize = (doc: FreshDoc, orbSize: number, top: number): FreshDoc => {
  const keys = orbKeysOf(doc);
  if (orbSize === 1 || !keys) return doc;
  const sized = { ...keys };
  for (const name of SIZED_KEYS) {
    sized[name] = keys[name]?.map((k) => (k.t >= top - 1e-3 ? { ...k, v: k.v * orbSize } : k));
  }
  return {
    ...doc,
    stack: (doc.stack as Layer[]).map((layer) =>
      layer.id === ORB_COMP ? { ...layer, doc: { ...layer.doc, K: sized } } : layer,
    ),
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

/** the orb's opacity and size keys in the document (what its white tick follows out with no badge); null if it has none */
const orbFadeOf = (doc: FreshDoc): { op: FreshKey[]; s: FreshKey[] } | null => {
  const keys = orbKeysOf(doc);
  const op = keys?.['s:sDrop:op'];
  const s = keys?.['s:sDrop:s'];
  return op && s ? { op: (op as unknown) as FreshKey[], s: (s as unknown) as FreshKey[] } : null;
};

export { withOrbSize, pieceWithOrbSize, orbFadeOf, ORB_COMP };
