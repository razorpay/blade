#!/usr/bin/env node
/* eslint-disable */
/**
 * Builds RazorSenseEngine/freshEngine.ts, the engine every RazorSense 2.0 component draws with, from the RazorSense system's own
 * engine (source/: 01-core.js, 02-gl.js and player.js, Razorsensation's studio and player) and its GPU speed-ups (gpu_raster.js).
 * The engine is the studio's, so it isn't rewritten here: it's patched, as text, into a factory (createFreshEngine) that mounts
 * one comp on one canvas, without the studio's page, its saving, or its globals. Every patch's `old` text must be in the source
 * exactly as many times as it says (once, unless noted), or the build stops: when source/ moves on, the patches move with it.
 *
 *   node scripts/razorsenseEngine/buildFreshEngine.js            writes src/components/Spark/RazorSenseEngine/freshEngine.ts
 *   node scripts/razorsenseEngine/buildFreshEngine.js --check    fails if the committed engine isn't what source/ builds
 *
 * Its patches, in order: the GPU speed-ups (raster, scissor, trim, box; gpu_raster.js); the factory (the export and the switches as
 * its arguments, the canvas, box and message from its host, no window globals or page listeners); no studio saving; shaders
 * compiled and linked without holding the page up (KHR_parallel_shader_compile, drawing once they're ready); then the factory's
 * start and its returned player. Then the studio's code and text no comp needs, the main shader without the features no comp uses
 * (and a check that no comp uses any of them), the shaders without comments, and the whole engine minified with terser.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const HERE = __dirname;
const BLADE = path.join(HERE, '..', '..');
const OUT = path.join(BLADE, 'src', 'components', 'Spark', 'RazorSenseEngine', 'freshEngine.ts');
const read = (name) => fs.readFileSync(path.join(HERE, 'source', name), 'utf8');

/** `old` in `src` exactly `n` times, replaced by `next` */
const sub = (src, old, next, n = 1) => {
  const found = src.split(old).length - 1;
  if (found !== n) {
    throw new Error(`expected ${n} x ${JSON.stringify(old.slice(0, 120))} in the engine, found ${found}: update the patch`);
  }
  return src.split(old).join(next);
};
/** every `pattern` (a global RegExp, or text) made `next`: at least one must be there, as sub() checks its text is */
const subAll = (src, pattern, next) => {
  const found = typeof pattern === 'string' ? src.split(pattern).length - 1 : (src.match(pattern) || []).length;
  if (found === 0) {
    throw new Error(`expected ${String(pattern)} in the engine, found none: update the patch`);
  }
  return typeof pattern === 'string' ? src.split(pattern).join(next) : src.replace(pattern, next);
};
/** `text` from `from` up to (not including) the first `to` after it: `from` must be there once, and `to` after it */
const spanOf = (text, from, to, where = 'the engine') => {
  const a = text.indexOf(from), b = text.indexOf(to, a);
  if (a < 0 || b < 0 || text.indexOf(from, a + 1) >= 0) throw new Error(`${where}: ${JSON.stringify(from.slice(0, 60))} .. ${JSON.stringify(to.slice(0, 60))} not found once: update the cut`);
  return text.slice(a, b);
};
/** `text` without its // comments: the checks read only its code */
const uncommented = (text) => text.replace(/\/\/[^\n]*/g, '');
/** stops the build if `text` still names one of `names`, what a cut took: the cut missed a use of it */
const noneLeft = (text, names, where) => {
  const left = text.match(new RegExp(`\\b(${names.join('|')})\\b`, 'g'));
  if (left) throw new Error(`${where} still names what was cut (${[...new Set(left)].join(', ')}): update the cut`);
};

let src = ['01-core.js', '02-gl.js', 'player.js'].map(read).join('\n');
src = sub(src, `function buildLayer(`, read("gpu_raster.js") + `function buildLayer(`);   // the GPU speed-ups, in before buildLayer
src = sub(src, `rasterShape(s, L, R.raw, xp);`, `if (gpuOk(s)) R.src = gpuRaster(s, L, R, xp); else { rasterShape(s, L, R.raw, xp); R.src = R.raw; }`);
src = sub(src, `blurPass(R.raw, A, [1, 0], bsx)`, `blurPass((R.src || R.raw), A, [1, 0], bsx)`);
src = sub(src, `blurPass(R.raw, B, [1, 0], bsx)`, `blurPass((R.src || R.raw), B, [1, 0], bsx, grBlurBox(L))`);
src = sub(src, `blurPass(R.raw, B, [0, 1], bsy)`, `blurPass((R.src || R.raw), B, [0, 1], bsy, grBlurBox(L))`);
src = sub(src, `L.tex = R.raw;`, `L.tex = R.src || R.raw;`);
src = sub(src, `function dropLayer(id) { const R = GL.layers.get(id); if (!R) return; gl.deleteTexture(R.raw);`, `function dropLayer(id) { const R = GL.layers.get(id); if (!R) return; gl.deleteTexture(R.raw); if (R.g) gl.deleteTexture(R.g.t);`);
src = sub(src, `for (const R of rc.layers.values()) { gl.deleteTexture(R.raw);`, `for (const R of rc.layers.values()) { gl.deleteTexture(R.raw); if (R.g) gl.deleteTexture(R.g.t);`);
src = sub(src, `if (aeG || P.accTrim) {`, `if (aeG || P.accTrim || GPU_TRIM) {`);
src = sub(src, `  return { s, sH, sV, kx, ky, rw, rh, padX, padY, rect: [-padX, -padY, rw / kx, rh / ky] };`, `  return { s, sH, sV, kx, ky, rw, rh, padX, padY, rect: [-padX, -padY, rw / kx, rh / ky], cb: grBox(s, sH, sV, kx, ky, xp) };`);
// RZS_GPU.view (Blade, 2026-11-24): each layer, and the accumulation, made only over what the view can read (a window of the comp),
// on the texel grid it has whole: the pixels kept are the ones it had, so the picture is the same. A Button's AI hover shows a
// 70 x 32 px spot of a card-sized comp, and every layer was the whole comp (four 1216 x 736 targets) with 1024 px multisampled
// tiles: ~74 MB a hover. Off unless a component asks (FreshSwitches.view); ?view=0 turns it off. The window: the canvas in comp
// px, out by the bands' (or the glass's) reach, a cubic read's margin and 32 px; a layer's, out by its blur's (3 sigma, as far as
// blurPass reads) and its reads' texels too. A layer's padX/padY is its raster's origin (rasterShape, grPath and the frame's
// clip all read it so), and `full` its whole rect, which the accumulation's box still comes from (its grid unchanged).
src = sub(src, `const grQk = k => GPU_STABLE && k > 0 ? 2 ** (Math.ceil(Math.log2(k) * 4 - 1e-9) / 4) : k;`, `const grQk = k => GPU_STABLE && k > 0 ? 2 ** (Math.ceil(Math.log2(k) * 4 - 1e-9) / 4) : k;
const GPU_VIEW = !!GR_OPT.view && !/[?&]view=0/.test(location.search);
let GR_VIEW = null;   // [x0, y0, x1, y1] comp px, while a frame's layers are made (prepareSource)
function grView(P, maxD, k0) {
  const zP = +P.pZoom > 0 ? +P.pZoom : 1, z = VW.z * zP; if (!(z > 0) || !(VW.w > 0) || !(VW.h > 0)) return null;
  const ox = VW.ox + D.comp.w * VW.z * (1 - zP) / 2, oy = VW.oy + D.comp.h * VW.z * (1 - zP) / 2;
  const reach = !D.en.bands ? 0 : P.rOn ? maxD : Math.max(maxD, Math.hypot(+P.dMaxH || 0, +P.dMaxV || 0)), m = reach + 8 / Math.max(k0, 1e-4) + 32;
  return [-ox / z - m, -oy / z - m, (VW.w - ox) / z + m, (VW.h - oy) / z + m];
}
// a span [a0, a1) of a grid of n texels from \`o\` at k texels a comp px, out by m comp px: its first texel and its count (8 at least)
function grSpan(a0, a1, o, k, n, m) {
  let i0 = Math.max(0, Math.floor((a0 - m - o) * k)), i1 = Math.min(n, Math.ceil((a1 + m - o) * k));
  if (i1 - i0 < 8) { i1 = Math.min(n, Math.max(i1, i0 + 8)); i0 = Math.max(0, i1 - 8); }
  return [i0, i1 - i0];
}
function grWindow(full, kx, ky, rw, rh, bx, by) {
  const V = GR_VIEW, X = grSpan(V[0], V[2], full[0], kx, rw, bx + 8 / kx + 4), Y = grSpan(V[1], V[3], full[1], ky, rh, by + 8 / ky + 4);
  if (X[0] === 0 && X[1] === rw && Y[0] === 0 && Y[1] === rh) return null;   // (it reads all of it)
  return { x0: full[0] + X[0] / kx, y0: full[1] + Y[0] / ky, rw: X[1], rh: Y[1] };
}`);
src = sub(src, `  return { s, sH, sV, kx, ky, rw, rh, padX, padY, rect: [-padX, -padY, rw / kx, rh / ky], cb: grBox(s, sH, sV, kx, ky, xp) };`, `  const full = [-padX, -padY, rw / kx, rh / ky], cb = grBox(s, sH, sV, kx, ky, xp), W = GR_VIEW ? grWindow(full, kx, ky, rw, rh, 3 * sH, 3 * sV) : null;
  if (W) return { s, sH, sV, kx, ky, rw: W.rw, rh: W.rh, padX: -W.x0, padY: -W.y0, rect: [W.x0, W.y0, W.rw / kx, W.rh / ky], full, cb };
  return { s, sH, sV, kx, ky, rw, rh, padX, padY, rect: full, full, cb };`);
src = sub(src, `  for (const L of lays.values()) { ax = Math.max(ax, L.kx); ay = Math.max(ay, L.ky); x0 = Math.min(x0, L.rect[0]); y0 = Math.min(y0, L.rect[1]); x1 = Math.max(x1, L.rect[0] + L.rect[2]); y1 = Math.max(y1, L.rect[1] + L.rect[3]); }`, `  for (const L of lays.values()) { const r = L.full || L.rect; ax = Math.max(ax, L.kx); ay = Math.max(ay, L.ky); x0 = Math.min(x0, r[0]); y0 = Math.min(y0, r[1]); x1 = Math.max(x1, r[0] + r[2]); y1 = Math.max(y1, r[1] + r[3]); }`);
src = sub(src, `  if (ah > 4096) { ay *= 4096 / ah; ah = 4096; }
  const rect = [x0, y0, aw / ax, ah / ay], ACC = target('ACC', aw, ah);`, `  if (ah > 4096) { ay *= 4096 / ah; ah = 4096; }
  if (GR_VIEW) {   // (RZS_GPU.view: the accumulation over what the view reads, on its own grid, at the scale it has whole)
    const X = grSpan(GR_VIEW[0], GR_VIEW[2], x0, ax, aw, 3 / ax + 2), Y = grSpan(GR_VIEW[1], GR_VIEW[3], y0, ay, ah, 3 / ay + 2);
    x0 += X[0] / ax; y0 += Y[0] / ay; aw = X[1]; ah = Y[1];
  }
  GR_VIEW = null;
  const rect = [x0, y0, aw / ax, ah / ay], ACC = target('ACC', aw, ah);`);
src = sub(src, `function prepareSource(P, shapes, k0) {
  const cw = D.comp.w, ch = D.comp.h, maxD = !D.en.bands ? 0 : P.rOn ? refrReach(P) : Math.max(Math.abs(P.dMaxH), Math.abs(P.dMaxV));`, `function prepareSource(P, shapes, k0) {
  const cw = D.comp.w, ch = D.comp.h, maxD = !D.en.bands ? 0 : P.rOn ? refrReach(P) : Math.max(Math.abs(P.dMaxH), Math.abs(P.dMaxV));
  GR_VIEW = GPU_VIEW ? grView(P, maxD, k0) : null;`);
src = sub(src, `      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };`, `      if (GPU_SCISSOR) grScissor(s, L, m ? lays.get(m.id) : null, ag, rect, aw, ah);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };`);
src = sub(src, `  const fx = sH * k0 > SIGMA_WORK ? sH * k0 / SIGMA_WORK : 1, fy = sV * k0 > SIGMA_WORK ? sV * k0 / SIGMA_WORK : 1;`, `  const fx = grQf(sH * k0 > SIGMA_WORK ? sH * k0 / SIGMA_WORK : 1), fy = grQf(sV * k0 > SIGMA_WORK ? sV * k0 / SIGMA_WORK : 1);`);
src = sub(src, `  const padX = xp ? Math.ceil(3 * sH + maxD + 4) : 0, padY = xp ? Math.ceil(3 * sV + maxD + 4) : 0;`, `  const padX = grQp(xp ? Math.ceil(3 * sH + maxD + 4) : 0), padY = grQp(xp ? Math.ceil(3 * sV + maxD + 4) : 0);`);
src = sub(src, `const kS = typeof OPT === 'object' && OPT && +OPT.srcBudget > 0 ? Math.min(k0, Math.sqrt(+OPT.srcBudget / (D.comp.w * D.comp.h))) : k0;`, `const kS = typeof OPT === 'object' && OPT && +OPT.srcBudget > 0 ? Math.min(grQk(k0), Math.sqrt(+OPT.srcBudget / (D.comp.w * D.comp.h))) : grQk(k0);`);
src = sub(src, `rx = reach + 3 / ax + 2, ry = reach + 3 / ay + 2;`, `rx = GPU_STABLE ? Math.ceil((reach + 3 / ax + 2) / 32) * 32 : reach + 3 / ax + 2, ry = GPU_STABLE ? Math.ceil((reach + 3 / ay + 2) / 32) * 32 : reach + 3 / ay + 2;`);
src = sub(src, `function layerTarget(R, name, w, h) { const T = R[name]; if (T && T.w === w && T.h === h) return T; if (T) { gl.deleteTexture(T.t); gl.deleteFramebuffer(T.f); } return (R[name] = makeTarget(w, h)); }`, `function layerTarget(R, name, w, h) { const T = R[name]; if (T && T.w === w && T.h === h) return T; if (T) grPut(T); return (R[name] = grTake(w, h) || makeTarget(w, h)); }`);
src = sub(src, `function target(name, w, h) {
  const T = GL[name]; if (T && T.w === w && T.h === h) return T;
  if (T) { gl.deleteTexture(T.t); gl.deleteFramebuffer(T.f); }
  return (GL[name] = makeTarget(w, h));
}`, `function target(name, w, h) {
  const T = GL[name]; if (T && T.w === w && T.h === h) return T;
  if (T) grPut(T);
  return (GL[name] = grTake(w, h) || makeTarget(w, h));
}`);
src = sub(src, `  return { tex: ACC.t, clipTex, nbTex, ovTex, smask, cmask, freeTex, w: aw, h: ah, rect, cubic:`, `  return { cbox: GPU_BOX ? grUnion(lays, [...drawn, ...clips], matteOf, smask) : null, tex: ACC.t, clipTex, nbTex, ovTex, smask, cmask, freeTex, w: aw, h: ah, rect, cubic:`);
src = sub(src, `  gl.drawArrays(gl.TRIANGLES, 0, 3);
  STATS.cpu = performance.now() - t0; STATS.frames++;
}`, `  grMain(grSpec(pr), src, P, k0, (VW.ox + D.comp.w * VW.z * (1 - zP) / 2) * dpr, (VW.oy + D.comp.h * VW.z * (1 - zP) / 2) * dpr, dest, alphaOut, window.RZS_EXPORT ? hex2rgb(P.cBgCol) : [10 / 255, 10 / 255, 10 / 255]);
  STATS.cpu = performance.now() - t0; STATS.frames++;
}`);
src = sub(src, `if (!mt && !cuts.length) smask = { tex: L.tex, rect: L.rect, feather: F > 0, op: clamp(msh.op, 0, 1) };`, `if (!mt && !cuts.length) smask = { tex: L.tex, rect: L.rect, feather: F > 0, op: clamp(msh.op, 0, 1), cb: L.cb };`);
src = sub(src, `smask = { feather: F > 0, op: clamp(msh.op, 0, 1) };`, `smask = { feather: F > 0, op: clamp(msh.op, 0, 1), cb: L.cb };`);
src = sub(src, `  const pr = GL.pMain;
`, `  const pr = GL.pMain; grRecStart();
`);
src = sub(src, `if (GT) clearTo(GT, false);`, `if (GT) { clearTo(GT, false); GR_ACC = { T: GT, box: [0, 0, 0, 0] }; }`);
// Default Paused 2.0 (2026-11-24): a group put together on the page's own ground (group(name, { ground: true })), opaque, so laid over at
// weight w it's an exact crossfade into it: (1 - w) x the picture under it + w x its own, as the login mirror's second player over the
// first (its loop's start faded in over its end). Laid over whole (its ground is everywhere): no box. At weight 0 it isn't drawn at all
src = sub(
  src,
  `const vis = q.m.filter(([c, i]) => (i === 0 ? rootOp : c.op) > 1e-4), GT = !single && vis.length > 1 ? target('GRP_ACC', cv.width, cv.height) : null;
          if (GT) { clearTo(GT, false); GR_ACC = { T: GT, box: [0, 0, 0, 0] }; }`,
  `const vis = q.m.filter(([c, i]) => (i === 0 ? rootOp : c.op) > 1e-4), gnd = !GL_ALPHA && !!(GR[q.n] && GR[q.n].ground), GT = (!single && vis.length > 1) || gnd ? target('GRP_ACC', cv.width, cv.height) : null;
          if (GT) { clearTo(GT, gnd); GR_ACC = { T: GT, box: gnd ? null : [0, 0, 0, 0] }; }`,
);
src = sub(src, `if ('blend' in o) g.blend = o.blend;`, `if ('blend' in o) g.blend = o.blend; if ('ground' in o) g.ground = !!o.ground;`);
// Default Paused 2.0 (2026-11-24): a stack comp drawn with another's GPU state (its stack entry's rc: that comp's id). The crossfade's
// page is every comp again at another moment; each copy draws with its twin's layers, one after the other, so its layer textures aren't
// made twice (the piece's GPU memory 57.7 -> see _decisions). Every layer is drawn again each frame anyway (the alive clock moves
// every shape), and each cache keeps its own signature, so a copy never reads its twin's pixels as its own
src = sub(src, `grp: e.grp ? String(e.grp).slice(0, 24) : undefined, doc:`, `grp: e.grp ? String(e.grp).slice(0, 24) : undefined, rc: e.rc ? String(e.rc).slice(0, 40) : undefined, doc:`);
src = sub(src, `g: e.grp || 'main', pt: lv(e).pt`, `g: e.grp || 'main', rc: e.rc, pt: lv(e).pt`);
src = sub(src, `useRC(c.id); if (typeof compPath === 'function') compPath(c);`, `useRC(c.rc || c.id); if (typeof compPath === 'function') compPath(c);`, 2);
src = sub(src, `cmask = { tex: L.tex, rect: L.rect, op: clamp(cmsh.op, 0, 1) };`, `cmask = { tex: L.tex, rect: L.rect, op: clamp(cmsh.op, 0, 1), cb: L.cb };`);
src = sub(src, `  gl.enable(gl.BLEND); gl.blendFunc(gl[b[0]], gl[b[1]]); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}
const WARM`, `  let lb = GR_LAY && GR_LAY.T === T ? GR_LAY.box : null; GR_LAY = null;   // (a clear picture: only its box has anything to lay)
  if (dst && GR_ACC && GR_ACC.T === dst) GR_ACC.box = lb && GR_ACC.box ? grJoin(GR_ACC.box, lb) : null;   // (a group's buffer: the boxes laid in it)
  else if (!dst && GR_ACC && GR_ACC.T === T) { lb = GR_ACC.box; GR_ACC = null; }   // (that buffer onto the page: only where its layers are)
  if (lb) { gl.enable(gl.SCISSOR_TEST); gl.scissor(lb[0], lb[1], lb[2], lb[3]); }
  gl.enable(gl.BLEND); gl.blendFunc(gl[b[0]], gl[b[1]]); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  if (lb) gl.disable(gl.SCISSOR_TEST);
}
const WARM`);
src = subAll(src, new RegExp("(?:window\\.)?RZS_EXPORT\\b", "g"), `__EXP`);
src = subAll(src, new RegExp("window\\.RZS_GPU\\b", "g"), `__GPU`);
src = sub(src, `const GR_STAT = window.__GR_STAT = { box: 0 };`, `const GR_STAT = { box: 0 };`);
src = sub(src, `window.RZS_PLAYER = {`, `const RZS_PLAYER = {`);
src = subAll(src, `location.search`, `__search`);
src = sub(src, `$('#gl')`, `__host.canvas`);
src = sub(src, `$('#vpc')`, `__host.box`);
src = sub(src, `$('#msg')`, `__host.msg`);
src = sub(src, `addEventListener('pagehide', () => { flushStore(SD, docValues); flushStore(SP, preValues); });`, ``);
src = sub(src, `function saveStore(st, get) { if (PLAYER) return; st.pending = true; clearTimeout(st.timer); st.timer = setTimeout(() => saveStoreNow(st, get), 250); }
function saveStoreNow(st, get) {
  if (PLAYER) return;
  st.pending = false; st.savedAt = Date.now();
  const body = JSON.stringify({ savedAt: st.savedAt, values: get() });
  try { localStorage.setItem(st.ls, body); } catch (e) { }
  if (STANDALONE) { st.ok = true; showSave(); return; }
  fetch(API(st.name), { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body, keepalive: body.length < 60000 })
    .then(r => { st.ok = r.ok; showSave(); }).catch(() => { st.ok = false; showSave(); });
}
function flushStore(st, get) {
  if (PLAYER) return;
  if (!st.pending) return;
  clearTimeout(st.timer); st.pending = false;   // r28: the debounced save must not fire later with another project's document
  st.savedAt = Date.now(); const body = JSON.stringify({ savedAt: st.savedAt, values: get() });
  try { localStorage.setItem(st.ls, body); } catch (e) { }
  if (!STANDALONE) try { navigator.sendBeacon(API(st.name), new Blob([body], { type: 'text/plain' })); } catch (e) { }
}

async function loadStore(st, field) {
  let best = null;
  try { const l = JSON.parse(localStorage.getItem(st.ls)); if (l && l.values && l.values[field]) best = l; } catch (e) { }
  if (STANDALONE) {   // what was saved in this browser, else what the file came with (whichever is newer)
    const s = STANDALONE.stores && STANDALONE.stores[st.name]; st.ok = true;
    if (s && s.values && s.values[field] && (!best || (s.savedAt || 0) > (best.savedAt || 0))) best = s;
    return best;
  }
  try {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 1500);
    const r = await fetch(API(st.name), { cache: 'no-store', signal: ctl.signal }); clearTimeout(tm);
    st.ok = r.ok;
    if (r.ok) { const s = await r.json(); if (s && s.values && s.values[field] && (!best || (s.savedAt || 0) >= (best.savedAt || 0))) best = s; }
  } catch (e) { st.ok = false; }
  return best;
}
`, `function saveStore() {}
function flushStore() {}
async function loadStore() { return null; }
`);
src = sub(src, `const API = n => (location.protocol === 'file:' ? 'http://localhost:8737' : '') + '/api/settings/' + n;`, ``);
src = sub(src, "function program(fs) {\n  const p = gl.createProgram();\n  gl.attachShader(p, compile(gl.VERTEX_SHADER, VS)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);\n  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));\n  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);\n  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace(/\\[0\\]$/, '')] = gl.getUniformLocation(p, info.name); }\n  return { p, u };\n}", "// Blade: with no KHR_parallel_shader_compile (Firefox, Chrome on many Android phones), asking whether a program is linked waits for\n// its compile (a first hover held the page about 0.3 s in Firefox; a first load over a second on a mid-range Android phone). A fence\n// put in after the link is asked instead, which never waits: once it has passed, the GPU has got through the link\nconst LINK_WAIT_MS = 150, LINK_WAIT_MAX_MS = 4000;\nfunction linkLater(vs, fs, attribs) {   // Blade: compiled and linked, not asked: progReady asks once the driver says it's done\n  const p = gl.createProgram(), v = gl.createShader(gl.VERTEX_SHADER), f = gl.createShader(gl.FRAGMENT_SHADER);\n  gl.shaderSource(v, vs); gl.compileShader(v); gl.shaderSource(f, fs); gl.compileShader(f);\n  gl.attachShader(p, v); gl.attachShader(p, f);\n  if (attribs) attribs.forEach((a, i) => gl.bindAttribLocation(p, i, a));\n  gl.linkProgram(p);\n  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();   // Blade: passed once the GPU has got through the link\n  return { p, u: null, v, f, t0: performance.now(), fence };\n}\nfunction program(fs) { return linkLater(VS, fs); }\nfunction progReady(P, names) {   // Blade: true once P can draw (its uniforms found); false while the driver is still on it\n  if (P.u) return true;\n  if (GL.par && !gl.getProgramParameter(P.p, GL.par.COMPLETION_STATUS_KHR)) return false;\n  if (!GL.par) {   // Blade: no way to ask without waiting (Firefox, many Android phones): asked once the fence after its link has passed (asked without waiting), at least LINK_WAIT_MS on, at most LINK_WAIT_MAX_MS\n    const waited = performance.now() - P.t0;\n    if (waited < LINK_WAIT_MS) return false;\n    if (P.fence && waited < LINK_WAIT_MAX_MS && gl.getSyncParameter(P.fence, gl.SYNC_STATUS) !== gl.SIGNALED) return false;\n  }\n  if (P.fence) { gl.deleteSync(P.fence); P.fence = null; }\n  if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(P.f) || gl.getShaderInfoLog(P.v) || gl.getProgramInfoLog(P.p));\n  const u = {};\n  if (names) for (const n of names) u[n] = gl.getUniformLocation(P.p, n);\n  else { const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(P.p, i); u[info.name.replace(/\\[0\\]$/, '')] = gl.getUniformLocation(P.p, info.name); } }\n  P.u = u; return true;\n}");
src = sub(src, `GL = { half: !!gl.getExtension('EXT_color_buffer_float'), vao: gl.createVertexArray(), pMain: program(FS_MAIN), pBlur: program(FS_BLUR), pComp: program(FS_COMP), lut: newTex(), ACC: null, layers: new Map() };`, `GL = { par: gl.getExtension('KHR_parallel_shader_compile'), half: !!gl.getExtension('EXT_color_buffer_float'), vao: gl.createVertexArray(), pMain: __d3d && GPU_SPEC && gl.getExtension('KHR_parallel_shader_compile') ? grStandIn(FS_MAIN) : program(FS_MAIN), pBlur: program(FS_BLUR), pComp: program(FS_COMP), pLayer: program(FS_LAYER), pFill: program(FS_FILL), lut: newTex(), ACC: null, layers: new Map() };`);
src = sub(src, `const pr = GL.pLayer || (GL.pLayer = program(FS_LAYER)),`, `const pr = GL.pLayer,`);
src = sub(src, `const F = GL.pFill || (GL.pFill = program(FS_FILL));`, `const F = GL.pFill;`);
src = sub(src, `function render() {
  if (!gl || glLost) return;`, `function render() {
  if (!gl || glLost) return;
  if (!(progReady(GL.pMain) && progReady(GL.pBlur) && progReady(GL.pComp) && progReady(GL.pLayer) && progReady(GL.pFill))) {   // Blade: not linked yet: nothing drawn, again next frame
    if (!GL.wait) GL.wait = requestAnimationFrame(() => { GL.wait = 0; if (!__dead) { try { render(); } catch (e) { console.error(e); } } });
    return;
  }`);
// the main pass's copies for its switches (grSpec): where the browser can't compile them in the background (no
// KHR_parallel_shader_compile: Firefox, Chrome on many Android phones) each would hold the page up again mid-animation (a frame of
// over a second on a mid-range Android phone), so there the general program draws throughout
src = sub(src, `function grSpec(pr) {   // -> the program to draw the main pass with (pr itself until the copy for these switches is ready)
  if (!GPU_SPEC) return pr;`, `function grSpec(pr) {   // -> the program to draw the main pass with (pr itself until the copy for these switches is ready)
  if (!pr.standIn && (!GPU_SPEC || !GL.par || __d3d)) return pr;`);
src = sub(src, `Q = { p, vs, fs, ready: false, bad: false };`, `Q = { p, vs, fs, ready: false, bad: false, t0: performance.now() };`);
src = sub(src, `    if (S.ext && !gl.getProgramParameter(Q.p, S.ext.COMPLETION_STATUS_KHR)) { GR_STAT.waits = (GR_STAT.waits || 0) + 1; return pr; }`, `    if (S.ext && !gl.getProgramParameter(Q.p, S.ext.COMPLETION_STATUS_KHR)) { GR_STAT.waits = (GR_STAT.waits || 0) + 1; return pr.standIn ? grRescue(pr, false) : pr; }
    if (!S.ext && performance.now() - Q.t0 < LINK_WAIT_MS) { GR_STAT.waits = (GR_STAT.waits || 0) + 1; return pr; }   // Blade: asked once the driver has had time`);
// Direct3D (ANGLE on Windows): the general main pass takes ~50 s to compile on a GTX 1650 laptop, and a copy of it with its switches
// written in (grSpec) 0.1-0.7 s (the device test's shader lab). There the general one is never compiled: a stand-in with its uniforms'
// names takes its place (grStandIn), each frame's settings are recorded by name and drawn with the copy for its switches, and a frame
// whose copy isn't compiled yet is dropped before anything reaches the canvas (GR_MISS: the last frame, or the still, stays on). A
// copy that fails to compile falls back to the general one with its loops kept as loops (grLoops: ~11 s there), compiled only then
src = sub(src, `    if (!gl.getProgramParameter(Q.p, gl.LINK_STATUS)) { Q.bad = true; console.warn('spec main pass:', gl.getShaderInfoLog(Q.fs) || gl.getProgramInfoLog(Q.p)); return pr; }`, `    if (!gl.getProgramParameter(Q.p, gl.LINK_STATUS)) { Q.bad = true; console.warn('spec main pass:', gl.getShaderInfoLog(Q.fs) || gl.getProgramInfoLog(Q.p)); return pr.standIn ? grRescue(pr, true) : pr; }`);
src = sub(src, `  if (Q.bad) return pr;
  gl.useProgram(Q.p);`, `  if (Q.bad) return pr.standIn ? grRescue(pr, true) : pr;
  gl.useProgram(Q.p);`);
src = sub(src, `gl[n] = (L, ...a) => { if (GR_REC.on) GR_REC.calls.push([n, L, a]); return f(L, ...a); };`, `gl[n] = (L, ...a) => { if (GR_REC.on) GR_REC.calls.push([n, L, a]); return L && L.standIn ? undefined : f(L, ...a); };`);
src = sub(src, `const GR_SW = /^u(`, String.raw`const GR_MISS = { miss: true };   // Blade: thrown by grSpec: this frame is dropped (render)
function grStandIn(fs) {   // Blade: the general main pass's uniforms by name, nothing compiled (Direct3D: its frames go to the copies)
  const u = {};
  for (const m of fs.matchAll(/^uniform\s+(?:(?:lowp|mediump|highp)\s+)?\w+\s+([^;]+);/gm)) for (const d of m[1].split(',')) { const n = d.trim().replace(/\[.*$/, ''); if (n) u[n] = { standIn: n }; }
  return { p: null, u, standIn: true };
}
const grLoops = fs => fs.replace(/^(precision highp int;)$/m, '$1\nuniform int uLoop0;').replace(/for \(int (\w+) = (\d+); \1 < (\d+); \1\+\+\)/g, 'for (int $1 = $2; $1 < $3 + uLoop0; $1++)').replace(/for \(int (\w+) = (\d+); \1 >= 0; \1--\)/g, 'for (int $1 = $2 + uLoop0; $1 >= 0; $1--)');   // Blade: loop counts the compiler can't know (uLoop0 is 0), so Direct3D's keeps them as loops instead of unrolling them
function grRescue(pr, start) {   // Blade: no copy to draw with (compiling, or failed): the general one with its loops kept, once it's ready; till then the frame is dropped
  if (start && !GL.pMainLoops) GL.pMainLoops = program(grLoops(FS_MAIN));
  const R = GL.pMainLoops;
  if (!R || !progReady(R)) { GR_STAT.misses = (GR_STAT.misses || 0) + 1; throw GR_MISS; }
  gl.useProgram(R.p);
  for (const [n, L, a] of GR_REC.calls) { const k = GL.spec.names.get(L), M = k && R.u[k]; if (M) gl[n](M, ...a); }
  return R;
}
const GR_SW = /^u(`);
src = sub(src, `function render() {
  if (!gl || glLost) return;
  if (!(progReady(GL.pMain)`, `function render() {   // Blade: a frame whose main-pass copy isn't compiled yet (Direct3D, grSpec) is dropped whole, and tried again next frame
  try { renderFrame(); if (GL) GL.gpuWait = false; } catch (e) {
    if (e !== GR_MISS) throw e;
    GL.gpuWait = true;
    if (!GL.wait) GL.wait = requestAnimationFrame(() => { GL.wait = 0; if (!__dead) { try { render(); } catch (e) { console.error(e); } } });
  }
}
function renderFrame() {
  if (!gl || glLost) return;
  if (!(progReady(GL.pMain)`);
// the GPU raster's programs (grState) are made with the others as the context starts, not at its first shape: made then, a phone
// that can't compile in the background waited for them a second time, rastering the shapes on the CPU meanwhile
src = sub(src, `  gl.bindVertexArray(GL.vao);
  lutSig = '';`, `  gl.bindVertexArray(GL.vao);
  if (GPU_RASTER) grState();   // Blade: compiled with the rest, from the start
  lutSig = '';`);
// Direct3D (ANGLE on Windows): told apart by the GPU's name (__d3d), for its main pass (grStandIn, above)
src = sub(src, `  if (!gl) return false;
  GL = {`, `  if (!gl) return false;
  { const i = gl.getExtension('WEBGL_debug_renderer_info'); __d3d = /Direct3D|D3D1[01]/i.test(i ? String(gl.getParameter(i.UNMASKED_RENDERER_WEBGL)) : ''); }
  GL = {`);
src = sub(src, `function grProg(fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl.VERTEX_SHADER, VS_GR)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, 'aP'); gl.bindAttribLocation(p, 1, 'aE'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (const n of ['uOff', 'uSize', 'uCol', 'uClip', 'uClipOn']) u[n] = gl.getUniformLocation(p, n);
  return { p, u };
}`, `const GR_U = ['uOff', 'uSize', 'uCol', 'uClip', 'uClipOn'];
function grProg(fs) { return linkLater(VS_GR, fs, ['aP', 'aE']); }
function grReady() { const G = grState(); return progReady(G.fill, GR_U) && progReady(G.cvx, GR_U); }   // Blade: Canvas2D draws the shapes till then`);
src = sub(src, `const gpuOk = s => GPU_RASTER && !s.vsrc && !s.isrc && (s.fill || 'solid') === 'solid';`, `const gpuOk = s => GPU_RASTER && !s.vsrc && !s.isrc && (s.fill || 'solid') === 'solid' && grReady();`);
src = sub(src, `function frame(ts) {
  requestAnimationFrame(frame);`, `function frame(ts) {
  if (__dead || !__run) { __raf = 0; return; } __raf = requestAnimationFrame(frame);`);
// A restored context (after sleep(), or the browser's own loss) draws the frame it had again, at once, retried each frame while its
// programs compile: a paused engine, or one with reduced motion, runs no frames of its own to do it
src = sub(src, `cv.addEventListener('webglcontextrestored', () => { try { initGL(); glLost = false; touch(false); } catch (e) {`, `cv.addEventListener('webglcontextrestored', () => { try { initGL(); glLost = false; touch(false); __redraw(); } catch (e) {`);
src = sub(src, `function showMsg(t) {`, `function __redraw() {
  const n = STATS.frames, until = performance.now() + 10000;
  const go = () => { if (__dead || glLost || STATS.frames > n || performance.now() > until) return; try { render(); } catch (e) { } requestAnimationFrame(go); };
  requestAnimationFrame(go);
}
function showMsg(t) {`);
// a cap on the canvas's pixel ratio the page can set (sharpness(): the weak-device steps), over the comp's own and the device's;
// and a pixel budget the page can set (opts.maxPx: a canvas that grows to the window, the lone bottom wave's outcome splash, draws at
// a lower sharpness rather than more pixels; never under half a CSS px)
src = sub(src, `dpr = Math.min(window.devicePixelRatio || 1, Math.max(0.5, +OPT.dpr || +D.view.dpr || 1.6));`, `dpr = Math.min(window.devicePixelRatio || 1, Math.max(0.5, +OPT.dpr || +D.view.dpr || 1.6), __dprCap || Infinity, +OPT.maxPx > 0 ? Math.max(0.5, Math.sqrt(+OPT.maxPx / (w * h))) : Infinity);`);
// the canvas sized only when its size changes: setting it, even to the same size, resets its drawing buffer (the page's box placed
// again without a new size; the engine's own resize observer straight after the page's, which had sized it already)
src = sub(src, `cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);`, `const cw = Math.round(w * dpr), ch = Math.round(h * dpr); if (cv.width !== cw) cv.width = cw; if (cv.height !== ch) cv.height = ch;`);
// Made a step at a time (freshEngineSteps, below): making an engine is one long task otherwise, 190-330 ms on a mid-range Android
// phone (about 1 s on its first visit after the engine changes, the browser compiling the engine's code as it runs), which is the
// page frozen. Each yield is a point the page may draw a frame between: the studio's tables and its blank document, the comp read
// in, then the GPU context with its programs (sent to the GPU to compile), then the canvas sized. Each part is one task of its own
src = sub(src, `let D = defaults();`, `let D = defaults();\nyield;`);
src = sub(src, `D = normalize(EXP.doc);`, `yield;\nD = normalize(EXP.doc);`);
src = sub(src, `if (!initGL()) document.body.textContent = 'This browser has no WebGL2.';
else { layout(); addEventListener('resize', layout); requestAnimationFrame(frame); }`, `const __start = () => { if (!__raf && !__dead && __run) { last = -1; __raf = requestAnimationFrame(frame); } };
yield;
if (!initGL()) { if (__host.onError) __host.onError('webgl2'); }
// (held: made ahead of its comp, it draws nothing, not even on a resize, till load gives it one)
else { yield; layout(); __ro = new ResizeObserver(() => { layout(); if (!D.tl.play && !__held) { try { render(); } catch (e) { } } }); __ro.observe(vpc); __start(); }
return {
  player: RZS_PLAYER,
  ok: !!gl,
  setRunning(on) { __run = !!on; if (__run) __start(); },
  destroy(soft) {
    __dead = true; if (__raf) cancelAnimationFrame(__raf); __raf = 0; if (__ro) __ro.disconnect();
    // Blade: soft (an engine that never drew): its context isn't lost by hand, which waits for the GPU process: one stuck compiling
    // its shaders (Direct3D) held the page 47 s on a GTX 1650 laptop. It goes with the canvas instead
    if (!soft) { const x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
  },
  stats: GR_STAT,
  // Blade: another comp on this canvas (a new colour scheme or scale): its GPU context and compiled programs kept, so nothing
  // new is made or compiled (a colour scheme switch rebuilt every engine on the page at once: the Windows freeze). Only with the
  // same clear-background setting, which is the context's: false otherwise, and the stage makes a new engine
  load(exp) {
    if (__dead || !gl || !!(exp && exp.opts && exp.opts.alpha) !== GL_ALPHA) return false;
    __held = false;
    for (const k of Object.keys(OPT)) delete OPT[k];
    Object.assign(OPT, { loop: 'timeline', fit: 'cover' }, exp.opts || {});
    D = normalize(exp.doc); D.view.mode = 'final'; D.view.ref = false; D.view.fps = 0;
    if (OPT.loop === 'once') D.tl.loop = false;
    D.tl.t = 0; D.tl.play = !OPT.paused;
    HOLD.on = false; OFS.x = 0; OFS.y = 0; Object.assign(XF, { kx: 1, ky: 1, px: 0, py: 0, kb: 1 }); ADJ = {};
    PTH.t = null; PTH.up = 1; TLOOP.done = 0; live = 0; ALIVE.ofs = 0; ALIVE.t = 0; ALIVE.end = false;
    layout(); need = true; last = -1;
    return true;
  },
  // Blade: its GPU memory given back while it's out of sight (its context lost on purpose; everything else kept), and made again
  // (wake: the context restored, its programs compiled again, from the browser's shader cache). False when it can't
  sleep() { if (__dead || !gl || glLost || __sleepX) return false; const x = gl.getExtension('WEBGL_lose_context'); if (!x) return false; __sleepX = x; x.loseContext(); return true; },
  wake() { const x = __sleepX; __sleepX = null; if (x && !__dead) x.restoreContext(); },
  // Blade: its canvas's pixel ratio capped (0: as the comp and the device say): the weak-device tier's lower sharpness
  sharpness(cap) { const n = +cap > 0 ? +cap : 0; if (n === __dprCap || __dead) return; __dprCap = n; layout(); need = true; },
  // Blade: frames it has drawn (0: none yet, its programs still compiling, or its GPU not drawing)
  drawn() { return STATS.frames; },
  // Blade: whether its last frame was dropped only for the GPU (Direct3D: the main pass's copy still compiling, in the background):
  // its own work for its first frame is done, so another engine starting now doesn't land on top of it
  waitsOnGpu() { return !!(GL && GL.gpuWait); },
};`);

// A component's own states on the shapes it draws (the PR's states, 2026-11-23), as the RazorSense system's pages add them:
// - look(h): a hook on every shape and the page values, for the comp being drawn (its id: 'root' or a stack id) at its time. The voice
//   look morphs the remnant into the voice look by it (speechtest / speechtest2's player hooks). It runs before shapes() and offset(),
//   so what it lays out stretches and moves with the rest. tools: the engine's own evalTrack and lerpStops, for it
// - fade(k): every shape's opacity x k, the bands and the Colorama untouched, so it fades away under the Colorama (offline on the
//   landing: flow 10.5's fade(), mal9.js)
// Both carry over a load(): they're the component's, not the comp's
src = sub(
  src,
  `{ const ev0 = evShape; evShape = s => { const o = ev0(s);`,
  `const LOOK = { h: null, k: 1 };
{ const evL = evShape; evShape = s => { const o = evL(s); if (LOOK.h && LOOK.h.shape) LOOK.h.shape(o, rcCur ? rcCur.id : 'root', D.tl.t); return o; }; }
{ const ev0 = evShape; evShape = s => { const o = ev0(s);`,
);
src = sub(
  src,
  `{ const ep0 = evalParams; evalParams = () => {`,
  `{ const evF = evShape; evShape = s => { const o = evF(s); if (LOOK.k !== 1 && typeof o.op === 'number') o.op *= LOOK.k; return o; }; }
{ const epL = evalParams; evalParams = () => { const P = epL(); return LOOK.h && LOOK.h.params ? LOOK.h.params(P, rcCur ? rcCur.id : 'root', D.tl.t) : P; }; }
{ const ep0 = evalParams; evalParams = () => {`,
);
src = sub(
  src,
  `  get alive() { return aliveT(); }, set alive(v) {`,
  `  look(h) { LOOK.h = h || null; need = true; },
  // Default Paused 2.0 (2026-11-24): the part of the comp its canvas shows now ([x, y, w, h] comp px, null: as opts.fit says), for a box that
  // shows only what's on screen of a piece bigger than the page: its box resized, the canvas follows at once; dpr: its sharpness for that
  // size (its pixel budget), as opts.dpr. At opts.fit 'fixed' only its [x, y] counts: the comp stays at its scale, drawn from there
  region(r, dpr) { if (Array.isArray(r) && r[2] > 0 && r[3] > 0) OPT.region = [+r[0], +r[1], +r[2], +r[3]]; else delete OPT.region; if (+dpr > 0) OPT.dpr = +dpr; layout(); need = true; },
  fade(k) { const n = Math.max(0, Math.min(1, +k)); if (isFinite(n) && n !== LOOK.k) { LOOK.k = n; need = true; } },
  // Blade: the GPU memory kept for sizes that may come back (the pool of given-up targets, the raster's multisampled tiles) given back,
  // for a look that's gone and won't: the chat background's voice look left ~30 MB held once listening ended (the PR review). What the
  // comp still needs is made again as it's drawn
  trim() {
    if (!gl || glLost) return;
    const P = GL.pool; if (P) { for (const T of P.list) { gl.deleteTexture(T.t); gl.deleteFramebuffer(T.f); } P.list.length = 0; P.bytes = 0; }
    const G = GL.gr; if (G) { for (const K of G.bk.values()) { gl.deleteFramebuffer(K.fb); gl.deleteFramebuffer(K.xfb); gl.deleteRenderbuffer(K.c); gl.deleteRenderbuffer(K.s); gl.deleteRenderbuffer(K.x); } G.bk.clear(); }
    need = true;
  },
  get faded() { return LOOK.k; },
  tools: { evalTrack, lerpStops },
  get alive() { return aliveT(); }, set alive(v) {`,
);
// A region at a fixed scale: the canvas starts at its [x, y] in the comp, so the comp is drawn from there. RazorSenseSuccess's canvas,
// cut to what its page holds (Firefox), had its orb drawn shifted by the cut, the region taking no effect (the PR review)
src = sub(
  src,
  `  if (OPT.fit === 'fixed') { VW.z = +OPT.scale || 1; VW.ox = 0; VW.oy = 0; need = true; return; }`,
  `  if (OPT.fit === 'fixed') { const RF = Array.isArray(OPT.region) && OPT.region[2] > 0 && OPT.region[3] > 0 ? OPT.region : null; VW.z = +OPT.scale || 1; VW.ox = RF ? -RF[0] * VW.z : 0; VW.oy = RF ? -RF[1] * VW.z : 0; need = true; return; }`,
);

// the studio's undo and redo restore a snapshot through its editor (draw, afterDocChange), which a player doesn't have: never
// called here, so it's left out
src = sub(src, `function restoreSnap(s) {
  const t = D.tl.t, pl = D.tl.play, page = D.ui.page, tour = D.ui.tour, view = D.view;   // view settings (lines, snapping, mode) are not undone
  const st = D.stack;
  D = normalize(JSON.parse(s)); D.tl.t = clamp(t, 0, D.tl.dur); D.tl.play = pl; D.ui.page = page; D.ui.tour = tour; D.view = view;
  if (st) D.stack = st; relink();   // r6
  keySel.clear(); draw = null; afterDocChange();
}
`, `function restoreSnap() {}\n`);

// the two canvases an image is drawn on only to be read back (its grey copy, and its pixels for the shapes' levels): kept on the CPU
// (willReadFrequently), so the read isn't a GPU readback (22 ms of a 103 ms start-up task on a GTX 1650 laptop); the same pixels
src = sub(src, `c.width = w; c.height = h; const X = c.getContext('2d');
  X.drawImage(m.im, 0, 0); try { const d = X.getImageData(`, `c.width = w; c.height = h; const X = c.getContext('2d', { willReadFrequently: true });
  X.drawImage(m.im, 0, 0); try { const d = X.getImageData(`);
src = sub(src, `t.width = iw; t.height = ih; const X = t.getContext('2d'); X.drawImage(base, 0, 0);`, `t.width = iw; t.height = ih; const X = t.getContext('2d', { willReadFrequently: true }); X.drawImage(base, 0, 0);`);

// GPU memory the picture doesn't need (the review), with every draw the same:
// - a layer's blur ran its first pass into a target of its own (A) that it kept for good, though only the second pass reads it (and
//   made one even for a one-way blur, which never does): now a working target of that size comes from the pool and goes back after
//   (without stable sizes, where there's no pool, the layer keeps its own as before, and only for a two-way blur)
// - the pool of given-up targets held up to 96 MB; the loader's zoom filled it with sizes that never come back: 24 MB
// (measured at 2x: RazorSenseChat 153 -> 120 MB, RazorSenseLoader 51 -> 27 MB)
src = sub(src, `const A = layerTarget(R, 'A', L.rw, L.rh), B = layerTarget(R, 'B', L.rw, L.rh),`, `const B = layerTarget(R, 'B', L.rw, L.rh),`);
src = sub(
  src,
  `if (bsx > 0 && bsy > 0) { blurPass((R.src || R.raw), A, [1, 0], bsx); blurPass(A.t, B, [0, 1], bsy); }`,
  `if (bsx > 0 && bsy > 0) { const A = GPU_STABLE ? grTake(L.rw, L.rh) || makeTarget(L.rw, L.rh) : layerTarget(R, 'A', L.rw, L.rh), bb = grBlurBox(L); blurPass((R.src || R.raw), A, [1, 0], bsx, bb); blurPass(A.t, B, [0, 1], bsy, bb); if (GPU_STABLE) grPut(A); }`,
);
src = sub(src, `const GR_POOL_MAX = 96e6;   // bytes`, `const GR_POOL_MAX = 24e6;   // bytes`);
// Blade (switch blurBox): a layer's two blur passes run only over its box (the shape's own, out by its 3-sigma blur and the margin the
// stack's scissor keeps: L.cb), its targets cleared first, not over the whole layer: a small blurred shape (the voice look's row,
// eleven blobs) had each of its passes run over a layer the comp's size. Outside that box the blur reads only empty texels (its reach
// is 3 sigma), so it was zeros there anyway: the same layer, bit for bit
src = sub(src, `const GPU_BOX = !!GR_OPT.box && !/[?&]box=0/.test(__search);`, `const GPU_BOX = !!GR_OPT.box && !/[?&]box=0/.test(__search);
const GPU_BLURBOX = !!GR_OPT.blurBox && !/[?&]blurbox=0/.test(__search);
function grBlurBox(L) {   // Blade: the layer's box in its texels [x, y, w, h], or null (none, or most of the layer anyway)
  const b = L.cb; if (!GPU_BLURBOX || !b) return null;
  const x0 = Math.max(0, Math.floor((b[0] - L.rect[0]) * L.kx)), x1 = Math.min(L.rw, Math.ceil((b[2] - L.rect[0]) * L.kx));
  const y0 = Math.max(0, Math.floor((b[1] - L.rect[1]) * L.ky)), y1 = Math.min(L.rh, Math.ceil((b[3] - L.rect[1]) * L.ky));
  if (x1 <= x0 || y1 <= y0 || (x1 - x0) * (y1 - y0) > 0.8 * L.rw * L.rh) return null;
  return [x0, y0, x1 - x0, y1 - y0];
}`);
// and its raster: a non-convex outline on a layer no bigger than a tile was drawn in a multisampled tile the size of its whole layer
// (cleared and resolved whole: 1024 px square for a 75 x 62 voice blob's 515 x 303 layer). Where its box is under half its layer,
// it takes the path a big layer takes: the layer cleared, the tiles over its box only, each resolved and copied in (the same
// samples at the same pixel centres: the same layer)
src = sub(src, `    const small = L.rw <= GR_TILE && L.rh <= GR_TILE;`, `    const small = L.rw <= GR_TILE && L.rh <= GR_TILE && !(GPU_BLURBOX && (Math.min(L.rw, Math.ceil(P.box[2]) + 1) - Math.max(0, Math.floor(P.box[0]) - 1)) * (Math.min(L.rh, Math.ceil(P.box[3]) + 1) - Math.max(0, Math.floor(P.box[1]) - 1)) < 0.5 * L.rw * L.rh);`);
src = sub(src, `function blurPass(srcTex, dst, dir, sigma) {
  const pr = GL.pBlur, W = gaussWeights(sigma);
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.w, dst.h); gl.useProgram(pr.p);`, `function blurPass(srcTex, dst, dir, sigma, box) {
  const pr = GL.pBlur, W = gaussWeights(sigma);
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.w, dst.h);
  if (box) { gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST); gl.scissor(box[0], box[1], box[2], box[3]); }   // Blade: blurBox
  gl.useProgram(pr.p);`);
src = sub(src, `  if (pr.u.uOff) gl.uniform1fv(pr.u.uOff, W.off); if (pr.u.uW) gl.uniform1fv(pr.u.uW, W.wt);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}`, `  if (pr.u.uOff) gl.uniform1fv(pr.u.uOff, W.off); if (pr.u.uW) gl.uniform1fv(pr.u.uW, W.wt);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (box) gl.disable(gl.SCISSOR_TEST);
}`);


// The shaders' text without their comments and indentation (3 KB gzipped off the engine, the PR review), as the GPU sees them all the
// same. Lines stay lines (the preprocessor's, and grSpec's '^uniform int uX;' edits of FS_MAIN, need them); `${...}` parts are left
// alone. (FS_COMP too, now that no program is made from its text at runtime: the AE grain one went in the cuts below.)
const SHADERS = ['VS', 'FS_BLUR', 'FS_COMP', 'FS_MAIN', 'FS_LAYER', 'GR_CLIP', 'VS_GR', 'FS_GR', 'FS_GC', 'FS_FILL'];
/** where shader `name`'s text starts and ends in src (inside its backticks; `${...}` parts skipped) */
const shaderSpan = (name) => {
  const start = src.indexOf(`const ${name} = \``);
  if (start < 0) throw new Error(`shader ${name} not found: update SHADERS`);
  const open = src.indexOf('`', start) + 1;
  let i = open, depth = 0;
  for (; i < src.length; i++) {
    if (src[i] === '\\') { i++; continue; }
    if (src.startsWith('${', i)) { depth++; i++; continue; }
    if (src[i] === '}' && depth) { depth--; continue; }
    if (src[i] === '`' && !depth) break;
  }
  return [open, i];
};

// The studio's code no comp needs (the PR review: about 6 KB gzipped of the engine went unused). Terser already drops what nothing
// calls; these are still called, only for what no comp has (the comps check below fails if one ever does): the effects stack
// (every comp's fx list is empty; its half of the main shader goes in the cut below), AE grain (no shape sets gnk; its program was
// compiled at every start), reading documents older than v2, and the studio's presets (built at every start). Then the studio's
// text the player never shows: the labels, units and notes of its values (PM: only its stages are read), its views and channels.
// The picture is the same (checked frame by frame against the engine before, light and dark).
{
  /** the text from `from` up to `to` made `by` */
  const cut = (from, to, by = ``) => { src = sub(src, spanOf(src, from, to), by); };
  // the effects stack: the effects, packed for the shader each frame, the old fractal amount that became one, and their keys
  cut(`const BLEND_FX = `, `const VIEWS = `);
  cut(`  if (d.p && d.p.fAmt !== undefined) {`, `  if (d.p && d.p.bSoft !== undefined) {`);
  src = sub(src, `  o.p.fx = normFx(o.p.fx);`, `  o.p.fx = [];`);
  src = sub(src, ` && (!k.startsWith('fx:') || fxKeyLive(k, o));`, ` && !k.startsWith('fx:');`);
  src = sub(src, `  if (key.startsWith('fx:')) { const [, id, prop] = key.split(':'); const f = fxById(id); return f ? f.v[prop] : 0; }`, `  if (key.startsWith('fx:')) return 0;`);
  src = sub(src, `  if (key.startsWith('fx:')) { const [, id, prop] = key.split(':'); const f = fxById(id); if (f) f.v[prop] = v; return; }`, `  if (key.startsWith('fx:')) return;`);
  cut(`  P.fx = (D.p.fx || []).map(`, `  return P;\n}`);   // (P has the document's fx, [], already)
  src = sub(src, `  mean = fxMean(mean, P);   // and the look effects\n`, ``);
  src = sub(src, `const FXBUF = new Float32Array(48 * 4);\n`, ``);
  cut(`  { const list = (P.fx || []).filter(f => f.on && FX[f.t])`, `  const mW = P.mapW > 0`);
  cut(`const propLabel = `, `// ---------- the scene at the current time`);   // (the timeline's track labels)
  // AE grain: its program, made from FS_COMP's text, the switch to it, and the finer accumulation it asks for (read every frame)
  cut(`// AE Noise Alpha's grain, exactly`, 'const FS_MAIN = `');
  src = sub(src, `const ag = s.gnk && (+s.gn || 0) > 0 ? aeGrain(s) : null; use(ag ? (GL.pCompAE || (GL.pCompAE = program(FS_COMP_AE))) : GL.pComp);`, `const ag = null; use(GL.pComp);`);   // (ag stays: the scissor patch above passes it)
  src = sub(src, `      if (ag) { UI(pr, 'uGKind', ag.kind); UI(pr, 'uGOvf', ag.ovf); UI(pr, 'uGSeedI', ag.seed); U1(pr, 'uGPh', ag.ph); UI(pr, 'uGCyc', ag.cyc); U1(pr, 'uGA0', ag.a0); }`, ``);
  src = sub(src, `  const aeG = [...drawn, ...clips].some(s => s.gnk && (+s.gn || 0) > 0);`, `  const aeG = false;`);
  // documents older than v2 (their shapes scaled in from r1's canvas): one now starts from the defaults, as one with no shapes did
  cut(`  if (d.v !== 2) {`, `  if (d.p && d.p.cLine === undefined)`, `  if (d.v !== 2) return def;\n`);
  // the presets (the studio's per-stage presets, its built-ins made at every start)
  cut(`function stageData(st, from) {`, `// ---------- colour ----------`);
  noneLeft(uncommented(src), ['FX', 'FX_MAX', 'BLEND_FX', 'fxSel', 'fxPos', 'newFx', 'normFx', 'fxById', 'fxKeyLive', 'FX_NMEAN', 'fxMean', 'FXBUF', 'FS_COMP_AE', 'pCompAE', 'propLabel', 'trackLabel', 'trackList', 'stageData', 'builtins', 'BUILTIN', 'presetsOf', 'presetById', 'applyStageData', 'presetDirty'], 'the engine');

  // the studio's text: what's left of a table is only what the engine reads of it. `reads` is every way the engine names it
  // (its code, past its own declaration), each a pattern from the name on: one it doesn't know may read what went, so the build stops
  const table = (name, end, keep, reads) => {
    const decl = `const ${name} = `, text = spanOf(src, decl, end);
    const value = vm.runInNewContext(`(${text.slice(decl.length).trim().replace(/;$/, '')})`);
    const odd = uncommented(src.replace(text, '')).split(new RegExp(`\\b${name}\\b`)).slice(1).filter((after) => !reads.some((read) => read.test(after)));
    if (odd.length) throw new Error(`the engine reads ${name} in a way this cut doesn't know (${name}${odd[0].split('\n')[0].slice(0, 40)}): keep what it reads, update the cut`);
    src = sub(src, text, `${decl}${JSON.stringify(keep(value))};${text.match(/\s*$/)[0]}`);
  };
  const idRows = (rows) => rows.map(([id]) => [id]);
  table('PM', `const SPM = {`, (pm) => Object.fromEntries(Object.entries(pm).map(([k, v]) => [k, { s: v.s }])), [/^\[k\]\.s\b/, /^\[k\] \?/, /^\)/]);
  // (no uMode in FS_MAIN: the debug views' cut, below. Here, before VIEWS's table, which would stop at this read)
  src = sub(src, `  UI(pr, 'uMode', Math.max(0, VIEWS.findIndex(v => v[0] === D.view.mode)));\n`, ``);
  table('VIEWS', `\n`, idRows, [/^\.some\(v => v\[0\] === /]);
  table('CH', `\n`, idRows, [/^\.map\(\(\[v\], i\) => \[v, i\]\)/]);
}
// The main pass without the features no comp uses (the bundle review, #7: FS_MAIN 22.5 -> 13 KB): the effects stack (FX: fractal
// noise, warps, looks; every comp's fx list is empty), refraction (the glass flutes; no comp turns rOn on) and the studio's debug
// views (uMode 1-6: the player always draws 'final', view 0). Drawing is no faster (the switches' copies, grSpec, already dropped
// them on the GPU): this is download, and less for Direct3D to translate. The uniforms go with them, so the engine's setters skip
// them (UI and the rest set a uniform only where the program has it), and the switches' copies never write them in.
{
  const [open, close] = shaderSpan('FS_MAIN');
  let fs = src.slice(open, close);
  const span = (from, to) => spanOf(fs, from, to, 'FS_MAIN');
  // the effects stack
  fs = sub(fs, span(`// ---------- the effects (Bands page) ----------\n`, `// integral of band i from its start to f;`), ``);
  fs = sub(fs, `uniform int uFxN;\nuniform vec4 uFx[48];   // the effects stack: 6 vec4 each (see FX in 01-core)\n`, ``);
  fs = sub(fs, span(`  // the effects, as AE stacks them:`, `  float u0 = dot(q, uAcross)`), ``);
  fs = sub(fs, `  for (int k = 0; k < 8; k++) { if (k >= uFxN) break; if (!fxWarp(int(uFx[k * 6].x + 0.5))) v = lookFx(v, qs[k], k * 6); }\n`, ``);
  // refraction
  fs = sub(fs, `uniform int uROn;\nuniform int uRProf;\nuniform int uRLightShape;\n`, ``);
  fs = sub(fs, `uniform float uRDepth, uRIor, uRBulge, uRFlat, uRValley, uRShear, uRDisp, uRFrost, uREFrost, uRHi, uRHiPos, uRHiW, uREdge, uRShade, uRShW;\n`, ``);
  fs = sub(fs, span(`// ---- razorsensation2 r2: refraction (a glass flute per band)`, `// the layer under the glass at p:`), ``);
  fs = sub(fs, span(`// what the glass shows at c:`, `void main() {`), ``);
  fs = sub(fs, `  bool refr = uBands == 1 && inMap > 0.5 && uROn == 1;\n  float rx = 0.0, rtl = 0.0;\n  if (uBands == 1 && inMap > 0.5 && uROn == 0) {`, `  if (uBands == 1 && inMap > 0.5) {`);
  fs = sub(fs, `  if (refr) d = refrD(uu, uRIor, rx, rtl);\n`, ``);
  fs = sub(fs, `  if (refr) glassRead(c, uu, st, RGB, AL, rx, rtl);\n  else { vec4 r1 = readAt(s, st); RGB = r1.rgb; AL = vec3(r1.a); }`, `  { vec4 r1 = readAt(s, st); RGB = r1.rgb; AL = vec3(r1.a); }`);
  fs = sub(fs, span(`  // the glass's own light:`, `  vec3 col; float oa = 1.0;`), `  bool after = uAfter == 1 && uColor == 1;\n`);
  fs = sub(fs, `    if (refr) { col = 1.0 - (1.0 - col) * (1.0 - Lt * lm); col *= 1.0 - Sd * lm; if (uRLightShape == 0 && uOut == 0 && uAlphaOut == 1) oa = max(oa, Lt); }\n`, ``);
  // the debug views (and the player always draws 'final': if it stops pinning it, this cut must go)
  sub(read('player.js'), `D.view.mode = 'final'; D.view.ref = false;`, ``);
  fs = sub(fs, `uniform int uMode;\n`, ``);
  fs = sub(fs, `  bool needStroke = uStrokes == 1 || uMode == 4 || uMode == 5 || uSOOn == 1;`, `  bool needStroke = uStrokes == 1 || uSOOn == 1;`);
  fs = sub(fs, span(`  if (uMode == 1) {`, `  else if (after) {`) + `  else if (after) {`, `  if (after) {`);
  fs = sub(fs, `if (uAlphaOut == 1 && uMode == 0) oa = clamp(A, 0.0, 1.0); else if (uStraight == 1 && uMode == 0)`, `if (uAlphaOut == 1) oa = clamp(A, 0.0, 1.0); else if (uStraight == 1)`);
  fs = sub(fs, `  if (uMode == 0 && (uOVOn == 1 || uSOOn == 1)) {`, `  if (uOVOn == 1 || uSOOn == 1) {`);
  fs = sub(fs, `  if (uClipOn == 1 && uMode == 0) {`, `  if (uClipOn == 1) {`);
  fs = sub(fs, `  if (uCMOn == 1 && uMode == 0) {`, `  if (uCMOn == 1) {`);
  noneLeft(fs, ['uFxN', 'uFx', 'uROn', 'uRProf', 'uRLightShape', 'uRIor', 'uMode', 'refr', 'refrD', 'fluteX', 'glassRead', 'lookFx', 'warpFx', 'fractalAt', 'Lt', 'lm', 'Sd'], 'FS_MAIN');
  src = src.slice(0, open) + fs + src.slice(close);
}
// Videos and the band overlays (the bundle review, #3: what no comp turns on). A shape with a video (vsrc) showed its frame in its
// box, through the layer's own colour line (FS_COMP's uLine: a Colorama on that layer); a page's band overlays (soOn, so2On)
// laid a colour across each band period over the Colorama (FS_MAIN's loop over uSOT0 / uSOT1). No comp has either (neither can be
// keyed), and no component sets them: the video elements, their clock and clean-up, the colour line's texture and the overlays'
// textures go, with their halves of the two shaders. A shape's vsrc is still read in (01-core) and still keeps it off the GPU raster and
// the exact fills; with none set, those checks never differ.
{
  const cut = (from, to, by = ``) => { src = sub(src, spanOf(src, from, to), by); };
  // videos, and the colour line only a video's layer had (lineOn: a vsrc first)
  cut(`// r3 (razorsensation2): videos.`, `// r4: stills.`);
  src = sub(src, `const lineOn = s => !!(s.vsrc && s.vmode !== 'none' && s.vstops && s.vstops.length);\n`, ``);
  src = sub(src, `  const vm = s.vsrc ? VID.get(s.vsrc) : null;\n` + spanOf(src, `  if (vm && vidReady(s.vsrc)) {`, `  } else if (s.isrc && !s.vsrc) {`) + `  } else if (s.isrc && !s.vsrc) {`, `  if (s.isrc && !s.vsrc) {`);   // (a video's shape still draws nothing, as it did before its frame came)
  cut(`      const lo = lineOn(s) && GL.layers.has(s.id);`, `      gl.drawArrays(gl.TRIANGLES, 0, 3);`);
  src = sub(src, `s.vsrc ? [s.vsrc, s._vt, vidReady(s.vsrc)] : 0`, `s.vsrc`, 2);   // (a layer's raster signature: a video's frame on show)
  src = sub(src, `lineOn(s) ? [s.vstops, s.vmode, s.vRep, s.vPh, s.vPost || 0, s.vmode === 'cycle' ? stopsCF(s.vstops) : 0] : 0, `, ``);   // (and the stack's: its colour line)
  src = sub(src, `  syncVideos(shapes);   // r3   `, `  `);
  src = sub(src, `  VID_USED.clear();\n`, ``);
  src = sub(src, `  vidCleanup();\n`, ``);
  // the band overlays: their textures, made again with the context, kept per comp of a stack, and set each frame; and the strokes'
  // mask they asked for
  cut(`// the band overlays: one premultiplied texture each`, `let lutSig = '';`);
  src = sub(src, ` for (const T of SOT) { T.sig = ''; T.tex = null; T.ok = false; }`, ``);
  cut(`  { const on = [P.soOn, P.so2On]`, `  U1(pr, 'uInLo', P.cInLo);`);
  src = sub(src, ` || (D.en.color && (P.soOn || P.so2On))`, ``);
  src = sub(src, ` rcCur.SOT = [SOT[0], SOT[1]];`, ``);
  src = sub(src, ` rc.SOT = [SOT[0], SOT[1]];`, ``);
  src = sub(src, `, SOT: [{ sig: '', tex: null, ok: false }, { sig: '', tex: null, ok: false }] };`, ` };`);
  src = sub(src, ` SOT[0] = rc.SOT[0]; SOT[1] = rc.SOT[1];`, ``);
  src = sub(src, ` for (const T of rc.SOT) if (T.tex) gl.deleteTexture(T.tex);`, ``);
  noneLeft(uncommented(src), ['VID', 'vidOf', 'vidReady', 'vidWant', 'VID_USED', 'syncVideos', 'vidCleanup', 'layerLine', 'lineOn', 'SO_N', 'SOT', 'soTex'], 'the engine');

  const shader = (name, edit) => {
    const [open, close] = shaderSpan(name);
    src = src.slice(0, open) + edit(src.slice(open, close)) + src.slice(close);
  };
  shader('FS_COMP', (fs) => {
    fs = sub(fs, `uniform int uLineOn;\nuniform sampler2D uLine;\nuniform float uLRep;\nuniform float uLPh;\nuniform int uLCyc;\n`, ``);
    fs = sub(fs, spanOf(fs, `uniform float uLPost;`, `\n`, 'FS_COMP') + `\n`, ``);
    fs = sub(fs, spanOf(fs, `  if (uLineOn == 1 && o.a > 1e-5) {`, `  if (uGAmt > 0.0) {`, 'FS_COMP'), ``);
    noneLeft(fs, ['uLineOn', 'uLine', 'uLRep', 'uLPh', 'uLCyc', 'uLPost'], 'FS_COMP');
    return fs;
  });
  shader('FS_MAIN', (fs) => {
    fs = sub(fs, `uniform int uSOOn;\nuniform sampler2D uSOT0;\nuniform sampler2D uSOT1;\nuniform vec4 uSOV0;\nuniform vec4 uSOV1;\nuniform vec2 uSOOff;\nuniform vec2 uSOOp;\nuniform ivec2 uSOBlend;\nuniform ivec2 uSOL;\n`, ``);
    fs = sub(fs, `  bool needStroke = uStrokes == 1 || uSOOn == 1;`, `  bool needStroke = uStrokes == 1;`);
    fs = sub(fs, `  if (uOVOn == 1 || uSOOn == 1) {`, `  if (uOVOn == 1) {`);
    fs = sub(fs, spanOf(fs, `    for (int k = 0; k < 2; k++) {   // the band overlays`, `    if (uAlphaOut == 1) { oa = pa;`, 'FS_MAIN'), ``);
    noneLeft(fs, ['uSOOn', 'uSOT0', 'uSOT1', 'uSOV0', 'uSOV1', 'uSOOff', 'uSOOp', 'uSOBlend', 'uSOL'], 'FS_MAIN');
    return fs;
  });
}
// ...and no comp may use them, or what the cuts above took: one that does would draw without them, with no error (each read where
// the engine reads it: a layer's list of effects, on unless `on: false`; the old fractal amount; its refraction switch; a shape's
// AE grain; a document's version, for one with shapes and values; a shape's video; a page's band overlays). The same check as RazorSenseEngine/__tests__/compsDrawable
// .web.test.ts, which runs without a build: change both
{
  const esbuild = require('esbuild');
  const SPARK = path.join(BLADE, 'src', 'components', 'Spark');
  // a comps file (voiceComps.ts), or one scheme's comp in a comps/ folder (comps/backgroundLight.ts; its index.ts only loads them)
  const isComps = (dir, name) => /comps\.ts$/i.test(name) || (path.basename(dir) === 'comps' && name.endsWith('.ts') && name !== 'index.ts');
  const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === '__tests__' ? [] : files(path.join(dir, e.name))) : isComps(dir, e.name) ? [path.join(dir, e.name)] : []));
  const uses = [];
  const walk = (v, where) => {
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v.fx) && v.fx.some((f) => f && f.on !== false)) uses.push(`${where}: an effect (fx)`);
    if (v.fAmt !== undefined) uses.push(`${where}: a fractal amount (fAmt)`);
    if (v.rOn) uses.push(`${where}: refraction (rOn)`);
    if (v.gnk) uses.push(`${where}: AE grain (gnk)`);
    if (Array.isArray(v.shapes) && v.p && v.v !== 2) uses.push(`${where}: a document older than v2 (v)`);
    if (v.vsrc) uses.push(`${where}: a video (vsrc)`);
    if (v.soOn || v.so2On) uses.push(`${where}: a band overlay (soOn, so2On)`);
    Object.values(v).forEach((x) => walk(x, where));
  };
  const comps = files(SPARK);
  if (!comps.length) throw new Error('no comps found under src/components/Spark: update the comps check');
  for (const file of comps) {
    const { code } = esbuild.transformSync(fs.readFileSync(file, 'utf8'), { loader: 'ts', format: 'cjs' });
    const mod = { exports: {} };
    vm.runInNewContext(code, { module: mod, exports: mod.exports, require: (name) => { throw new Error(`${file} requires ${name}`); }, JSON });
    if (!Object.keys(mod.exports).length) throw new Error(`${path.relative(BLADE, file)} exports no comp: update the comps check`);
    for (const [name, v] of Object.entries(mod.exports)) walk(v, `${path.relative(BLADE, file)} ${name}`);
  }
  if (uses.length) throw new Error(`a comp uses what the engine no longer draws:\n  ${[...new Set(uses)].join('\n  ')}\nput its cut back (above) for it`);
}
const minifyShader = (text) => {
  const parts = text.split(/(\$\{[^}]*\})/);   // (the engine's interpolations hold no braces)
  const code = parts.map((p, i) => (i % 2 ? `\u0000${i}\u0000` : p)).join('');
  const out = code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => line.replace(/\/\/.*$/, '').replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
  return out.replace(/\u0000(\d+)\u0000/g, (_, i) => parts[+i]);
};
for (const name of SHADERS) {
  const [open, i] = shaderSpan(name);
  const body = src.slice(open, i);
  const keepLead = body.startsWith('\n') ? '\n' : '';   // (GR_CLIP is spliced in after a line)
  src = src.slice(0, open) + keepLead + minifyShader(body) + (body.endsWith('\n') ? '\n' : '') + src.slice(i);
}

// The engine ships minified with terser (the bundle review, #9): Blade's build doesn't minify, the app's bundler does, and esbuild
// (Vite's) leaves it 5.6 KB gzipped bigger than terser does. Its factory's three arguments keep their names (the wrapper's types
// name them); everything inside is the engine's own, so it's free to rename. Prettier lays it out again after, so the file stays
// diffable a line at a time and prettier-clean; bundlers drop the whitespace.
const { minify_sync: minifySync } = require('terser');
const ENGINE_ARGS = ['__host', '__EXP', '__GPU'];
const minifyEngine = (body) => {
  const head = `function*__steps(${ENGINE_ARGS.join(',')}){`;
  const { code } = minifySync(`function* __steps(${ENGINE_ARGS.join(', ')}) {\n${body}\n}`, {
    ecma: 2020,
    compress: { passes: 2 },
    mangle: { reserved: ENGINE_ARGS },
    format: { comments: false },
  });
  if (!code.startsWith(head) || !code.endsWith('}')) throw new Error(`terser gave the engine back in a shape this build doesn't know: ${code.slice(0, 80)}`);
  return code.slice(head.length, -1);
};

const GEN =
  '// Generated by scripts/razorsenseEngine/buildFreshEngine.js from the RazorSense system\'s engine (scripts/razorsenseEngine/source). Do not edit: change the source or its patches and build again.\n';
const engine = GEN + `/* eslint-disable */
// @ts-nocheck
import type { FreshEngine, FreshEngineHost, FreshExport, FreshSwitches } from './types';

/**
 * Mounts Razorsensation's engine on one canvas (host.canvas, sized to host.box) and plays one exported comp (exp.doc, exp.opts),
 * a step at a time: each next() is one part of making it (one task each, so a slow phone draws frames between them), and the
 * engine is what the last one returns. A held host (host.isHeld) gets an engine that draws and runs nothing till load() gives it
 * its comp: made ahead, while the page is idle. Every engine is its own: its own document, WebGL2 context and frame loop.
 */
export function* freshEngineSteps(__host: FreshEngineHost, __EXP: FreshExport, __GPU: FreshSwitches): Generator<void, FreshEngine, void> {
` + minifyEngine(`let __raf = 0, __run = !__host.isHeld, __held = !!__host.isHeld, __dead = false, __ro = null, __d3d = false, __sleepX = null, __dprCap = 0;
const __search = '';
` + src) + `
}

/** Makes the engine at once: every step of freshEngineSteps in one go. */
export function createFreshEngine(__host: FreshEngineHost, __EXP: FreshExport, __GPU: FreshSwitches): FreshEngine {
  const steps = freshEngineSteps(__host, __EXP, __GPU);
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
  }
}
`;
// the engine reads only what the component gives it: nothing of the host page's (a hook the studio renamed would otherwise
// still read the page's own, with no error). Its studio-only settings stay, unset in Blade.
const STUDIO_ONLY = ['RZS_NS', 'RZS_STANDALONE'];
const pageReads = (uncommented(src).match(/\bwindow\.RZS_\w+|\blocation\.\w+/g) || []).filter(
  (read) => !STUDIO_ONLY.includes(read.replace('window.', '')),
);
if (pageReads.length) {
  throw new Error(`the engine still reads the host page (${[...new Set(pageReads)].join(', ')}): patch it to read the component's`);
}
// prettier and eslint are the repo root's devDependencies: found there, or in this package where an install put them (the PR review)
const bin = (name) =>
  [path.join(BLADE, '..', '..', 'node_modules', '.bin', name), path.join(BLADE, 'node_modules', '.bin', name)].find((p) => fs.existsSync(p)) ||
  name;
const pretty = execFileSync(bin('prettier'), ['--stdin-filepath', OUT], { input: engine, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

/**
 * The engine is the studio's code, so its style isn't Blade's (no style lint); it's linted for the mistakes that break it instead.
 * Two names are the studio's own hooks, only ever called behind a typeof check.
 */
const lint = () =>
  execFileSync(
    bin('eslint'),
    [
      '--no-eslintrc', '--no-ignore', '--no-inline-config',
      '--parser', '@typescript-eslint/parser',
      '--parser-options', 'ecmaVersion:2022,sourceType:module',
      '--env', 'browser,es2022',
      '--global', 'stopsView,compKey',
      '--rule', JSON.stringify({
        'no-undef': 'error', 'no-unreachable': 'error', 'no-dupe-keys': 'error', 'no-duplicate-case': 'error',
        'no-redeclare': 'error', 'no-self-assign': 'error', 'no-unsafe-finally': 'error', 'no-dupe-else-if': 'error',
        'no-const-assign': 'error', 'no-dupe-args': 'error', 'use-isnan': 'error', 'valid-typeof': 'error',
        'no-sparse-arrays': 'error', 'no-unsafe-negation': 'error', 'no-setter-return': 'error', 'getter-return': 'error',
        'no-compare-neg-zero': 'error', 'no-loss-of-precision': 'error',
      }),
      OUT,
    ],
    { stdio: 'inherit' },
  );

if (process.argv.includes('--check')) {
  if (fs.readFileSync(OUT, 'utf8') !== pretty) {
    console.error('freshEngine.ts is not what scripts/razorsenseEngine/source builds: run node scripts/razorsenseEngine/buildFreshEngine.js');
    process.exit(1);
  }
  lint();
  console.log('freshEngine.ts is up to date with its source, and lints clean');
} else {
  fs.writeFileSync(OUT, pretty);
  lint();
  console.log(`wrote ${path.relative(BLADE, OUT)} (${Math.round(pretty.length / 1024)} KB)`);
}
