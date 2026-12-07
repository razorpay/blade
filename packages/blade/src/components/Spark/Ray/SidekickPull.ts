/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Internal (web): RaySidekickPull's director, flow 10.5's sidekick pull (ray/tools/flow/sidekick_pull.js, Figma 848:1875), ported.
 *
 *   hover    on the trigger (the floating bar's Ask Ray), the panel shut: canon Hide and show's second half (the hop up out of the
 *            chat box) turned on his side: he jumps out of the screen's right edge, his floor on it, at the panel's middle height, and
 *            stands there (his breath, his blinks, looking at the bar); off the trigger: its first half, back in
 *   open     1 squash: he presses into the edge, his eyes squeezing shut    2 reach: out and stretched while the panel hasn't moved
 *            (the tension)    3 the panel gives: it comes after him (a heavy start), his stretch easing off as it comes, gone as it
 *            lands    4 back in behind its edge, his eyes opening, then `onPullEnd` (the app brings its own Ray up on the panel's
 *            chat input: `isVisible`)
 *   him      Ray Studio's engine on a canvas of his own just under the panel (its sibling, before it), turned 90° to the left: his floor
 *            on the panel's edge, eyes underneath; the slits tilt angrily
 *
 * The panel is the app's: an element fixed to the viewport's right edge (`right` its gap to the edge), shut off past it
 * (`translateX(calc(100% + right))`) and open at rest (`none`). While he pulls, its transform is his (inline, no transition); once
 * it's in, its own CSS again (the same place).
 */
import { RayCore, CANON } from './engine';
import type { RayCoreApi, RayFrame, RayView } from './engineTypes';

const RC: RayCoreApi = RayCore; // (typed: an export that no longer matches fails the type check)

type Curve = [number, number, number, number];

/**
 * The pull's timing and his look: flow 10.5's, the user's tune (ray/settings/ray-sidekick.json, group pull2). ms; 0..1 amounts;
 * degrees; Ray px.
 */
const Q = {
  hopSpd: 2, // the hover's hop: canon Hide and show's halves at this speed
  sqMs: 150, // 1 the squash into the edge
  squash: 0.22,
  reachMs: 170, // 2 out and stretched, the panel still
  stretch: 0.5,
  pDelay: 110, // 3 the panel comes after him, from the squash's end (a heavy start)
  pMs: 700,
  pCurve: [0.45, 0, 0.15, 0.99] as Curve,
  over: 0, // (an overshoot past its place, px; off)
  gap: 0, // 4 back in behind its edge, then up on the chat box
  bMs: 200,
  bCurve: [0.58, -0.02, 0.99, 0.06] as Curve,
  hopGap: 40,
  eyes: 0.88, // his eyes squeezing shut from the click (a squint), their angry tilt, when they open (before the panel's in: eyeAt)
  angry: 20,
  eyeClose: 120,
  eyeAt: -150,
  eyeOpen: 90,
  pop: 0.35, // they pop wide as they open
  relax: 280, // his body back to his base pose going in
  lean: 5,
  tremble: 2.05, // the strain, only while his eyes are shut
  look: 25,
  tuck: 0.5, // his floor this far past the edge
};
// canon Hide and show's halves (canon hide: rest at 400, gone at 867; up at 1883, landed at 2183, + its spring), and the hop up
// out of the chat box at the sidekick's speed (the panel's Ray coming up: onPullEnd waits for nothing, this is when it's called)
const HS = { out: [400, 900], in: [1600, 2250], spd: 2 };
const HOP = Math.round((HS.in[1] - HS.in[0]) / HS.spd);
const CLOSE_MS = 500; // a closing panel's slide (+ a beat): the hover waits for it

const c01 = (x: number): number => Math.max(0, Math.min(1, x));
const sm = (x: number): number => {
  const k = c01(x);
  return k * k * (3 - 2 * k);
};
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const hump = (x: number): number => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x) ** 2);
const CURVES = new Map<string, (x: number) => number>();
const curve = (c: Curve): ((x: number) => number) => {
  const key = c.join(',');
  let f = CURVES.get(key);
  if (!f) {
    f = RC.bezier(c);
    CURVES.set(key, f);
  }
  return f;
};

type PullOptions = {
  trigger: HTMLElement | null;
  panel: HTMLElement;
  input: HTMLElement | null;
  // the page's content beside the panel (flow 9's card): the panel's edge pushes its right edge, `gap` px off, as it comes in
  content: HTMLElement | null;
  gap: number;
  width: number;
  mode: 'light' | 'dark';
  isOpen: boolean;
  onPullEnd: () => void;
};

type Moment = {
  p: number;
  pEnd: number;
  e: number;
  sq: number;
  ln: number;
  q: number;
  look: number;
  lx: number;
  wide: number;
  b1: number;
  hop: number;
  end: number;
};

class SidekickPull {
  private o: PullOptions;
  private cv: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private hide: any;
  private raf = 0;
  private last = 0;
  private isStill: boolean;
  private dims = { cw: 0, d: 0 };
  // the pull: on, its clock, the panel held (not free), his hand-off done (shown), the panel's travel and gap, where the hover left him
  private S = {
    on: false,
    free: true,
    shown: true,
    u: 0,
    fw: 6,
    W: 0,
    D: 466,
    e0: 0,
    lk: [0, 0],
    // the content: its right edge at rest (R0) and its containing block's right edge (CR), while the pull places it
    st: null as { R0: number; CR: number } | null,
  };
  // the hover: '' (in), 'in' (hopping out), 'up' (standing out), 'out' (hopping back)
  private HV: {
    want: boolean;
    btn: boolean;
    typing: boolean;
    st: '' | 'in' | 'up' | 'out';
    t: number;
    idle: number;
    f: RayFrame | null;
    closeT: number;
  } = {
    want: false,
    btn: false,
    typing: false,
    st: '',
    t: 0,
    idle: 0,
    f: null,
    closeT: 0,
  };
  private off: (() => void)[] = [];

  constructor(options: PullOptions) {
    this.o = options;
    this.isStill =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.hide = RC.simulate((CANON as any).hide, { seed: 1 });
    const cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.setAttribute('data-blade-component', 'ray-sidekick-pull');
    const z = getComputedStyle(options.panel).zIndex;
    // under the panel: its sibling just before it, at its z-index (later in the page = on top), so the panel covers him
    cv.style.cssText = `position:fixed; left:0; top:0; pointer-events:none; display:none;${
      z && z !== 'auto' ? ` z-index:${z};` : ''
    }`;
    options.panel.parentNode?.insertBefore(cv, options.panel);
    this.cv = cv;
    this.ctx = cv.getContext('2d');
    if (options.isOpen) this.HV.closeT = performance.now();
    this.listen();
  }

  private listen(): void {
    const { trigger, input } = this.o;
    const on = (el: HTMLElement, ev: string, fn: () => void): void => {
      el.addEventListener(ev, fn);
      this.off.push(() => el.removeEventListener(ev, fn));
    };
    const want = (): void => {
      this.HV.want = this.HV.btn || this.HV.typing;
      this.wake();
    };
    if (trigger) {
      on(trigger, 'pointerenter', () => {
        this.HV.btn = true;
        want();
      });
      on(trigger, 'pointerleave', () => {
        this.HV.btn = false;
        want();
      });
    }
    if (input) {
      // typing in the bar pops him out too (flow 10.3)
      const typing = (): void => {
        const value = (input as HTMLInputElement).value;
        this.HV.typing =
          document.activeElement === input && typeof value === 'string' && value.trim() !== '';
        want();
      };
      for (const ev of ['input', 'focus', 'blur']) on(input, ev, typing);
    }
  }

  setMode(mode: 'light' | 'dark'): void {
    this.o.mode = mode;
  }

  setWidth(width: number): void {
    this.o.width = width;
  }

  setGap(gap: number): void {
    this.o.gap = gap;
  }

  /** The panel opens (he pulls it in) or shuts (stop where he is: its own CSS takes it out). Call before the browser paints. */
  setOpen(isOpen: boolean): void {
    if (isOpen === this.o.isOpen) return;
    this.o.isOpen = isOpen;
    if (!isOpen) {
      this.stop();
      this.HV.closeT = performance.now();
      this.wake();
      return;
    }
    if (!this.start()) this.o.onPullEnd();
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.off.forEach((fn) => fn());
    this.off = [];
    if (this.S.on) this.release();
    this.cv.remove();
  }

  // ---- the pull ----
  private start(): boolean {
    const { panel } = this.o;
    if (this.isStill || !this.ctx) return false;
    const S = this.S;
    const HV = this.HV;
    S.fw = parseFloat(getComputedStyle(panel).right) || 6; // (from its edge on the screen's edge)
    S.W = panel.offsetWidth;
    S.D = S.W + S.fw;
    S.st = null;
    const { content } = this.o;
    if (content) {
      // (read before its transition is stopped: a class that just opened it reads as where it was)
      const r = content.getBoundingClientRect();
      const rv = parseFloat(getComputedStyle(content).right) || 0;
      S.st = { R0: r.right, CR: r.right + rv };
      content.style.setProperty('transition', 'none', 'important');
      content.style.setProperty('right', `${rv}px`, 'important');
    }
    panel.style.transition = 'none';
    panel.style.opacity = '1';
    panel.style.transform = `translateX(${S.D}px)`;
    S.u = 0;
    S.on = true;
    S.free = false;
    S.shown = false;
    // from where the hover left him: out (standing, or part way up its hop) or not out at all (he comes out as he squashes)
    HV.btn = false; // (the pointer never 'leaves' a trigger that's covered: no stale hover after)
    HV.typing = false;
    const hopT = (h: number[]): number => Math.max(1, h[1] - h[0]);
    S.e0 =
      HV.st === 'up'
        ? 1
        : HV.st === 'in'
        ? c01((HV.t * Q.hopSpd) / hopT(HS.in))
        : HV.st === 'out'
        ? 1 - c01((HV.t * Q.hopSpd) / hopT(HS.out))
        : 0;
    const FIG = RC.FIG;
    S.lk = HV.f?.eyeOff && HV.st ? [HV.f.eyeOff[0][0] / FIG, HV.f.eyeOff[0][1] / FIG] : [0, 0];
    HV.st = '';
    HV.want = false;
    HV.f = null;
    this.last = 0;
    this.wake();
    return true;
  }

  private release(): void {
    if (this.S.free) return;
    this.S.free = true;
    const { panel, content } = this.o;
    panel.style.transform = '';
    panel.style.transition = '';
    panel.style.opacity = '';
    if (content) {
      content.style.removeProperty('right');
      content.style.removeProperty('transition');
    }
  }

  private stop(): void {
    if (!this.S.on) return;
    this.S.on = false;
    this.release();
    this.hideCv();
  }

  // the whole move at u ms after it opened
  private at(u: number): Moment {
    const S = this.S;
    const D = S.D || 466;
    const pM = Math.max(1, Q.pMs);
    const sqM = Math.max(1, Q.sqMs);
    const rM = Math.max(1, Q.reachMs);
    const bM = Math.max(1, Q.bMs);
    const p0 = sqM + Q.pDelay;
    const u1 = p0 + pM;
    const b0 = u1 + Math.max(0, Q.gap);
    const b1 = b0 + bM;
    const hop = b1 + Math.max(0, Q.hopGap);
    const eo = u1 + Q.eyeAt;
    const pbAt = (v: number): number => curve(Q.pCurve)(c01((v - p0) / pM));
    const pb = pbAt(u);
    const p = pb + (Q.over > 0 ? (Q.over / D) * hump((u - p0 - 0.55 * pM) / (0.65 * pM)) : 0);
    const pEnd = p0 + pM * (Q.over > 0 ? 1.2 : 1);
    const e0 = S.e0;
    // (the tension: all of it till the panel moves, none once it's in)
    const sqAt = (v: number): number =>
      v < sqM
        ? Q.squash * sm(v / sqM)
        : lerp(Q.squash, -Q.stretch * Math.max(0, 1 - pbAt(v)) ** 0.7, sm((v - sqM) / rM));
    let e: number, sq: number;
    let ln = 0;
    let look = 0;
    let lx = 0;
    if (u < sqM) {
      // 1: the squash into the edge (out first if he wasn't)
      const k = sm(u / sqM);
      e = lerp(e0, 1, Math.min(1, k * 1.6));
      sq = sqAt(u);
      lx = lerp(S.lk[0], 0, k);
      look = lerp(S.lk[1], 0, k);
    } else if (u < b0) {
      // 2 + 3: out and stretched, the panel coming after him, the stretch easing off as it comes
      const r = sm((u - sqM) / rM);
      const ten = Math.max(0, 1 - pb) ** 0.7;
      e = 1;
      sq = sqAt(u);
      ln = Q.lean * r * ten;
      look = -Q.look * r;
    } else {
      // 4: back in, his body easing back to his base pose
      const tau = u - b0;
      const k = 1 - sm(tau / Math.max(1, Q.relax));
      e = 1 - curve(Q.bCurve)(c01(tau / bM));
      sq = sqAt(b0) * k;
      look = -Q.look * (1 - sm(tau / 120)) + Q.look * 0.8 * sm(tau / 160);
    }
    const shut = (v: number): number => Q.eyes * sm(v / Math.max(1, Q.eyeClose)); // shut from the click (the squash)
    const q = u < eo ? shut(u) : shut(eo) * (1 - sm((u - eo) / Math.max(1, Q.eyeOpen)));
    const wide = u < eo ? 0 : Q.pop * hump((u - eo) / 260);
    // (the tremble: only while they're shut)
    const tk =
      Q.eyes > 0 ? Math.min(1, (u < eo ? q : shut(eo) * (1 - sm((u - eo) / 50))) / Q.eyes) : 0;
    ln += Q.tremble * tk * Math.sin((u / 1000) * 2 * Math.PI * 13) * 1.3;
    return {
      p,
      pEnd,
      e: Math.max(0, Math.min(1, e)),
      sq,
      ln,
      q: Math.min(0.95, q),
      look,
      lx,
      wide,
      b1,
      hop,
      end: Math.max(pEnd, hop + HOP),
    };
  }

  // one frame of it at u
  private frame(u: number): Moment {
    const S = this.S;
    const { panel } = this.o;
    S.u = u;
    const A = this.at(u);
    const cwv = document.documentElement.clientWidth;
    // (read before the transform write below: a read after it forces a reflow each frame; only its x moves)
    const r = panel.getBoundingClientRect();
    if (!S.free) {
      const off = (1 - A.p) * S.D;
      panel.style.transform = `translateX(${off.toFixed(2)}px)`;
      if (S.st && this.o.content) {
        // (the content's right edge: pushed by the panel's left edge, gap px off, never past where it rests)
        const x = Math.min(S.st.R0, cwv - S.fw - S.W + off - this.o.gap);
        this.o.content.style.setProperty('right', `${(S.st.CR - x).toFixed(2)}px`, 'important');
      }
      if (u >= A.pEnd) this.release();
    }
    if (u >= A.hop && !S.shown) {
      // he's in: the app brings its Ray up out of the chat box (the panel may still be settling: it goes on below)
      S.shown = true;
      this.hideCv();
      this.o.onPullEnd();
    }
    if (S.shown) {
      if (S.free && u >= A.end) S.on = false;
      return A;
    }
    const { w, H } = this.geo();
    const xL = cwv - S.fw - S.W + (1 - (S.free ? 1 : A.p)) * S.D;
    const Hs = H * (1 - A.sq);
    const rootX = xL + Q.tuck + (1 - A.e) * (Hs + 6);
    if (u >= A.b1 || rootX - Hs * 1.05 >= xL) {
      this.hideCv(); // all behind the panel
      return A;
    }
    this.draw(rootX, r.top + r.height / 2, w, this.pose(u, A));
    return A;
  }

  // the pull's frame from its values
  private pose(t: number, A: Moment): RayFrame {
    const FIG = RC.FIG;
    const off = [A.lx * FIG, A.look * FIG];
    return {
      t,
      pose: { squash: A.sq, lean: A.ln, x: 0, y: 0 },
      eyes: [0, 1].map((j) => ({
        from: 'open',
        to: 'wide',
        u: A.wide,
        blink: 0,
        squint: A.q,
        // (the slits' angry tilt: inner ends down as they shut)
        rot: (j ? -1 : 1) * Q.angry * (Q.eyes > 0 ? Math.min(1, A.q / Q.eyes) : 0),
      })),
      eyeOff: [off, off],
    };
  }

  // ---- the hover: canon's hop out of the box, sideways out of the screen's right edge; standing there; its hop back in ----
  private hover(dt: number): void {
    const HV = this.HV;
    const now = performance.now();
    const want = HV.want && !this.isStill && !this.o.isOpen && now - HV.closeT > CLOSE_MS;
    const sp2 = Math.max(0.2, Q.hopSpd);
    if (want && (HV.st === '' || HV.st === 'out')) {
      HV.st = 'in';
      HV.t = 0;
    }
    if (!want && (HV.st === 'in' || HV.st === 'up')) {
      HV.st = 'out';
      HV.t = 0;
    }
    if (!HV.st) {
      this.hideCv();
      return;
    }
    HV.t += dt;
    let f: RayFrame;
    const [IN0, IN1] = HS.in;
    const [OUT0, OUT1] = HS.out;
    if (HV.st === 'in') {
      const v = IN0 + HV.t * sp2;
      f = RC.frameAt(this.hide, Math.min(IN1, v));
      if (v >= IN1) {
        HV.st = 'up';
        HV.t = 0;
        HV.idle = 0;
      }
    } else if (HV.st === 'out') {
      const v = OUT0 + HV.t * sp2;
      f = RC.frameAt(this.hide, Math.min(OUT1, v));
      if (v >= OUT1) {
        HV.st = '';
        HV.f = null;
        this.hideCv();
        return;
      }
    } else {
      // standing out: his breath and blinks (canon idle), eyes going to the bar (down-left on the screen), eased in
      HV.idle += dt;
      const FIG = RC.FIG;
      const g = RC.idleFrame(HV.idle);
      const k = sm(HV.idle / 300);
      const L = [-10 * k * FIG, 6 * k * FIG];
      const h = HV.f;
      f = { ...g, eyeOff: [L, L] };
      if (h?.eyeOff && HV.idle < 200) {
        // (from the hop's settling eyes)
        const m = sm(HV.idle / 200);
        f.eyeOff = f.eyeOff.map((o: number[], j: number) =>
          o.map((v, i) => lerp(h.eyeOff[j][i], v, m)),
        );
      }
    }
    HV.f = f;
    const r = this.o.panel.getBoundingClientRect();
    // (his floor on the screen's edge: canon's sink hides him behind it)
    this.draw(document.documentElement.clientWidth + Q.tuck, r.top + r.height / 2, this.geo().w, f);
  }

  // ---- drawing: a frame of him with his floor's middle at (rootX, rootY), turned on his side ----
  private geo(): { w: number; H: number } {
    const BW = RC.BASE[2][0];
    const HR = -RC.BASE[2][1];
    const w = this.o.width;
    return { w, H: (HR * w) / BW };
  }

  private draw(rootX: number, rootY: number, w: number, f: RayFrame): void {
    const { ctx, cv } = this;
    if (!ctx) return;
    const d = Math.min(2, window.devicePixelRatio || 1);
    const CW = Math.round(3 * w);
    const rx = 1.5 * w;
    const ry = 2.3 * w;
    if (this.dims.cw !== CW || this.dims.d !== d) {
      this.dims = { cw: CW, d };
      cv.width = Math.round(CW * d);
      cv.height = Math.round(CW * d);
      cv.style.width = `${CW}px`;
      cv.style.height = `${CW}px`;
      cv.style.transformOrigin = `${rx}px ${ry}px`;
    }
    cv.style.transform = `translate(${(rootX - rx).toFixed(2)}px, ${(rootY - ry).toFixed(
      2,
    )}px) rotate(-90deg)`;
    if (cv.style.display === 'none') cv.style.display = '';
    const view: RayView = { scale: (w * d) / RC.BASE[2][0], ox: rx * d, oy: ry * d };
    RC.draw(ctx, f, view, { mode: this.o.mode, clear: true, shadow: false });
  }

  private hideCv(): void {
    if (this.cv.style.display !== 'none') this.cv.style.display = 'none';
  }

  // ---- the clock: only while there's something to play (a long frame moves it 20 ms at most, so nothing skips) ----
  private wake(): void {
    if (this.raf) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (): void => {
    this.raf = 0;
    const now = performance.now();
    const dt = this.last ? Math.min(20, now - this.last) : 0;
    this.last = now;
    const HV = this.HV;
    try {
      if (this.S.on) {
        const A = this.frame(this.S.u + dt);
        if (this.S.u > A.end + 1500) this.stop(); // (overran: put away)
      } else {
        this.hover(dt);
      }
    } catch (error: unknown) {
      // a failing frame never leaves the panel held, nor the app waiting for him
      this.stop();
      if (!this.S.shown) {
        this.S.shown = true;
        this.o.onPullEnd();
      }
      if (__DEV__) console.error('[RaySidekickPull]', error);
      return;
    }
    // still something to play: his pull, his hover hop or stand, or one waiting for a closing panel to go
    if (this.S.on || HV.st !== '' || (HV.want && !this.o.isOpen))
      this.raf = requestAnimationFrame(this.tick);
  };
}

export { SidekickPull };
