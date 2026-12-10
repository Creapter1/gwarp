/* v15.60.2 (Claude, speed while a project runs): G-Warp has ~100 editor helpers that poll the page with setInterval or
   react to every DOM change with a MutationObserver. While a project is running they fire constantly (every block glow,
   monitor update and HUD change is a DOM change) and ate ~60% of the CPU: a pen 3D game ran 4 FPS in G-Warp vs 30 in
   Scratch. While Engine.isRunning, editor helpers now run at most every RUN_MS; the engine itself (requestAnimationFrame),
   timers made with setTimeout, and anything marked fn.gwRunCritical = true are untouched. Turn off: window.GW_RUN_THROTTLE = false */
(() => {
  const RUN_MS = 5000;
  const running = () => window.GW_RUN_THROTTLE !== false && (window.Engine && window.Engine.isRunning && !window.Engine.isPaused);
  /* 22 Nov (Claude, speed while idle): the editor's own helpers (in app.html, polling every 0.3-1 s) used about half the CPU
     on a big project even when nobody touched anything. When there was no click, key or wheel for 2 s they now run at most
     every IDLE_MS; any input brings them back at once. Network helpers (LAN, AI, other files) and fast timers (< 300 ms,
     progress bars, animations) are never slowed. Turn off: window.GW_IDLE_THROTTLE = false */
  const IDLE_MS = 2000; let lastInput = performance.now();
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'input', 'click', 'dragover', 'drop'].forEach(t => addEventListener(t, () => { lastInput = performance.now(); }, { capture: true, passive: true }));
  // a change made by code (project opened, extension added, G-Spark built blocks, LAN Live edit) also wakes the helpers
  const wake = () => { lastInput = performance.now(); };
  const poke = () => { try { window.GW_IDLE && window.GW_IDLE.poke(); } catch (e) {} }; // 9 Dec 2026 (A3): wakes the sleeping frame loops too
  try { const SP = Storage.prototype, set = SP.setItem; SP.setItem = function (k, v) { wake(); poke(); return set.call(this, k, v); }; } catch (e) {} // a setting changed by code
  window.GW_WAKE_HELPERS = () => { wake(); poke(); };
  const watch = (n = 0) => { const els = ['workspaceCanvas', 'paletteContainer', 'gwCategoryRail'].map(id => document.getElementById(id)).filter(Boolean); if (els.length < 2) return n < 400 && setTimeout(() => watch(n + 1), 50); try { const mo = new MO(recs => { for (const r of recs) if (r.addedNodes.length || r.removedNodes.length) { wake(); break; } }); els.forEach(el => mo.observe(el, { childList: true, subtree: true })); } catch (e) {} };
  const idle = () => window.GW_IDLE_THROTTLE !== false && performance.now() - lastInput > 2000;
  const fromApp = () => { try { const st = String(new Error().stack || '').split('\n').slice(2).find(l => !/gw-run-throttle/.test(l)) || ''; return /app\.html|gw-perf\.js/.test(st); } catch (e) { return false; } };
  /* v15.70.13 (Claude, from the owner's video: a big script froze when picked up and stuttered while dragged): while a script is in the
     hand (app.html sets window.GW_DRAG_AT on press and on every move) the editor helpers wait, and the page-change watchers get everything
     in one go right after the drop. A drag that stands still for 1.2 s lets them through. Turn off: window.GW_DRAG_THROTTLE = false */
  /* 7 Dec 2026 (Claude, owner: "I can barely move the code area"): moving around the code area (dragging empty space, the wheel,
     the scroll bars; app.html sets window.GW_PAN_AT) counts too: the helpers wait until it has been still for 0.4 s. */
  const dragging = () => window.GW_DRAG_THROTTLE !== false && ((window.GW_DRAG_AT > 0 && performance.now() - window.GW_DRAG_AT < 1200) || performance.now() - (window.GW_PAN_AT || -1e9) < 400);
  const si = window.setInterval.bind(window);
  /* v15.70.10 (Claude, steady 30 FPS, measured on the owner's own project): while a project runs every helper waited the same 5 s, so
     they all woke in the same moment: a 180 ms freeze every 5 seconds. Now the helpers share a small allowance (BUDGET ms of work per
     WINDOW ms); a helper that finds the allowance used up simply tries again at its next turn, so they come one after another.
     To see which helpers are slow: window.GW_HELPER_LOG = []  (it then collects [ms, where it was made] for every helper over 8 ms). */
  const WINDOW = 250, BUDGET = 5; let winAt = 0, used = 0;
  const room = now => { if (now - winAt > WINDOW) { winAt = now; used = 0; } return used < BUDGET; };
  const timed = (fn, self, args, where) => { const t = performance.now(); try { return fn.apply(self, args); } finally { const d = performance.now() - t; used += d; const L = window.GW_HELPER_LOG; if (d > 8 && Array.isArray(L) && L.length < 500) L.push([Math.round(d), where]); } };
  const madeAt = () => { try { return (String(new Error().stack || '').split('\n').slice(2).find(l => !/gw-run-throttle/.test(l)) || '').trim().replace(/^at /, '').replace(/.*\//, '').slice(0, 60); } catch (e) { return ''; } };
  /* 9 Dec 2026 (A3, idle CPU): the ~75 editor helpers had one browser timer each (~125 wake-ups a second, nearly all finding nothing
     to do). They now share ONE clock (every 100 ms while you work, every 250 ms when idle); each helper keeps its own interval (at most
     one clock step late) and clearInterval works as before. Fast timers marked fn.gwIdleSlow = <ms> keep their own timer while anything
     happens and run every gwIdleSlow ms while the editor sleeps (GW_IDLE, below). Off (before the page starts): window.GW_ONE_CLOCK = false */
  const ci0 = window.clearInterval.bind(window), ct0 = window.clearTimeout.bind(window), st0 = window.setTimeout.bind(window);
  const shared = new Map(), slow = new Map(); let vid = 1e9, clock = 0, slowHooked = false;
  const oops = e => { try { if (window.reportError) window.reportError(e); else st0(() => { throw e; }); } catch (_) {} };
  const asleep = () => !!(window.GW_IDLE && window.GW_IDLE.asleep);
  const tickAll = () => { clock = 0; const now = performance.now();
    for (const h of shared.values()) { if (now - h.at < h.ms - 5) continue; h.at = now; try { h.run.apply(window, h.args); } catch (e) { oops(e); } }
    if (asleep()) for (const h of slow.values()) { if (h.nat || now - h.at < h.every - 5) continue; h.at = now; try { h.run.apply(window, h.args); } catch (e) { oops(e); } }
    armClock(); };
  const armClock = () => { if (!clock && (shared.size || (slow.size && asleep()))) clock = st0(tickAll, idle() ? 250 : 100); };
  const slowHook = sleeping => { const now = performance.now(); for (const h of slow.values()) { if (sleeping) { if (h.nat) { ci0(h.nat); h.nat = 0; h.at = now; } } else if (!h.nat) h.nat = si(h.run, h.ms, ...h.args); } armClock(); };
  window.setInterval = function (fn, ms, ...args) {
    if (typeof fn !== 'function') return si(fn, ms, ...args);
    let run = fn;
    if (!fn.gwRunCritical) {
      let last = 0, lastIdle = 0; const ui = (ms || 0) >= 300 && (ms || 0) <= 2000 && fromApp(), where = madeAt();
      run = function () {
        const now = performance.now();
        if (running()) { if (now - last < Math.max(RUN_MS, ms || 0)) return; if (!room(now)) return; last = now; return timed(fn, this, args, where); }
        else if (ui && dragging()) return;
        else if (ui && idle()) { if (now - lastIdle < IDLE_MS) return; lastIdle = now; }
        return fn.apply(this, args);
      };
      if (ui && window.GW_ONE_CLOCK !== false) { const id = ++vid; shared.set(id, { run, ms: ms || 0, args, at: performance.now() }); armClock(); return id; }
    }
    if (fn.gwIdleSlow > 0 && window.GW_ONE_CLOCK !== false) {
      const id = ++vid; slow.set(id, { run, ms, args, every: fn.gwIdleSlow, at: performance.now(), nat: asleep() ? 0 : si(run, ms, ...args) });
      if (!slowHooked && window.GW_IDLE) { slowHooked = true; window.GW_IDLE.on(slowHook); } armClock(); return id;
    }
    return si(run, ms, ...args);
  };
  const unhelp = id => { if (shared.delete(id)) return true; const h = slow.get(id); if (!h) return false; slow.delete(id); if (h.nat) ci0(h.nat); return true; };
  window.clearInterval = function (id) { if (id >= 1e9 && unhelp(id)) return; return ci0(id); };
  window.clearTimeout = function (id) { if (id >= 1e9 && unhelp(id)) return; return ct0(id); };
  const MO = window.MutationObserver; watch();
  window.MutationObserver = class extends MO {
    constructor(cb) {
      if (cb && cb.gwRunCritical) { super(cb); return; }
      let pending = null, queued = [], dragQ = [], dragT = null;
      super(function (recs, obs) {
        if (obs.__gwCrit) return cb.call(this, recs, obs);
        if (!running()) {
          if (!dragging() && !dragQ.length) return cb.call(this, recs, obs);
          dragQ.push(...recs); if (dragQ.length > 4000) dragQ = dragQ.slice(-4000);
          if (!dragT) { const go = () => { if (dragging()) { dragT = setTimeout(go, 60); return; } dragT = null; const r = dragQ; dragQ = []; if (r.length) { try { cb.call(obs, r, obs); } catch (e) { console.warn(e); } } }; dragT = setTimeout(go, 60); }
          return;
        }
        queued.push(...recs); if (queued.length > 2000) queued = queued.slice(-2000);
        if (pending) return;
        const fire = () => { if (running() && !room(performance.now())) { pending = setTimeout(fire, 120); return; } pending = null; const r = queued; queued = []; try { timed(cb, obs, [r, obs], 'observer'); } catch (e) { console.warn(e); } };
        pending = setTimeout(fire, RUN_MS);
      });
    }
    observe(target, opts) {               // libraries (JSZip, promises polyfills) use a detached node as a fast timer: never delay those
      if (!target || !target.isConnected) this.__gwCrit = true;
      return super.observe(target, opts);
    }
  };
})();
/* 9 Dec 2026 (A3, idle CPU): with nothing happening, the editor still drew the stage and ran about 10 frame loops 60 times a second,
   so the page built a new frame every 1/60 s (measured: about a third of a CPU core while idle). Now the frame loops sleep when the
   project has been stopped for 1.5 s and there was no input outside the code area for 1.5 s. Any such input (mouse, keys, wheel, touch,
   a file, a resize, a gamepad), a project start (Engine.isRunning = true), GW_WAKE_HELPERS() or a change on the stage wakes them at once.
   While asleep the stage is still redrawn once a second, so nothing can stay out of date. Moving or typing in the code area alone does
   not redraw an unchanged stage. A frame loop joins with:  if (window.GW_IDLE && GW_IDLE.nap(myLoop)) return;
   GW_IDLE.on(fn) calls fn(true) when the loops fall asleep and fn(false) when they wake. Turn off: window.GW_IDLE_FRAMES = false */
(() => {
  const W = window, AFTER = 1500, CHECK = 250, REDRAW = 1000;
  const raf = W.requestAnimationFrame.bind(W), si = W.setInterval.bind(W), ci = W.clearInterval.bind(W);
  const sleepers = new Set(), hooks = [];
  let napping = false, lastActive = performance.now(), lastRun = 0, once = false, dog = 0, lastSoft = 0, sig = '', changed = 0, hooked = false, pads = 0;
  const running = () => { const e = W.Engine; return !!(e && (e.isRunning || (e.threads && e.threads.length))); };
  const stageSig = () => { const e = W.Engine; if (!e) return ''; const ss = e.sprites || [], c = document.getElementById('stageCanvas');
    let h = ss.length + '|' + e.activeBackdrop + '|' + (e.backdrops ? e.backdrops.length : 0) + '|' + (c ? c.width + 'x' + c.height : '') + '|' + (W.GW && W.GW.__penUsed ? 1 : 0);
    for (let i = 0; i < ss.length && i < 2000; i++) { const s = ss[i]; h += '|' + s.x + ',' + s.y + ',' + s.direction + ',' + s.size + ',' + s.activeCostume + ',' + (s.visible ? 1 : 0) + ',' + (s.ghost || 0) + ',' + (s.costumes ? s.costumes.length : 0); }
    return h; };
  const tell = v => { for (const h of hooks) { try { h(v); } catch (e) {} } };
  const G = W.GW_IDLE = {
    get asleep() { return napping; },
    get pads() { return pads; },
    idle(now) { now = now || performance.now(); if (running()) { lastRun = now; return false; }
      return W.GW_IDLE_FRAMES !== false && !once && now - lastActive > AFTER && now - lastRun > AFTER; },
    // a frame loop asks this first; true = it sleeps now (it must return without asking for another frame)
    nap(fn) { if (!G.idle()) return false; sleepers.add(fn);
      if (!napping) { napping = true; sig = stageSig(); changed = 0; lastSoft = performance.now() - REDRAW + CHECK; tell(true); }
      if (!dog) dog = si(check, CHECK); return true; },
    // something happened: every sleeping loop runs again from the next frame
    wake() { lastActive = performance.now(); hook(); if (napping) resume(); },
    poke() { G.wake(); },
    on(fn) { hooks.push(fn); }
  };
  function resume() { const a = [...sleepers]; sleepers.clear(); if (dog) { ci(dog); dog = 0; } napping = false;
    const e = W.Engine; if (e && typeof e.lastFrameTime === 'number') e.lastFrameTime = performance.now() - 16.7;
    for (const f of a) raf(f); tell(false); }
  // one frame for every sleeping loop (they go back to sleep after it)
  function soft() { if (!sleepers.size) return; once = true; const a = [...sleepers]; sleepers.clear(); for (const f of a) raf(f); raf(() => { once = false; }); }
  function check() {
    if (!napping) { if (dog) { ci(dog); dog = 0; } return; }
    if (W.GW_IDLE_FRAMES === false || running()) return G.wake();
    const now = performance.now(), s = stageSig();
    // the stage changed without input (a picture finished loading, LAN Live, an extension): one fresh frame; still changing = wake up
    if (s !== sig) { sig = s; if (++changed >= 2) return G.wake(); lastSoft = now; return soft(); }
    changed = 0; if (now - lastSoft >= REDRAW) { lastSoft = now; soft(); }
  }
  check.gwRunCritical = true;
  // the project starts by any route (green flag, a clicked script, a key hat, LAN, code): Engine.isRunning = true wakes the loops at once
  function hook() {
    if (hooked) return; const e = W.Engine; if (!e) return; hooked = true;
    try { const d = Object.getOwnPropertyDescriptor(e, 'isRunning'); if (d && (!d.configurable || d.get || d.set)) return; let v = e.isRunning;
      Object.defineProperty(e, 'isRunning', { get() { return v; }, set(x) { v = x; if (x && napping) G.wake(); }, enumerable: true, configurable: true }); } catch (e) {}
  }
  // input in the code area (moving, dragging and typing in blocks) changes nothing on the stage: the frame loops keep sleeping
  const CODE = '#workspace,#paletteContainer,#gwCategoryRail';
  const act = e => { const t = e && e.target; if (t && t.nodeType === 1 && t.closest(CODE)) return; lastActive = performance.now(); if (napping) G.wake(); };
  ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mousemove', 'keydown', 'keyup', 'wheel', 'touchstart', 'touchmove', 'dragenter', 'dragover', 'drop', 'input', 'change', 'resize', 'focus', 'visibilitychange']
    .forEach(t => addEventListener(t, act, { capture: true, passive: true }));
  addEventListener('gamepadconnected', () => { pads++; G.wake(); }); addEventListener('gamepaddisconnected', () => { pads = Math.max(0, pads - 1); G.wake(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else hook();
  addEventListener('load', hook);
})();
/* 9 Dec 2026 (A3, slow PCs): about 110 start-up helpers wait for a part of the page with "try N times, then give up" (after 4-24 s).
   On a slow PC the page can need longer than that and the feature then never started. GW_TRY(n, max) keeps them trying while the page
   is still starting: until 15 s after the page has finished loading and gone quiet (and at most 50 x max tries). */
(() => {
  const W = window; let readyAt = 0;
  const ready = () => { if (!readyAt) readyAt = performance.now(); };
  addEventListener('load', () => { if (W.requestIdleCallback) W.requestIdleCallback(ready, { timeout: 10000 }); else setTimeout(ready, 1000); });
  W.GW_TRY = (n, max) => n < max || (n < max * 50 && (!readyAt || performance.now() - readyAt < 15000));
})();
