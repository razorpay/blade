/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * FilmHost
 *
 * The stand-in page a Ray Studio film runs against. Each film was written as a page of its own (in the prototype it was
 * embedded as a see-through iframe); here it runs inside the component, and the host gives it what its page gave it:
 * - its canvases, stacked in one layer
 * - a message channel in place of `parent.postMessage` / `addEventListener('message')`
 * - its saved tune in place of `localStorage` (no network: `fetch` answers "not found")
 * - the stage's size in place of `innerWidth` / `innerHeight` / `devicePixelRatio`
 * - animation frames driven by the component's one loop, and timers that stop when it is disposed
 * A film is exported as it plays embedded (`?embed`): its films-page markup (panel, buttons) and the code only that page ran are
 * left out, and the few elements it still writes to (a label, a button's state) are stand-ins.
 */
import { RayCore } from './engine';
import { wearStandIn } from './rayWardrobe';
import type { FilmMessage, FilmModule, RayCoreApi, SharedFactory } from './engineTypes';
import { POTATO_TIER_PATTERNS } from '../RzpGlass/gpuPatterns';

const RC: RayCoreApi = RayCore; // (typed: an export that no longer matches fails the type check)

/** The part of the stage a film draws on, in the stage's CSS px. */
type Crop = { left: number; top: number; right: number; bottom: number };

type Listener = (event: any) => void;

type FilmHostOptions = {
  film: FilmModule;
  tunes: Record<string, unknown>;
  shared: Record<string, SharedFactory>;
  onMessage: (message: FilmMessage) => void;
};

/**
 * Frees a canvas's memory now rather than at the next garbage collection (Safari caps the canvas memory a page may hold), with the
 * layers the engine keeps on it (\`_rayDots\`, \`_rayLook\`, …: its offscreen canvases, as big as it).
 */
const freeCanvas = (canvas: HTMLCanvasElement): void => {
  for (const key of Object.keys(canvas)) {
    const layer = (canvas as any)[key];
    if (key.startsWith('_ray') && layer instanceof HTMLCanvasElement) {
      freeCanvas(layer);
      Reflect.deleteProperty(canvas, key);
    }
  }
  canvas.width = 0;
  canvas.height = 0;
};

/** Whether a WebGL renderer's name is one that draws on the CPU (SwiftShader, llvmpipe, Microsoft Basic Render…): RazorSense's list. */
const isSoftwareRenderer = (name: string): boolean =>
  POTATO_TIER_PATTERNS.some((pattern) => pattern.test(name.toLowerCase()));

/**
 * Whether the page's WebGL draws on the CPU, found out once, on the first WebGL context a film asks for (no context of its own):
 * null till then. Where it does, a film gets no WebGL (the user's rule, 2026-11-17: stills, or less, only where the GPU really
 * can't keep up; RazorSense shows its stills there): Searching's lens is skipped, its ring and 2D frame drawn as without WebGL,
 * and the lens's program isn't built on the CPU (SwiftShader: 276-426 ms long tasks as an answer's Ray started searching).
 */
let drawsOnCpu: boolean | null = null;

/**
 * A WebGL context's renderer name: WebGL's own RENDERER where it's a real name (Firefox gives one there, and warns about the debug
 * extension), else the debug extension's (Chromium and WebKit answer "WebKit WebGL" to RENDERER).
 */
const rendererOf = (gl: WebGLRenderingContext): string => {
  const own = String(gl.getParameter(gl.RENDERER) ?? '');
  if (own && !/^(webkit webgl|mozilla)$/i.test(own)) return own;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) ?? '') : own;
};

/** Tests only: what the page's check found (null: not made yet), and forgetting it, as a new page would. */
const rendererCheck = (): boolean | null => drawsOnCpu;
const resetRendererCheck = (): void => {
  drawsOnCpu = null;
};

/** A canvas the film places and sizes itself (`data-own`), not the host. */
const isOwn = (canvas: HTMLCanvasElement): boolean => canvas.dataset.own !== undefined;

const NOT_FOUND = (): Promise<any> =>
  Promise.resolve({
    ok: false,
    status: 404,
    json: () => Promise.resolve(null),
    text: () => Promise.resolve(''),
    headers: { get: () => null },
  });

class FilmHost {
  readonly layer: HTMLDivElement;
  readonly env: Record<string, unknown>;
  innerWidth = 1;
  innerHeight = 1;
  devicePixelRatio = 1;
  /** How many of its frames have run: a film is shown once it has drawn a few since its start. */
  ticks = 0;
  /** It's drawn its one frame unseen, loaded ahead (rehearse). */
  rehearsed = false;

  /** How many films on the page hold a WebGL context of their own (Searching's lens), parked ones too (filmPool's cap). */
  static lenses = 0;

  private readonly listeners: Record<string, Set<Listener>> = {};
  private frames = new Map<number, FrameRequestCallback>();
  private nextFrame = 1;
  private readonly timeouts = new Set<ReturnType<typeof setTimeout>>();
  private readonly intervals = new Set<ReturnType<typeof setInterval>>();
  private readonly store = new Map<string, string>();
  private readonly modules: Record<string, unknown> = {};
  private readonly canvases: Record<string, HTMLCanvasElement> = {};
  private readonly made: HTMLCanvasElement[] = []; // every canvas the film draws on: its page's and the ones its script makes
  private readonly gls: WebGLRenderingContext[] = []; // its WebGL contexts (Searching's lens), let go of on dispose
  private readonly stubs: Record<string, HTMLElement> = {};
  private readonly channel = new MessageChannel();
  private disposed = false;
  private failed = false;
  private crop: Crop | null = null; // the part of its stage it draws on (null: all of it)
  private parked = false; // asleep, its stage-sized canvases emptied (see the channel)
  private pooled = false; // in filmPool, waiting for the next Ray: it makes no WebGL context meanwhile
  private readonly options: FilmHostOptions;
  // who its messages go to: the Ray that has it (a film parked in the pool goes to the next Ray: filmPool), and which of its turns
  // they're from, so a message it posted for the last Ray never reaches the next one
  private onMessage: (message: FilmMessage) => void;
  private turn = 0;
  private answering: number | null = null; // the turn of the message it's handling now: what it says meanwhile is for that turn

  constructor(options: FilmHostOptions) {
    this.options = options;
    this.onMessage = options.onMessage;
    const { film, tunes } = options;

    this.layer = document.createElement('div');
    this.layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;';
    for (const id of film.canvases) {
      const canvas = document.createElement('canvas');
      canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:block;'; // (placed at its crop: place())
      this.canvases[id] = this.track(canvas);
      this.layer.append(canvas);
    }

    for (const [key, record] of Object.entries(tunes)) this.store.set(key, JSON.stringify(record));

    // the film's parent.postMessage -> the component (a task later, as a real postMessage is), if it's from this turn
    this.channel.port1.onmessage = (event) => {
      const { turn, message } = (event.data ?? {}) as { turn?: number; message?: unknown };
      if (!this.disposed && turn === this.turn && message && typeof message === 'object')
        this.onMessage(message as FilmMessage);
    };
    // the component's messages -> the film's 'message' listeners. Asleep, a film doesn't draw: once it has its 'sleep' its
    // stage-sized canvases are emptied (with the engine's layers on them), and sized again as its 'start' comes, before it draws.
    // Its script stays loaded, so it starts as quickly (a kept idle film held about 25 MB)
    this.channel.port2.onmessage = (event) => {
      const { turn, message } = (event.data ?? {}) as { turn?: number; message?: FilmMessage };
      const ray = message && typeof message === 'object' ? message.ray : null;
      if (ray === 'rehearse') {
        this.rehearse(performance.now()); // (the host's own: after the messages sent before it, its mode and zoom)
        return;
      }
      // (a start, or a still for reduced motion: it draws again, on canvases sized for it)
      if ((ray === 'start' || ray === 'still') && this.parked) {
        this.parked = false;
        this.dispatch('resize', {});
      }
      this.answering = turn ?? this.turn; // (its answer to a message the last Ray sent goes to that Ray: nowhere, once it's parked)
      try {
        this.dispatch('message', { data: message });
      } finally {
        this.answering = null;
      }
      if (ray === 'sleep') this.parked = true;
      if (this.parked) this.empty(); // (and again after a message that sized them, its zoom)
    };

    const stub = (id: string): HTMLElement => (this.stubs[id] ??= document.createElement('div'));
    const nothing = document.createDocumentFragment(); // (no page markup: a query finds nothing)
    const root = document.createElement('div');
    const body = document.createElement('div');
    const on = (type: string, fn: Listener): void => {
      (this.listeners[type] ??= new Set()).add(fn);
    };
    const off = (type: string, fn: Listener): void => {
      this.listeners[type]?.delete(fn);
    };
    // live getters (the stage's size, the store's): read on each access, as a page's window would answer
    const live = <T extends object>(target: T, getters: Record<string, () => unknown>): T =>
      Object.defineProperties(
        target,
        Object.fromEntries(
          Object.entries(getters).map(([k, get]) => [k, { get, enumerable: true }]),
        ),
      );

    const fakeDocument = {
      getElementById: (id: string) => this.canvases[id] ?? stub(`#${id}`),
      querySelector: (selector: string) => nothing.querySelector(selector),
      querySelectorAll: (selector: string) => nothing.querySelectorAll(selector),
      createElement: (tag: string) => {
        const el = document.createElement(tag);
        return el instanceof HTMLCanvasElement ? this.track(el) : el;
      },
      createElementNS: (ns: string, tag: string) => document.createElementNS(ns, tag),
      documentElement: root,
      body,
      addEventListener: on,
      removeEventListener: off,
    };
    const fakeWindow = live<Record<string, unknown>>(
      { addEventListener: on, removeEventListener: off },
      {
        rayCrop: () => this.crop, // (ray-core's stageCrop reads it: the films' canvases cover only this)
        innerWidth: () => this.innerWidth,
        innerHeight: () => this.innerHeight,
        devicePixelRatio: () => this.devicePixelRatio,
      },
    );

    this.env = {
      document: fakeDocument,
      window: fakeWindow,
      location: { search: '?embed', protocol: 'https:', hostname: '', href: 'ray-film:?embed' },
      parent: {
        postMessage: (message: unknown) =>
          this.channel.port2.postMessage({ turn: this.answering ?? this.turn, message }),
      },
      navigator: {
        clipboard: { writeText: () => Promise.resolve() },
        userAgent: navigator.userAgent,
      },
      localStorage: live(
        {
          getItem: (key: string) => this.store.get(key) ?? null,
          setItem: (key: string, value: string) => this.store.set(key, String(value)),
          removeItem: (key: string) => this.store.delete(key),
          clear: () => this.store.clear(),
          key: (i: number) => [...this.store.keys()][i] ?? null,
        },
        { length: () => this.store.size },
      ),
      fetch: NOT_FOUND,
      addEventListener: on,
      removeEventListener: off,
      requestAnimationFrame: (cb: FrameRequestCallback) => {
        const id = this.nextFrame++;
        this.frames.set(id, cb);
        return id;
      },
      cancelAnimationFrame: (id: number) => this.frames.delete(id),
      setTimeout: (fn: () => void, ms?: number) => {
        const t = setTimeout(() => {
          this.timeouts.delete(t);
          if (!this.disposed) fn();
        }, ms);
        this.timeouts.add(t);
        return t;
      },
      clearTimeout: (t: ReturnType<typeof setTimeout>) => {
        clearTimeout(t);
        this.timeouts.delete(t);
      },
      setInterval: (fn: () => void, ms?: number) => {
        const t = setInterval(() => !this.disposed && fn(), ms);
        this.intervals.add(t);
        return t;
      },
      clearInterval: (t: ReturnType<typeof setInterval>) => {
        clearInterval(t);
        this.intervals.delete(t);
      },
    };
  }

  /** Runs the film's script (its page loading). It says `ready` when it can take messages. */
  start(): void {
    this.options.film.mount(this);
  }

  /**
   * A shared module with state of its own (wardrobe, nightcap, tour, flip): one copy per film, as each page had. The wardrobe
   * isn't a film's own (only a Ray given `wear` loads it): it gets a stand-in that draws nothing till it's told to wear something.
   */
  mod(name: string): unknown {
    const factory = this.options.shared[name];
    if (!factory && name === 'rayWear') return (this.modules[name] ??= wearStandIn(this));
    if (!factory) throw new Error(`[Ray] no shared module ${name}`);
    return (this.modules[name] ??= factory(this));
  }

  /** The film's own handle (its page's `window.FILM`): its clock, its script and its prop's timings, read as flow 10.5 reads them. */
  get handle(): any {
    return (this.env.window as Record<string, unknown>).FILM;
  }

  /** A shared module the film has made already, else nothing (it isn't made just to be looked at). */
  peek(name: string): any {
    return this.modules[name];
  }

  /** The film's window: its stage's size in CSS px, at the page's pixel density. (Asleep, it's sized as it starts.) */
  resize(width: number, height: number, dpr: number): void {
    if (width === this.innerWidth && height === this.innerHeight && dpr === this.devicePixelRatio)
      return;
    this.innerWidth = width;
    this.innerHeight = height;
    this.devicePixelRatio = dpr;
    if (!this.parked) this.dispatch('resize', {});
    this.place();
  }

  /**
   * The part of its stage the film draws on (the stage's CSS px), so its canvases cover only that, not the whole stage: the film sizes them with ray-core's stageCrop and moves its view by the part's corner, and
   * they're placed there. Set it before the film's first resize.
   */
  setCrop(crop: Crop | null): void {
    this.crop = crop;
    if (!this.parked) this.dispatch('resize', {});
    this.place();
  }

  /** The device px part of the stage its canvases cover, as the film works it out. */
  private part(): { x: number; y: number; w: number; h: number; W: number; H: number } {
    const d = this.devicePixelRatio;
    return RC.stageCrop(
      Math.round(this.innerWidth * d),
      Math.round(this.innerHeight * d),
      d,
      this.crop,
    );
  }

  /**
   * Its canvases placed over the part of the stage they cover (whole device px). One the film places itself (`data-own`: the Dash
   * film's canvas around Ray, moved with him) is left where the film puts it.
   */
  private place(): void {
    const d = this.devicePixelRatio || 1;
    const K = this.part();
    Object.values(this.canvases).forEach((canvas) => {
      if (isOwn(canvas)) return;
      Object.assign(canvas.style, {
        left: `${K.x / d}px`,
        top: `${K.y / d}px`,
        width: `${K.w / d}px`,
        height: `${K.h / d}px`,
      });
    });
  }

  /**
   * Its canvases the size of its part of the stage, emptied, and the ones it places itself (the film sizes them again as it draws);
   * one of another size, like Searching's lens texture, is its own and kept.
   */
  private empty(): void {
    const K = this.part();
    this.made.forEach((canvas) => {
      if ((canvas.width === K.w && canvas.height === K.h) || isOwn(canvas)) freeCanvas(canvas);
    });
  }

  /**
   * A film loaded ahead draws one frame unseen, then sleeps: what a film's first frame does only once (its WebGL lens drawn the
   * first time, when Direct3D builds its shader program; its canvases' first rasters) is done now, while it waits, not in the
   * frame it takes him in (the device test: a first hover's 83–97 ms frame on Windows). Its layer stays hidden.
   */
  private rehearse(now: number): void {
    if (this.disposed || this.parked) return;
    this.dispatch('message', { data: { ray: 'start' } });
    this.tick(now);
    this.gls.forEach((gl) => gl.flush()); // (its draws reach the GPU now)
    this.dispatch('message', { data: { ray: 'sleep' } });
    this.parked = true;
    this.empty();
    this.rehearsed = true;
  }

  /**
   * Whether it can be handed to another Ray (filmPool): it isn't disposed, none of its frames has failed, and its lens (if it has
   * one) hasn't been lost (the browser took it back: the next Ray would get no lens).
   */
  get canPark(): boolean {
    return !this.disposed && !this.failed && this.gls.every((gl) => !gl.isContextLost());
  }

  /** Whether it holds a WebGL context of its own (Searching's lens). */
  get hasLens(): boolean {
    return this.gls.length > 0;
  }

  /**
   * Let go of by its Ray and kept for the next (filmPool): asleep (its canvases emptied, its script and its WebGL lens kept), out of
   * the page, and deaf to what it said for the last Ray.
   */
  park(): void {
    if (this.disposed) return;
    this.send({ ray: 'sleep' });
    this.turn += 1;
    this.onMessage = () => undefined;
    this.pooled = true;
    this.layer.remove();
  }

  /** Taken by a Ray from the pool: its messages go to it now (it's ready: it was before it was parked). */
  adopt(onMessage: (message: FilmMessage) => void): void {
    this.turn += 1;
    this.onMessage = onMessage;
    this.pooled = false;
  }

  /** A message to the film, as `contentWindow.postMessage` was. */
  send(message: FilmMessage): void {
    if (!this.disposed) this.channel.port1.postMessage({ turn: this.turn, message });
  }

  /** One animation frame: runs what the film asked for since the last one. */
  tick(now: number): void {
    if (this.disposed || this.frames.size === 0) return;
    const due = this.frames;
    this.frames = new Map();
    this.ticks++;
    due.forEach((cb) => {
      try {
        cb(now);
      } catch (error: unknown) {
        // one film's fault never stops Ray: its frame is skipped, the rest of him goes on
        if (__DEV__ && !this.failed) console.error('[Ray] a film failed a frame', error);
        this.failed = true;
      }
    });
  }

  dispose(): void {
    this.disposed = true;
    this.frames.clear();
    this.timeouts.forEach((t) => clearTimeout(t));
    this.intervals.forEach((t) => clearInterval(t));
    Object.keys(this.listeners).forEach((type) => this.listeners[type].clear());
    this.channel.port1.close();
    this.channel.port2.close();
    this.layer.remove();
    // its memory, now: a WebGL context is let go of (else contexts pile up till the browser drops its oldest, maybe the app's own
    // chart or map), and every canvas it drew on is emptied
    this.gls.forEach((gl) => gl.getExtension('WEBGL_lose_context')?.loseContext());
    if (this.gls.length) FilmHost.lenses -= 1;
    this.gls.length = 0;
    this.made.forEach(freeCanvas);
    this.made.length = 0;
  }

  /**
   * A canvas of the film's: kept to be freed on dispose, and its WebGL context (if it takes one) noted. On a page whose WebGL draws
   * on the CPU it gets none (drawsOnCpu): asked with failIfMajorPerformanceCaveat, so a software renderer makes no context at all
   * (or, one that doesn't say so, is named on the list and let go of at once).
   */
  private track(canvas: HTMLCanvasElement): HTMLCanvasElement {
    const getContext = canvas.getContext.bind(canvas) as (
      type: string,
      attributes?: unknown,
    ) => any;
    (canvas as any).getContext = (type: string, attributes?: unknown) => {
      if (!type.includes('webgl')) return getContext(type, attributes);
      // (parked, it makes none: Searching makes its lens 250 ms after it's ready, so one parked sooner would make it in the pool,
      // past its cap. It asks again as a Ray draws it)
      if (drawsOnCpu || this.pooled) return null;
      // (none with the caveat: a software renderer, or no WebGL at all; either way no lens. Not a page out of contexts: the browser
      // makes one then and lets go of its oldest. Not asked again without it: a context made on SwiftShader took 841 ms)
      const context = getContext(type, {
        ...(attributes as Record<string, unknown>),
        failIfMajorPerformanceCaveat: true,
      });
      if (drawsOnCpu === null) drawsOnCpu = !context || isSoftwareRenderer(rendererOf(context));
      if (drawsOnCpu) {
        context?.getExtension('WEBGL_lose_context')?.loseContext();
        return null;
      }
      // (refused after the first lens was made: the browser blocking WebGL after repeated losses, or its GPU process gone to software,
      // which the caveat refuses. No lens then; nothing null is kept, so parking and disposing still work and the lens count holds)
      if (!context) return null;
      if (!this.gls.includes(context)) {
        this.gls.push(context);
        if (this.gls.length === 1) FilmHost.lenses += 1;
      }
      return context;
    };
    this.made.push(canvas);
    return canvas;
  }

  private dispatch(type: string, event: Record<string, unknown>): void {
    if (this.disposed) return;
    this.listeners[type]?.forEach((fn) => fn(event));
  }
}

export { FilmHost, freeCanvas, isSoftwareRenderer, rendererCheck, resetRendererCheck };
