/* gw-fast.js - SCRIPTS AS FAST CODE (Claude Fable, 26 Nov 2026). Step 2 of team/claude/TURBO-STYLE-PLAN.md. ON since v15.70.17.
   Turn off:  window.GW_FAST_ON = false  (before a project starts) = the old block-by-block way.

   What it does: when a script starts, G-Warp writes one JavaScript function for it (a function that can pause and go on later),
   once, and runs that function instead of walking the blocks one by one. G-Warp's own design, written from the plan; no code from
   TurboWarp or Scratch.

   Stage 2.0: the SHAPE of a script is real code: forever / repeat / repeat until / if / if else / My Block calls.
   Every other block is run through the block code G-Warp already has (the go-between, R.runOne), so every block keeps working.
   The pause rules are the old runner's own rules, line by line (app.html, "v15.8.0 runner", ScriptThread.prototype.step):
     - end of a loop pass: pause, unless inside a "run without screen refresh" My Block (then only after 500 ms)
     - after a wait block: always pause          - after a block that made the script wait (glide, ask, broadcast and wait): pause
     - every block counts: after 5000 blocks, or 10 ms, pause (not inside "run without screen refresh")
   Stage 2.1-2.2: values, variables and lists as real code. Stage 2.3 (28 Nov, lane A night run): leaner made code, see "stage 2.3" below. */
(() => {
  'use strict';
  const GW = window.GW; if (!GW) return;
  let R = null;                                    // the old runner's own helpers (GW.__runner)
  const rt = { ops: 0, nx: 50, start: 0, RETRY: {}, mv: 0, ml: 0, solo: 0 };
  const on = () => window.GW_FAST_ON !== false; // ON since v15.70.17 (owner: speed first). Off: window.GW_FAST_ON = false
  const stats = { compiled: 0, started: 0, fellBack: 0, lastError: null, madeValues: 0, madeBlocks: 0, wentStale: 0, notPure: {} };
  const hasOwn = Object.prototype.hasOwnProperty;

  /* ---------- stage 2.3 (Claude, 28 Nov night run): leaner made code, same answers ----------
     - The checks "is this made piece still right?" (code area changed, something typed) and "is this script inside a run without screen
       refresh block?" are worked out once after each pause (and after each go-between block), not before every block. They can only
       change while the script is paused: the code area is watched by a MutationObserver, whose news only arrives between frames.
     - Where each variable, list and My Block input lives is looked up once when the made function starts, and again only when the
       code area or the running sprite changed (it was looked up again after every pause and after every My Block call).
     - The block counter checks the clock only at the blocks where the old runner checked it (every 8th block, after 5000 blocks, every
       256th block inside run without screen refresh), instead of calling a helper on every block.
     - Monitors are told once per turn of the script that something changed (it was once per set / change block).
     - Values know their kind (number, text, true/false): typed numbers become constants, "x > 5" with a number compares numbers directly.
     Scratch rules fixed on the way (found by lane C's referee runs, lanes/tests/BUGS.md), each with an off switch:
     - bugs 13 + 15: a script only keeps looping by itself inside one frame when NO other script is running (it also did it when the
       others were waiting, so "wait until" scripts and the first pass of a frame lost their turn). Off: window.GW_FAST_ALONE = false
     - bug 14: "repeat until" checks its condition after the pause at the end of a pass, like Scratch. Off: window.GW_UNTIL_AFTER_YIELD = false
     - bug 12: "repeat (-1)" no longer stops the script (-1 was also the "not ready yet" mark).
     - bug 23: "change [v] by" reads "Infinity" and "1e400" as Infinity, like Scratch (it read them as 0). Off: window.GW_CHANGE_INF = false
     - bug 21: a text value in a true/false slot counts like Scratch ("false", "0" and "" are false). Off: window.GW_BOOL_CAST = false */

  /* ---------- helpers the made code calls ---------- */
  // run one block the old way. 1 = done, 0 = its answer is not ready yet (run it again after a pause)
  rt.run = (th, b) => { try { R.runOne(th, b); } catch (e) { if (e && e === R.RETRY()) return 0; console.warn('[G-Warp fast]', b.dataset.type, e); try { window.GW_HEALTH?.blockError?.(th, b, e); } catch (x) {} } return 1; };
  rt.waiting = th => R.waiting(th, performance.now());
  rt.w = th => R.warpOn(th);
  /* the block counter: called only when rt.ops passes rt.nx. true = pause now. Same pause points as the old runner (__gwLoop):
     not warp: after 5000 blocks, or every 8th block after the 50th when 10 ms are used; warp: every 256th block after 5000, 500 ms. */
  rt.tick = (th, W) => {
    const o = rt.ops;
    if (W) { if (o > R.LIMIT_OPS && (o & 255) === 0 && performance.now() - rt.start > R.WARP_MS) { R.heavy(th, rt.start); return true; }
      rt.nx = Math.max(((R.LIMIT_OPS >> 8) + 1) << 8, ((o >> 8) + 1) << 8) - 1; return false; }
    if (o > R.LIMIT_OPS) return true;
    if (o > 50 && (o & 7) === 0 && performance.now() - rt.start > R.FRAME_MS) return true;
    rt.nx = Math.min(o < 50 ? 56 : ((o >> 3) + 1) << 3, R.LIMIT_OPS + 1) - 1; return false;
  };
  // no other script is running (or waiting): then a loop may go on inside this frame without the trip through the frame loop
  const alone = th => {
    if (window.GW_FAST_ALONE === false) { const G = window.GW; return !(G.__act > 1 || G.__actPrev > 1); }
    const T = window.Engine.threads, n = T.length; if (n === 1) return T[0] === th; if (n > 64) return false;
    for (let i = 0; i < n; i++) { const t = T[i]; if (t !== th && t && !t.finished) return false; } return true;
  };
  /* end of a loop pass: true = pause now.
     26 Nov (Claude, speed): when this is the only script and nothing asked for a redraw, the frame loop would just start this same script
     again (Scratch's rule: keep running scripts until a redraw is asked or the frame time is used). So go on here, without the trip
     through the frame loop. Checks the clock every 64 passes. Off: window.GW_FAST_SOLO = false */
  rt.pass = (th, W) => {
    if (!W) { const G = window.GW; if (G.__redraw || window.GW_FAST_SOLO === false || !G.__frameAt || !alone(th)) return true; if ((++rt.solo & 63) === 0 && performance.now() - G.__frameAt > (G.__work || 12)) return true; return false; }
    if ((++rt.solo & 63) === 0 && performance.now() - rt.start > R.WARP_MS) { R.heavy(th, rt.start); return true; } return false;
  };
  // a condition: 1 true, 0 false, 2 not ready yet
  rt.cond = (th, b) => { b.__thread = th; try { return R.cond(th, b) ? 1 : 0; } catch (e) { if (e && e === R.RETRY()) return 2; return 0; } };
  // how often a repeat block runs; null = not ready yet (28 Nov: was -1, the same as "repeat (-1)", which then never went on: bug 12)
  rt.count = (th, b) => { b.__thread = th; try { return Math.round(window.GW8.coerceNumber(window.GW8.resolveInput(th, b, 0, '0'))); } catch (e) { if (e && e === R.RETRY()) return null; console.warn('[G-Warp fast] repeat', e); return 0; } };
  // a My Block call: 0 = not ready yet, 1 = nothing to run, else the made function of its definition (its frame is on th.callStack)
  rt.call = (th, b) => { const cs = th.callStack, n = cs.length; b.__thread = th; try { R.callCustom(th, b); } catch (e) { if (e && e === R.RETRY()) return 0; console.warn('[G-Warp fast] call', e); return 1; } if (cs.length <= n) return 1; const f = cs[cs.length - 1]; if (f.type !== 'custom' || !f.c) return 2; return fnFor(R.kids(f.c), f.c) || 2; };
  // frames the old way put on the stack (loop blocks of extensions, ...) are run the old way until they are gone. true = pause now
  rt.drain = (th, floor) => th.__gwLoop(rt.start, performance.now(), floor) !== 0;

  /* ---------- values and variable blocks as real code ----------
     A round block in a slot is kept as a small tree (the slot's data note). When every piece of the tree is one of the plain kinds
     below, the tree becomes one JavaScript expression that uses the very same helpers as the old evaluator (GW9.fastK), so the
     answers are the same. Anything else (an extension's reporter, a sensing block, ...) stays with the old evaluator.
     A made piece is only used while the slot still holds the same tree (checked once after every change of the code area). */
  rt.chk = K => { if (K.dead) return false; for (const [el, raw, b] of K.checks) if (!b.isConnected || el.getAttribute('data-expr') !== raw) { K.dead = true; stats.wentStale++; return false; } K.ep = GW.__wsEpoch; return true; };
  rt.nm = sel => (window.GW_MENU_CACHE === false ? sel.value : GW.__menuValue(sel)) || 'my variable';
  /* Typing in the code area (input / change events) moves GW.__typeEp; made code with typed values then goes back to the normal path
     (which reads the typed box) until it is made again. */
  if (!window.__gwTypeEpOn) { window.__gwTypeEpOn = 1; window.GW.__typeEp = 0; ['input', 'change'].forEach(ev => addEventListener(ev, e => { if (e.target && e.target.closest && e.target.closest('#workspaceCanvas')) window.GW.__typeEp++; }, true)); }
  window.GW_FAST_RT = rt;
  /* where a variable lives, remembered per thread: valid while the thread's top frame, the sprite, the code-area epoch and the variable set stay the same */
  rt.vh = (th, nm) => { const G9 = window.GW9; if (!G9.varHome) return null; const cs = th.callStack, top = cs.length ? cs[cs.length - 1] : null, sp = window.GW.__ctxSprite, ep = window.GW.__wsEpoch, vs = window.Engine.variables;
    let m = th.__gwVH; if (!m || m.top !== top || m.sp !== sp || m.ep !== ep || m.vs !== vs || m.n !== cs.length) m = th.__gwVH = { top, sp, ep, vs, n: cs.length, o: Object.create(null) };
    let o = m.o[nm]; if (o === undefined) { o = G9.varHome(th, nm); if (o && !(nm in o)) return o; m.o[nm] = o; } return o; };
  // where a list lives: the running sprite's own lists when it has one with this name, else the shared ones (the same order as Engine.lists)
  rt.lh = (th, nm) => { const VS = window.GW_VARS; if (!VS || !VS.globalLists) return null; const E = window.Engine, sp = window.GW.__ctxSprite || E.sprites?.[E.activeSpriteIndex] || null, l = sp ? sp.localLists : null; return l && hasOwn.call(l, nm) ? l : VS.globalLists(); };
  // where a My Block input lives: the nearest My Block frame that has it (the same search as the old "parameter" reporter), or null
  rt.ph = (th, nm) => { const cs = th && th.callStack; if (cs) for (let i = cs.length - 1; i >= 0; i--) { const f = cs[i]; if (f && f.type === 'custom' && f.locals && hasOwn.call(f.locals, nm)) return f.locals; } return null; };
  const LG = (h, nm) => (h !== null ? (h[nm] || (h[nm] = [])) : GW.list(nm));
  // set / change when the holder was not found (variables are not the plain store): the old way
  rt.setV = (th, b, nm, x) => { th.__gwLast = b; const o = rt.vh(th, nm); if (o) o[nm] = x; else window.GW9.setScopedValue(th, nm, x); rt.mv = 1; };
  rt.chgV = (th, b, nm, add) => { th.__gwLast = b; const G9 = window.GW9, N = rt.cn, o = rt.vh(th, nm); if (o) o[nm] = N(o[nm]) + add; else G9.setScopedValue(th, nm, N(G9.scopedValue(th, nm)) + add); rt.mv = 1; };
  // the number in a variable for "change by": Scratch's rule (text "Infinity" is Infinity, other text and NaN are 0)
  rt.cn = x => { if (typeof x === 'number') return x === x ? x : 0; if (window.GW_CHANGE_INF === false) return window.GW8.coerceNumber(x === undefined ? '' : x); const n = Number(x === undefined ? '' : x); return n === n ? n : 0; };
  // Scratch's true / false of a value: "", "0" and "false" (any case) are false, other text is true; 0 and NaN are false
  rt.bool = v => (typeof v === 'boolean' ? v : typeof v === 'string' ? !(v === '' || v === '0' || v.toLowerCase() === 'false') : !!v);
  // list blocks; the values are already text
  // list blocks get the list itself; the item is already text. A number position is used as it is (GW.toListIndex would turn it into text first)
  const LX = (v, len, all) => { if (typeof v === 'number') { const k = Math.floor(v); return k >= 1 && k <= len ? k : 0; } return GW.toListIndex(String(v ?? ''), len, all); };
  rt.LG = LG;
  rt.la = (th, b, a, x) => { th.__gwLast = b; a.push(x); rt.ml = 1; };
  rt.lr = (th, b, a, i, x) => { th.__gwLast = b; const k = LX(i, a.length, false); if (k) a[k - 1] = x; rt.ml = 1; };
  rt.ld = (th, b, a, i) => { th.__gwLast = b; const k = LX(i, a.length, true); if (k === 'ALL') a.length = 0; else if (k) a.splice(k - 1, 1); rt.ml = 1; };
  rt.li = (th, b, a, x, i) => { th.__gwLast = b; const k = LX(i, a.length + 1, false); if (k && k <= 200000) a.splice(k - 1, 0, x); rt.ml = 1; };
  // list positions for "item (i) of": a number is used as it is; only the exact words last / random / any are special (bug 19: "LAST" is not)
  rt.idx = (v, len) => { if (typeof v === 'number') { const i = Math.floor(v); return i >= 1 && i <= len ? i : 0; } return window.GW9.fastK.listIndex(v, len); };
  /* step 2: the inputs of a block run by the go-between, worked out by the made code instead of syncProxies (same writes, same "literal" marks) */
  /* the hidden helper box of a FILLED slot keeps its worked-out answer in JavaScript, not in the page (writing an input's text is slow).
     Only while its slot holds a reporter; an empty slot's box acts exactly as before. Off: window.GW_FAST_SHADOW = false */
  const IV = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  const shadow = p => { if (p.__gwSh || window.GW_FAST_SHADOW === false) return; p.__gwSh = 1; const live = el => { const pa = el.parentNode; return !!pa && pa.nodeType === 1 && pa.hasAttribute('data-expr') && el.hasAttribute('data-slot-proxy'); };
    Object.defineProperty(p, 'value', { configurable: true, get() { return live(this) && this.__gwv !== undefined ? this.__gwv : IV.get.call(this); }, set(v) { if (live(this)) this.__gwv = String(v); else { this.__gwv = undefined; IV.set.call(this, v); } } }); };
  rt.pre = (th, b, vals) => { const parts = GW.ownParts(b).cmd, lit = new Set(); for (let k = 0; k < parts.length; k++) { const p = parts[k][1]; if (!p || vals[k] === undefined) continue; const sv = String(vals[k] ?? ''); lit.add(sv); if (!p.__gwSh) shadow(p); if (p.__gwSh) p.__gwv = sv; else if (p.__gwv !== sv || p.value !== sv) { p.__gwv = sv; p.value = sv; } } th.__gwSynced = b; th.__gwLit = lit; };
  rt.fv = (th, b, t) => { b.__thread = th; try { return GW.__fastVar(th, b, t) ? 1 : 2; } catch (e) { if (e && e === R.RETRY()) return 0; console.warn('[G-Warp fast]', t, e); return 1; } };
  rt.fl = (th, b, t) => { b.__thread = th; try { return GW.__fastList(th, b, t) ? 1 : 2; } catch (e) { if (e && e === R.RETRY()) return 0; console.warn('[G-Warp fast]', t, e); return 1; } };
  const PURE = { literal: 1, get_var: 1, op_add: 1, op_sub: 1, op_mul: 1, op_div: 1, op_mod: 1, op_gt: 1, op_lt: 1, op_eq: 1, op_and: 1, op_or: 1, op_not: 1, op_join: 1, op_round: 1, list_item: 1, list_length: 1, op_mathop: 1, parameter: 1, op_length: 1, op_letter: 1, timer: 1 };
  const S = v => JSON.stringify(v);
  // a number as JavaScript text (negative numbers in brackets, so "a - -1" stays right)
  const NL = n => (Object.is(n, -0) ? '(-0)' : n === Infinity ? 'Infinity' : n === -Infinity ? '(-Infinity)' : n !== n ? 'NaN' : n < 0 ? '(' + String(n) + ')' : String(n));
  const numOf = v => { const x = Number(v); return x !== x ? 0 : x; };          // the same rule as GW9.fastK.num
  /* the made code's names for where variables, lists and My Block inputs live (set while a script is being written) */
  let REF = null;
  /* a value: { c: JavaScript text, t: kind, k: the value when it is a typed constant }. Kinds: 'n' a number that is never NaN,
     'N' a number that may be NaN, 's' text, 'b' true / false, 'a' anything. null = this tree cannot be made into code. */
  const V = (c, t, k) => ({ c, t, k });
  const N_ = e => (e.k !== undefined ? NL(numOf(e.k)) : e.t === 'n' ? e.c : e.t === 'N' ? `nz(${e.c})` : e.t === 'b' ? `(+${e.c})` : `num(${e.c})`);
  const S_ = e => (e.k !== undefined ? S(String(e.k)) : e.t === 's' ? e.c : `String(${e.c})`);
  const B_ = e => (e.t === 'b' ? e.c : window.GW_BOOL_CAST === false ? `(!!${e.c})` : e.k !== undefined ? String(rt.bool(e.k)) : `bool(${e.c})`);
  // a typed number for a compare: the number, or undefined when the text is not a plain number (then the full Scratch compare is used)
  const KN = e => { if (e.k === undefined) return undefined; const s = String(e.k); if (s.trim() === '') return undefined; const x = Number(s); return x !== x ? undefined : x; };
  function ex(nd) {
    if (!nd) return V('""', 's', '');
    const G9 = window.GW9, t = nd.type; if (!PURE[t] || !G9.fastFN0 || G9.fastFN[t] !== G9.fastFN0[t]) { stats.notPure[t] = (stats.notPure[t] || 0) + 1; return null; }
    const a = i => ex(nd.args && nd.args[i]);
    const two = f => { const x = a(0), y = a(1); return x === null || y === null ? null : f(x, y); }, one = f => { const x = a(0); return x === null ? null : f(x); };
    const cmp = (x, y, op) => { // op: '>' '<' '==='
      if (x.t === 'n' && y.t === 'n') return V(`(${x.c}${op}${y.c})`, 'b');
      const kx = KN(x), ky = KN(y);
      if (ky !== undefined && kx === undefined) return x.t === 'n' ? V(`(${x.c}${op}${NL(ky)})`, 'b') : V(`${op === '>' ? 'gtc' : op === '<' ? 'ltc' : 'eqc'}(${x.c},${NL(ky)})`, 'b');
      if (kx !== undefined && ky === undefined) return y.t === 'n' ? V(`(${NL(kx)}${op}${y.c})`, 'b') : V(`${op === '>' ? 'ltc' : op === '<' ? 'gtc' : 'eqc'}(${y.c},${NL(kx)})`, 'b');
      return V(`(cmp(${x.c},${y.c})${op === '===' ? '===' : op}0)`, 'b');
    };
    switch (t) {
      case 'literal': { const v = nd.value ?? ''; return typeof v === 'number' ? V(NL(v), v === v ? 'n' : 'N', v) : V(S(v), 's', v); }
      case 'get_var': { const n = nd.name || 'my variable'; return V(REF ? REF.rd(n) : `vg(th,${S(n)})`, 'a'); }
      case 'parameter': { const n = nd.name || 'arg1'; return V(REF ? `pr(${REF.p(n)},${S(n)})` : `F.parameter(th,${S({ name: n })})`, 'a'); }
      case 'op_add': return two((x, y) => V(`(${N_(x)}+${N_(y)})`, 'N'));
      case 'op_sub': return two((x, y) => V(`(${N_(x)}-${N_(y)})`, 'N'));
      case 'op_mul': return two((x, y) => V(`(${N_(x)}*${N_(y)})`, 'N'));
      case 'op_div': return two((x, y) => V(`(${N_(x)}/${N_(y)})`, 'N'));
      case 'op_mod': return two((x, y) => V(`mod(${N_(x)},${N_(y)})`, 'N'));
      case 'op_gt': return two((x, y) => cmp(x, y, '>'));
      case 'op_lt': return two((x, y) => cmp(x, y, '<'));
      case 'op_eq': return two((x, y) => cmp(x, y, '==='));
      case 'op_and': return two((x, y) => V(`(${B_(x)}&&${B_(y)})`, 'b'));
      case 'op_or': return two((x, y) => V(`(${B_(x)}||${B_(y)})`, 'b'));
      case 'op_not': return one(x => V(`(!${B_(x)})`, 'b'));
      case 'op_join': return two((x, y) => V(`(${S_(x)}+${S_(y)})`, 's'));
      case 'op_round': return one(x => V(`Math.round(${N_(x)})`, 'n'));
      case 'op_mathop': return one(x => { const F1 = { sin: ['R10(Math.sin(N0(X)*DG))', 'N'], cos: ['R10(Math.cos(N0(X)*DG))', 'N'], abs: ['Math.abs(N0(X))', 'n'], floor: ['Math.floor(N0(X))', 'n'], ceiling: ['Math.ceil(N0(X))', 'n'], sqrt: ['Math.sqrt(N0(X))', 'N'] }[nd.op]; return F1 && window.GW_FAST_MATHOP !== false ? V(F1[0].replace('X', () => x.c), F1[1]) : V(`mathop(${x.c},${S(nd.op)})`, 'a'); });
      case 'op_length': return one(x => V(`${S_(x)}.length`, 'n'));
      case 'op_letter': return two((x, y) => V(`letter(${x.c},${y.c})`, 's'));
      case 'list_length': return V(`${REF ? REF.la(nd.name) : `LA(null,${S(nd.name)})`}.length`, 'n');
      case 'list_item': { const i = ex(nd.index); return i === null ? null : V(`item(${REF ? REF.la(nd.name) : `LA(null,${S(nd.name)})`},${i.c})`, 'a'); }
      case 'timer': return V('tmr()', 'n');
    }
    return null;
  }
  // the old interface (tests and older callers): JavaScript text of a value, or null
  function expr(nd, bool) { if (!nd) return bool ? 'false' : '""'; const e = ex(nd); return e === null ? null : bool ? B_(e) : e.c; }
  const PRE = 'const G=window.GW,G9=window.GW9,ENG=window.Engine,F=G9.fastFN0,{num,cmp,mathop,nf}=G9.fastK,FR=window.GW_FAST_RT,vh=FR.vh,lh=FR.lh,ph=FR.ph,bool=FR.bool,idx=FR.idx,EMPTY=[];' +
    'const mod=(a,b)=>{let r=a%b;if(r/b<0)r+=b;return r;},item=(a,v)=>{const i=idx(v,a.length);return i?(a[i-1]??""):"";},nz=x=>x===x?x:0,' +
    'LA=(h,n)=>(h!==null?h[n]:ENG.lists?.[n])||EMPTY,LG=FR.LG,pr=(h,n)=>h!==null?h[n]:0,tmr=()=>(performance.now()-(ENG.timerStarted||performance.now()))/1000,' +
    'gtc=(x,c)=>typeof x==="number"&&x===x?x>c:cmp(x,c)>0,ltc=(x,c)=>typeof x==="number"&&x===x?x<c:cmp(x,c)<0,eqc=(x,c)=>typeof x==="number"&&x===x?x===c:cmp(x,c)===0,' +
    'DG=Math.PI/180,R10=r=>Number.isFinite(r)?Math.round(r*1e10)/1e10:r,N0=x=>Number(x)||0,rd=(o,th,n)=>{if(o){const v=o[n];if(v!==undefined)return v;}return vg(th,n);},vg=(th,n)=>{const o=vh(th,n);if(!o)return G9.scopedValue(th,n);const v=o[n];return v===undefined?G9.scopedValue(th,n):v;},' +
    'letter=(x,y)=>{const i=(nf(x)||0)-1,st=String(y);return i<0||i>=st.length?"":st.charAt(i);};';

  /* ---------- the writer: blocks -> JavaScript text ---------- */
  /* 28 Nov (stage 2.3, speed): variables are kept in the made function's own JavaScript locals between "sync points" and written back
     to their real place before anything else can look at them: before every pause, My Block call, go-between block, old-way value,
     and at the end. Other scripts, the monitors, the editor and the old block code only run at those points, so they always see the
     right values. A variable that is also the name of a My Block input in the same place is not kept (both reach the same box).
     At most 30 per place. Off: window.GW_FAST_CACHE = false */
  function write(blocks) {
    const E = [], K = { ep: GW.__wsEpoch, dead: false, checks: [] }; const ref = b => { E.push(b); return 'E[' + (E.length - 1) + ']'; };
    const TE = window.GW.__typeEp, SB3 = window.GW.__sb3Project === true;
    const slotEx = (b, slot) => { if (!slot || window.GW_FAST_VALUES === false) return null; const raw = slot.getAttribute('data-expr'); if (!raw) return null; let x = null; try { x = ex(window.GW9.slotNode(slot)); } catch (e) { x = null; } if (x === null) return null; K.checks.push([slot, raw, b]); stats.madeValues++; return x; };
    const FLc = 'FL();';
    const Y = '{FL();yield;RS();}';                                        // write back, pause, then look again at what may have changed
    const RET = '{FL();return;}';
    const TICK = `if(++rt.ops>rt.nx&&rt.tick(th,W))${Y}`;
    const PASS = `if(th.finished)${RET}if(rt.pass(th,W))${Y}`;
    const condSrc = b => { const sl = GW.ownParts(b).bool, e = ref(b); const x = sl && !b.getAttribute('data-condition') ? slotEx(b, sl) : null; return x === null ? `(FL(),rt.cond(th,${e}))` : `(ok?(${B_(x)}?1:0):(FL(),rt.cond(th,${e})))`; };
    const COND = (v, src) => `for(;;){${v}=${src};if(${v}!==2)break;${Y}}`;
    let uid = 0;
    const VN = new Map(), LN = new Map(), PN = new Map();
    let CA = null;                                                         // name -> bit of the variables kept in locals (null: none)
    const name = (m, p) => n => { if (!m.has(n)) m.set(n, p + m.size); return m.get(n); };
    const vN = name(VN, 'V'), lN = name(LN, 'L'), lbit = k => { const i = +k.slice(1); return window.GW_FAST_CACHE === false || i >= 30 ? 0 : 1 << i; };
    REF = window.GW_FAST_VREF === false ? null : { v: vN, l: lN, p: name(PN, 'P'),
      rd: n => { const k = vN(n), q = S(n), B = CA && CA.get(n); if (!B) return `rd(${k},th,${q})`; const x = 'X' + k.slice(1); return `(cm&${B}?${x}:(${x}=rd(${k},th,${q}),cm|=${k}!==null?${B}:0,${x}))`; },
      // a list read (may be the shared empty list) and a list to change (made when missing); both kept in a local until the next sync point
      la: n => { const k = lN(n), q = S(n), B = lbit(k); return B ? `(lm&${B}?A${k.slice(1)}:(A${k.slice(1)}=LA(${k},${q}),lm|=${B},A${k.slice(1)}))` : `LA(${k},${q})`; },
      lw: n => { const k = lN(n), q = S(n), B = lbit(k); return B ? `(lm&${B}&&A${k.slice(1)}!==EMPTY?A${k.slice(1)}:(A${k.slice(1)}=LG(${k},${q}),lm|=${B},A${k.slice(1)}))` : `LG(${k},${q})`; } };
    const seq = list => list.map(stmt).join('\n');
    const body = c => seq(c ? R.kids(c) : []);
    function stmt(b) {
      const t = b.dataset.type || '', v = 'v' + (uid++);
      switch (t) {
        case 'define_custom': return TICK;
        case 'forever': return `${TICK}for(;;){${body(R.thenBody(b))}\n${PASS}}`;
        case 'repeat': return `let ${v};for(;;){${v}=(FL(),rt.count(th,${ref(b)}));if(${v}!==null)break;${Y}}${TICK}if(${v}>0)for(;;){${body(R.thenBody(b))}\nif(--${v}<=0){if(window.GW_REPEAT_LAST_YIELD!==false){${PASS}}break;}${PASS}}`;
        case 'repeat_until': { const c = condSrc(b); return window.GW_UNTIL_AFTER_YIELD === false ? `let ${v};${COND(v, c)}${TICK}if(!${v})for(;;){${body(R.thenBody(b))}\n${COND(v, c)}if(${v})break;${PASS}}`
          : `let ${v};${COND(v, c)}${TICK}if(!${v})for(;;){${body(R.thenBody(b))}\n${PASS}${COND(v, c)}if(${v})break;}`; }
        case 'if': return `let ${v};${COND(v, condSrc(b))}${TICK}if(${v}){${body(R.thenBody(b))}}`;
        case 'if_else': return `let ${v};${COND(v, condSrc(b))}${TICK}if(${v}){${body(R.thenBody(b))}}else{${body(R.elseBody(b))}}`;
        case 'call_custom': return `let ${v},${v}d=th.callStack.length;${FLc}for(;;){${v}=rt.call(th,${ref(b)});if(${v}!==0)break;${Y}}${TICK}` +
          `if(${v}===2){while(rt.drain(th,${v}d))${Y}if(th.finished)${RET}RS();}else if(${v}!==1){yield*${v}(th,rt);if(th.finished)${RET}if(th.callStack.length>${v}d)th.callStack.length=${v}d;else if(th.callStack.length<${v}d)${RET}RS();}`; // RS after the My Block's frame is gone (it decides 'run without screen refresh')
      }
      // every other block: the go-between
      const e = ref(b);
      let preSrc = '';
      if (window.GW_FAST_PRE !== false && GW.ownParts && !b.dataset.gw9MenuExpr) { const parts = GW.ownParts(b).cmd; if (parts.length && parts.some(([sl, p]) => p && sl && sl.getAttribute('data-expr'))) { const xs = parts.map(([sl, p]) => { if (!p) return 'undefined'; if (!(sl && sl.getAttribute('data-expr'))) return 'undefined'; const x = slotEx(b, sl); return x === null ? null : x.c; }); if (xs.every(x => x !== null)) preSrc = `if(ok)rt.pre(th,${e},[${xs.join(',')}]);`; } }
      const old = `{const d=th.callStack.length;${preSrc}${FLc}while(!rt.run(th,${e}))${Y}okT=okT&&G.__typeEp===${TE};if(th.finished)${RET}` +
        `if(th.callStack.length>d){while(rt.drain(th,d))${Y}if(th.finished)${RET}RS();}else if(th.callStack.length<d)${RET}` +
        (t === 'wait' ? `${Y}}` : `if((th.waitUntil||th.waitCondition||th.waitBroadcast||th.motionTween)&&rt.waiting(th))${Y}${TICK}}`);
      const isVar = t === 'set_var' || t === 'change_var', isList = t === 'list_add' || t === 'list_replace' || t === 'list_delete' || t === 'list_insert';
      const slow = isVar && GW.__fastVar ? `{let r;${FLc}while((r=rt.fv(th,${e},${S(t)}))===0)${Y}if(r===1){${TICK}}else${old}}`
        : isList && GW.__fastList ? `{let r;${FLc}while((r=rt.fl(th,${e},${S(t)}))===0)${Y}if(r===1){${TICK}}else${old}}` : old;
      if ((isVar || isList) && window.GW_FAST_ARGS !== false && !b.dataset.gw9MenuExpr && (isVar ? GW.__fastVar && GW.__menuValue : GW.__fastList)) {
        const sel = b.querySelector('.block-select'), parts = GW.ownParts ? GW.ownParts(b).cmd : null;
        const n = t === 'list_replace' || t === 'list_insert' ? 2 : 1;
        let vals = null;
        if (sel && parts && parts.length === n) {
          vals = parts.map(([slot, inp]) => { if (slot && slot.getAttribute('data-expr')) return slotEx(b, slot); const el = inp || (slot && slot.querySelector('.block-input')); if (!el) return null; const st = String(el.value ?? ''); return isVar ? null : V(S(st), 's', st); });
          if (!vals.every(x => x !== null)) vals = null;
        }
        // a typed value in set / change: the same rules as the old fast path (GW.__fastVar), worked out once
        if (!vals && isVar && sel && window.GW_FAST_TYPED !== false) {
          const slot = [...b.querySelectorAll('.gw-input-slot[data-slot-index="0"]')].find(el => el.closest('.scratch-block') === b) || null;
          const inp = slot ? (!slot.getAttribute('data-expr') ? slot.querySelector('.block-input') : null) : ([...b.querySelectorAll('.block-input')].find(el => el.closest('.scratch-block') === b) || null);
          if (inp && slot === b.querySelector('.gw-input-slot[data-slot-index="0"]')) {
            const st = String(inp.value ?? '').trim(), x = Number(st), GV = window.Engine && window.Engine.variables;
            if (st !== '' && Number.isFinite(x) && !(GV && hasOwn.call(GV, st))) vals = [t === 'set_var' ? V(S(st), 's', st) : V(NL(x), 'n', x)];
            else if (SB3 && t === 'change_var' && window.GW_CHANGE_INF !== false) vals = [V(NL(numOf(st)), 'n', numOf(st))];
          }
        }
        if (vals) {
          stats.madeBlocks++; const nm = isVar ? rt.nm(sel) : ((window.GW_MENU_CACHE === false || !GW.__menuValue) ? sel.value : GW.__menuValue(sel)) || '', q = S(nm);
          let call;
          if (isVar && REF) {
            const k = REF.v(nm), B = CA && CA.get(nm), x = 'X' + k.slice(1);
            const val = t === 'set_var' ? vals[0].c : `rt.cn(${REF.rd(nm)})+${N_(vals[0])}`;
            call = B ? `th.__gwLast=${e};if(${k}!==null){${x}=${val};cm|=${B};dm|=${B};}else ` : `th.__gwLast=${e};if(${k}!==null){${k}[${q}]=${val};rt.mv=1;}else `;
            call += t === 'set_var' ? `rt.setV(th,${e},${q},${vals[0].c});` : `rt.chgV(th,${e},${q},${N_(vals[0])});`;
          } else if (isVar) call = t === 'set_var' ? `rt.setV(th,${e},${q},${vals[0].c});` : `rt.chgV(th,${e},${q},${N_(vals[0])});`;
          else { const a = REF ? REF.lw(nm) : `LG(null,${q})`, ix = x => (x.k !== undefined ? S_(x) : x.c);
            call = t === 'list_add' ? `rt.la(th,${e},${a},${S_(vals[0])});` : t === 'list_replace' ? `rt.lr(th,${e},${a},${ix(vals[0])},${S_(vals[1])});`
              : t === 'list_delete' ? `rt.ld(th,${e},${a},${ix(vals[0])});` : `rt.li(th,${e},${a},${S_(vals[0])},${ix(vals[1])});`; }
          return `if(okT){${call}${TICK}}else${slow}`;
        }
      }
      return slow;
    }
    // pass 1 finds the names; pass 2 writes the code with the variables that may be kept in locals
    const st0 = { ...stats, notPure: { ...stats.notPure } };
    let code = seq(blocks);
    if (REF && VN.size && window.GW_FAST_CACHE !== false) {
      CA = new Map(); for (const n of VN.keys()) if (!PN.has(n) && CA.size < 30) CA.set(n, 1 << CA.size);
      if (CA.size) { E.length = 0; K.checks.length = 0; uid = 0; VN.clear(); LN.clear(); PN.clear(); Object.assign(stats, st0); code = seq(blocks); } else CA = null;
    }
    const refs = REF; REF = null;
    const vs = [...VN.keys()], ls = [...LN.keys()], ps = [...PN.keys()], cv = CA ? [...CA.keys()] : [];
    const decl = ['ok=false', 'okT=false', 'W=false', 'e0=-1', 's0=null', 'cm=0', 'dm=0', 'lm=0', ...ls.map(n => 'A' + LN.get(n).slice(1) + '=null'), ...vs.map(n => VN.get(n) + '=null'), ...cv.map(n => 'X' + VN.get(n).slice(1) + '=0'), ...ls.map(n => LN.get(n) + '=null'), ...ps.map(n => PN.get(n) + '=null')].join(',');
    const look = [...vs.map(n => `${VN.get(n)}=vh(th,${S(n)})`), ...ls.map(n => `${LN.get(n)}=lh(th,${S(n)})`), ...ps.map(n => `${PN.get(n)}=ph(th,${S(n)})`)].join(';');
    const flush = cv.map(n => `if(dm&${CA.get(n)})${VN.get(n)}[${S(n)}]=X${VN.get(n).slice(1)};`).join('');
    const head = `let ${decl};const FL=()=>{${flush ? `if(dm!==0){rt.mv=1;${flush}dm=0;}` : ''}cm=0;lm=0;};const RS=()=>{const ep=G.__wsEpoch;ok=K.ep===ep||rt.chk(K);okT=ok&&G.__typeEp===${TE};W=rt.w(th);rt.nx=rt.ops;` +
      (refs && look ? `if(e0!==ep||s0!==G.__ctxSprite){e0=ep;s0=G.__ctxSprite;${look};}` : '') + '};RS();\n';
    const src = '"use strict";' + PRE + 'return function*(th,rt){\n' + head + code + '\nFL();}';
    return new Function('E', 'K', src)(E, K);
  }
  // one made function per place (a script's blocks, or the inside of a My Block definition), made again after the code area changed
  const made = new WeakMap();
  function fnFor(blocks, key) {
    if (!blocks.length) return null; const ep = GW.__wsEpoch, k = key || blocks[0]; const m = made.get(k);
    if (m && m.ep === ep && m.n === blocks.length && m.first === blocks[0] && m.te === GW.__typeEp) return m.fn;
    let fn = null; try { fn = write(blocks); stats.compiled++; } catch (e) { stats.lastError = String(e && e.message || e); console.warn('[G-Warp fast] could not make code, the old way is used', e); }
    made.set(k, { ep, te: GW.__typeEp, n: blocks.length, first: blocks[0], fn }); return fn;
  }

  /* ---------- start and run ---------- */
  function start(th) {
    if (!on()) return false; R = R || GW.__runner; if (!R) return false;
    if (window.GW8 && window.GW8.__bpAny) return false;                 // a breakpoint in the code: the old way (it can stop on a block)
    const bl = Array.from(th.blocks || []); if (!bl.length) return false;
    const c = bl[0].parentElement; if (!c || !bl.every(b => b.parentElement === c)) { stats.fellBack++; return false; }
    const fn = fnFor(bl); if (!fn) { stats.fellBack++; return false; }
    th.callStack = []; th.__gen = fn(th, rt); stats.started++; return true;
  }
  function drive(th, start) {
    const o = rt.ops, nx = rt.nx, s = rt.start; rt.ops = 0; rt.nx = 50; rt.start = start; let r;
    try { r = th.__gen.next(); } catch (e) { console.warn('[G-Warp fast] script stopped by an error', e); stats.lastError = String(e && e.message || e); th.finished = true; r = null; }
    rt.ops = o; rt.nx = nx; rt.start = s;
    if (rt.mv) { rt.mv = 0; GW.refreshVariableMonitors?.(); } if (rt.ml) { rt.ml = 0; GW.refreshListMonitors?.(); }
    if (r && r.done) th.finished = true;
  }
  window.GW_FAST = { version: '2.3', start, drive, stats, on, expr };
})();
