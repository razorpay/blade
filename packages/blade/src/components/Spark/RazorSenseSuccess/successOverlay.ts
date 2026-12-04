import type { FreshKey, FreshSuccessPiece } from '../RazorSenseEngine/types';
import { cubicBezier } from '../RazorSenseEngine/ease';

/** the orb's tick, and Blade's CheckIcon's centreline (4,12 9,17 20,6 of 24), as points of a 100 x 100 box */
const TICK = [
  [23, 52],
  [42, 70],
  [78, 31],
];
const CHECK = [
  [16.667, 50],
  [37.5, 70.833],
  [83.333, 25],
];

/**
 * The label under the badge (`label`): success-blob's piece has no text of its own (its page hides the chat's text while the piece
 * plays), so it takes its beat from the badge's, as today's success card brings its heading in after its badge: LABEL_AFTER s after
 * the badge starts popping, fading in and rising LABEL_RISE px over LABEL_DUR s on an ease-out
 */
const LABEL_AFTER = 0.3;
const LABEL_DUR = 0.5;
const LABEL_RISE = 20;
const LABEL_EASE = [0, 0, 0.58, 1];

/** One frame of what's drawn over the orb (CSS px from the badge's middle), changed in place: nothing is made per frame but its path. */
type SuccessOverlay = {
  /** the badge: shown (it has started), its scale (its ease goes past 1 and back) and opacity */
  badge: { isShown: boolean; scale: number; opacity: number };
  /** the label: its opacity and how far below its place it still is (CSS px) */
  label: { opacity: number; y: number };
  /** the tick turning into the check: its box's middle and size, its scale and opacity, its path and stroke (in its 100 x 100 box), colour, round caps, how much of it is drawn in (dash offset: 1 none, 0 all) */
  tick: {
    x: number;
    y: number;
    size: number;
    scale: number;
    opacity: number;
    d: string;
    stroke: number;
    color: [number, number, number];
    /** past the hand-off with no colour to blend to (the token couldn't be read): drawn in the check's token itself, not `color` */
    isInk: boolean;
    isRound: boolean;
    dashOffset: number;
  };
};

const makeOverlay = (): SuccessOverlay => ({
  badge: { isShown: false, scale: 0, opacity: 0 },
  label: { opacity: 0, y: LABEL_RISE },
  tick: {
    x: 0,
    y: 0,
    size: 0,
    scale: 0,
    opacity: 0,
    d: '',
    stroke: 0,
    color: [255, 255, 255],
    isInk: false,
    isRound: true,
    dashOffset: 1,
  },
});

/** a numbers track's value at t, as the engine evaluates it */
const valueAt = (keys: FreshKey[], t: number): number => {
  const n = keys.length;
  if (t <= keys[0].t) return keys[0].v as number;
  if (t >= keys[n - 1].t) return keys[n - 1].v as number;
  let i = 0;
  while (keys[i + 1].t <= t) i += 1;
  const a = keys[i];
  const b = keys[i + 1];
  if (a.e === 'hold') return a.v as number;
  const u = (t - a.t) / (b.t - a.t);
  return (
    (a.v as number) + ((b.v as number) - (a.v as number)) * cubicBezier(a.e ?? [0, 0, 1, 1], u)
  );
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const hexRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

/**
 * What's drawn over the orb at time t (success-blob's overlay.js piece(t)): Blade's badge popping in where the orb is as step 2
 * starts, and the orb's white tick, drawn in on it as it arrives, then turning into the badge's check (its size, stroke, shape,
 * colour and place). `ink` is the check's colour (Blade's positive icon colour) as RGB; null when it couldn't be read, then there's no
 * blend: the tick stays white and is drawn in the token itself from halfway through the hand-off. With the tick off, the check comes in
 * with the badge.
 */
const overlayAt = (
  piece: FreshSuccessPiece,
  t: number,
  ink: [number, number, number] | null,
  out: SuccessOverlay,
): SuccessOverlay => {
  const { moments: m, tick: T, hand: H, badge: Bd, cssPerComp: z } = piece;
  const bu = (t - m.badge) / Math.max(0.01, Bd.dur);
  const be = cubicBezier(Bd.ease, bu);
  const badgeScale = Math.max(0, Bd.from + (1 - Bd.from) * be);
  out.badge.isShown = bu > 0;
  out.badge.scale = badgeScale;
  out.badge.opacity = clamp01(be);
  const le = cubicBezier(LABEL_EASE, (t - m.badge - LABEL_AFTER) / LABEL_DUR);
  out.label.opacity = le;
  out.label.y = LABEL_RISE * (1 - le);
  const u = (t - m.tick) / Math.max(0.01, T.dur);
  const e = cubicBezier(T.ease, u);
  const hu = (t - m.hand) / Math.max(0.01, H.dur);
  const he = T.on ? cubicBezier(H.ease, hu) : 1;
  const hc = clamp01(he);
  const mix = (a: number, b: number): number => a + (b - a) * he;
  // the orb's middle now, from where it is as step 2 starts (the badge's middle)
  const rise = (valueAt(piece.y, t) - valueAt(piece.y, m.B)) * z;
  const size = mix(T.size * z, H.size);
  out.tick.size = size;
  out.tick.x = 0;
  out.tick.y = T.on ? mix(rise, 0) : 0;
  out.tick.scale = T.on ? T.from + (1 - T.from) * e : badgeScale;
  out.tick.opacity = T.on ? (u <= 0 ? 0 : 1) : clamp01(be);
  out.tick.stroke = (mix(T.stroke * z, H.stroke) / Math.max(0.5, size)) * 100;
  out.tick.d = `M${TICK.map(
    (q, i) => `${mix(q[0], CHECK[i][0]).toFixed(2)} ${mix(q[1], CHECK[i][1]).toFixed(2)}`,
  ).join(' L')}`;
  const white = hexRgb(T.color);
  for (let i = 0; i < 3; i += 1)
    out.tick.color[i] = ink ? Math.round(white[i] + (ink[i] - white[i]) * hc) : white[i];
  out.tick.isInk = !ink && hc >= 0.5;
  out.tick.isRound = T.caps === 'round' || hc >= 0.5;
  out.tick.dashOffset = T.on ? 1 - clamp01(e) : 0;
  return out;
};

/**
 * What the white tick needs with no badge, made once as it starts (not per frame): the piece with its badge and the tick's turn into
 * the check never coming, and the orb's own opacity and size keys (its comp's, null if it has none), with its size as it starts to fade
 */
type TickOnly = {
  piece: FreshSuccessPiece;
  fade: { op: FreshKey[]; s: FreshKey[] } | null;
  fadesFrom: number;
  settledSize: number;
};

const tickOnlyFor = (
  piece: FreshSuccessPiece,
  fade: { op: FreshKey[]; s: FreshKey[] } | null,
): TickOnly => {
  const fadesFrom = piece.moments.f0 ?? piece.moments.B;
  return {
    piece: { ...piece, moments: { ...piece.moments, badge: Infinity, hand: Infinity } },
    fade,
    fadesFrom,
    settledSize: fade ? Math.max(1e-3, valueAt(fade.s, fadesFrom)) : 1,
  };
};

/**
 * What's drawn over the orb with no badge (`showBadge={false}`): the orb's white tick, drawn in on it as it arrives and staying
 * white on it, then shrinking and fading out with the orb, by the orb's own size and opacity keys.
 */
const tickOnlyAt = (tick: TickOnly, t: number, out: SuccessOverlay): SuccessOverlay => {
  overlayAt(tick.piece, t, null, out);
  if (tick.fade && t > tick.fadesFrom) {
    out.tick.scale *= valueAt(tick.fade.s, t) / tick.settledSize;
    out.tick.opacity *= clamp01(valueAt(tick.fade.op, t));
  }
  return out;
};

export { LABEL_AFTER, LABEL_DUR, hexRgb, makeOverlay, overlayAt, tickOnlyAt, tickOnlyFor, valueAt };
export type { SuccessOverlay, TickOnly };
