/* gw-svg360.js - SVG 360: turn a vector costume in 3D (X / Y / Z) and keep it a 2D SVG.
   Claude, 23 Nov 2026 (owner: "the goal is SVG 360 rotation with 100% accuracy ... use Sparky as the default").

   How it works (exact math, no guessing):
   - Every top-level shape or group of the costume is one flat PART (G-Spark: leg, leg, body, arm, arm).
   - Each part gets a depth (how far in front / behind it sits) and a thickness. A flat part turned in 3D and
     seen straight on is an exact affine transform of the original drawing, so every part is written back as
     the SAME shapes with one transform="matrix(...)" - nothing is redrawn or approximated.
   - Thickness = the part's outline swept backwards (like Illustrator's 3D extrude), one solid darker colour.
   - Light: each face is brightened or darkened by how much it faces the light.
   - Parts are painted back to front for the current angle, so they really pass behind each other.
   1.1.0 (same day): "Play" shows the turn frames before making them; "How far" = all the way round, half turn, or a lean
   (a lean gets an odd number of frames so the middle one is straight); "Add turn code" puts a My Block on the sprite,
   "show <folder> at angle (angle)", plain Scratch blocks that pick the right frame for any angle; folder names never clash.
   2.0.0 (Claude, 9 Dec 2026, owner: "The 360 needs to be reworked a lot. It's still beta."):
   - clean result: no filters any more - the light is baked into the colours (fills, outlines and gradients get shaded
     copies), the sides are ONE solid silhouette per part used again with <use> (small files), no id is written twice,
     colours set by classes or a <style> sheet are read from the browser first, so every drawing shades the same way;
   - the back of a part is a plain colour by default (a real back, no mirror-writing); "Mirror of the front" is still there;
   - the parts stay joined: every drawing starts with "Auto" depths (parts that stick out of the body stay in its plane);
   - a simpler window for kids: Turn it / Make it 3D / Parts / Make, view buttons, "toward you / away" per part,
     hover a part to see it, the numbers only in "Expert numbers"; Undo / Redo (Ctrl+Z / Ctrl+Y) for every change;
   - safe: drawings over 2 MB or 6000 parts are refused with a friendly message, a frame set is never bigger than 24 MB,
     the preview draws at most once per frame through a Blob URL (no giant data: strings).
   For everyone now, marked "Preview" (owner, 9 Dec: "make them visible for everyone with a small Preview label").
   Kill switch: localStorage['gwarp-off-svg360'] = '1'.  API: window.GW_SVG360 { render, frames, angles, turnCode, layers, open }. */
(function () {
  'use strict';
  try { if (localStorage.getItem('gwarp-off-svg360') === '1') return; } catch (e) {}
  if (window.GW_SVG360) return;

  var NS = 'http://www.w3.org/2000/svg', XL = 'http://www.w3.org/1999/xlink';
  var SKIP = { defs: 1, metadata: 1, title: 1, desc: 1, style: 1, script: 1, foreignObject: 1, clipPath: 1, mask: 1, linearGradient: 1, radialGradient: 1, pattern: 1, filter: 1, symbol: 1, marker: 1 };
  var NOT_DEF = { title: 1, desc: 1, metadata: 1, script: 1, foreignObject: 1 };     /* dropped from the result */
  var PAINTED = { path: 1, rect: 1, circle: 1, ellipse: 1, polygon: 1, polyline: 1, line: 1, text: 1, tspan: 1, textPath: 1, use: 1 };
  var MAX_W = 480, MAX_H = 360;       /* bigger costumes are turned into pictures by the app, so frames stay inside */
  var LIMIT = { chars: 2000000, elements: 6000, allFrames: 24000000 };     /* 9 Dec: nothing can freeze the tab */
  var D2R = Math.PI / 180;

  /* ---------- colours ---------- */
  var NAMED = { black: [0, 0, 0], white: [255, 255, 255], red: [255, 0, 0], green: [0, 128, 0], blue: [0, 0, 255], yellow: [255, 255, 0], gray: [128, 128, 128], grey: [128, 128, 128], orange: [255, 165, 0], purple: [128, 0, 128], pink: [255, 192, 203], brown: [165, 42, 42], lime: [0, 255, 0], cyan: [0, 255, 255], magenta: [255, 0, 255], silver: [192, 192, 192], gold: [255, 215, 0], navy: [0, 0, 128], teal: [0, 128, 128], maroon: [128, 0, 0], olive: [128, 128, 0] };
  function parseColor(v) {
    v = String(v == null ? '' : v).trim().toLowerCase(); var m;
    if (!v || v === 'none' || v === 'transparent' || v === 'currentcolor' || v === 'inherit' || v.indexOf('url(') === 0) return null;
    if (v[0] === '#') {
      var h = v.slice(1); if (h.length === 3 || h.length === 4) h = h.split('').map(function (c) { return c + c; }).join('');
      if (h.length === 6 || h.length === 8) { var n = parseInt(h.slice(0, 6), 16); if (!isNaN(n)) return { r: n >> 16 & 255, g: n >> 8 & 255, b: n & 255, a: h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1 }; }
      return null;
    }
    if ((m = /^rgba?\(([^)]+)\)$/.exec(v))) { var p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat); if (p.length >= 3 && isFinite(p[0]) && isFinite(p[1]) && isFinite(p[2])) return { r: p[0], g: p[1], b: p[2], a: p.length > 3 && isFinite(p[3]) ? p[3] : 1 }; return null; }
    if (NAMED[v]) return { r: NAMED[v][0], g: NAMED[v][1], b: NAMED[v][2], a: 1 };
    return null;
  }
  function hex2(n) { n = Math.max(0, Math.min(255, Math.round(n))); return (n < 16 ? '0' : '') + n.toString(16); }
  function fmt(c) { return c.a < 1 ? 'rgba(' + Math.round(clamp(c.r, 0, 255)) + ',' + Math.round(clamp(c.g, 0, 255)) + ',' + Math.round(clamp(c.b, 0, 255)) + ',' + (Math.round(c.a * 1000) / 1000) + ')' : '#' + hex2(c.r) + hex2(c.g) + hex2(c.b); }
  function shadeColor(v, k) { var c = parseColor(v); return c ? fmt({ r: c.r * k, g: c.g * k, b: c.b * k, a: c.a }) : null; }
  function styleMap(el) { var m = {}; String(el.getAttribute('style') || '').split(';').forEach(function (d) { var i = d.indexOf(':'); if (i > 0) m[d.slice(0, i).trim().toLowerCase()] = d.slice(i + 1).trim(); }); return m; }
  function setStyleMap(el, m) { var s = Object.keys(m).filter(function (k) { return m[k] !== '' && m[k] != null; }).map(function (k) { return k + ':' + m[k]; }).join(';'); if (s) el.setAttribute('style', s); else el.removeAttribute('style'); }
  function hrefOf(el) { return String(el.getAttribute('href') || el.getAttributeNS(XL, 'href') || '').replace(/^#/, ''); }
  function setHref(el, id) { if (el.hasAttribute('href')) el.setAttribute('href', '#' + id); if (el.hasAttributeNS(XL, 'href')) el.setAttributeNS(XL, 'xlink:href', '#' + id); }
  function findId(root, id) { if (!id) return null; try { return root.querySelector('[id="' + String(id).replace(/["\\]/g, '\\$&') + '"]'); } catch (e) { return null; } }
  function all(el) { return [el].concat([].slice.call(el.getElementsByTagName('*'))); }

  /* ---------- parsing ---------- */
  function graphical(el) { return el && el.nodeType === 1 && !SKIP[el.localName] && el.getAttribute('display') !== 'none'; }
  function kids(el) { var a = []; for (var i = 0; i < el.childNodes.length; i++) if (graphical(el.childNodes[i])) a.push(el.childNodes[i]); return a; }
  /* the parts: top-level shapes; a lone wrapper group (paint editors add one) is opened, keeping its attributes */
  function findLayers(root) {
    var wrappers = [], list = kids(root);
    while (list.length === 1 && list[0].localName === 'g' && kids(list[0]).length > 1) { wrappers.push(list[0]); list = kids(list[0]); }
    if (list.length === 1 && list[0].localName === 'g' && kids(list[0]).length === 1) { wrappers.push(list[0]); list = kids(list[0]); }
    return { wrappers: wrappers, list: list };
  }
  function nameOf(el, i) {
    var n = el.getAttribute('id') || el.getAttribute('data-name') || el.getAttribute('inkscape:label') || '';
    return n ? n : el.localName + ' ' + (i + 1);
  }
  function parse(svgText) {
    var doc = new DOMParser().parseFromString(String(svgText || ''), 'image/svg+xml');
    var root = doc.documentElement;
    if (!root || root.localName !== 'svg' || doc.getElementsByTagName('parsererror').length) throw new Error('This costume is not a vector (SVG) picture.');
    return root;
  }
  /* 2.0.0: every painted shape gets the colour it really has (from a class, a <style> sheet or a parent) written on itself,
     so the colours can be shaded exactly and the result needs no style sheet to look right */
  function inlineColors(live) {
    var els = live.getElementsByTagName('*');
    for (var i = 0; i < els.length; i++) {
      var e = els[i], tag = e.localName, cs, m;
      if (PAINTED[tag]) {
        try { cs = getComputedStyle(e); } catch (x) { continue; }
        m = styleMap(e); m.fill = cs.fill; m.stroke = cs.stroke;
        if (cs.stroke && cs.stroke !== 'none' && cs.strokeWidth) m['stroke-width'] = cs.strokeWidth;
        setStyleMap(e, m); e.removeAttribute('fill'); e.removeAttribute('stroke');
      } else if (tag === 'stop') {
        try { cs = getComputedStyle(e); } catch (x) { continue; }
        m = styleMap(e); m['stop-color'] = cs.stopColor; if (cs.stopOpacity && cs.stopOpacity !== '1') m['stop-opacity'] = cs.stopOpacity;
        setStyleMap(e, m); e.removeAttribute('stop-color');
      }
    }
  }
  function paintColor(v, live) {
    var c = parseColor(v); if (c) return c;
    var m = /url\(\s*["']?#([^"')\s]+)/.exec(String(v || '')); if (!m) return null;
    var g = findId(live, m[1]);
    for (var d = 0; g && d < 4; d++) { var st = g.getElementsByTagName('stop')[0]; if (st) return parseColor(styleMap(st)['stop-color'] || st.getAttribute('stop-color')); g = findId(live, hrefOf(g)); }
    return null;
  }
  /* the colour a part mostly has: every fill votes with its area, every outline with its length x width. Used for its plain back */
  function mainColor(layerEl, live) {
    var votes = {}, best = null, bestA = -1;
    function vote(c, a) { if (!c || !(a > 0)) return; var k = fmt({ r: c.r, g: c.g, b: c.b, a: 1 }); votes[k] = (votes[k] || 0) + a; if (votes[k] > bestA) { bestA = votes[k]; best = k; } }
    all(layerEl).forEach(function (e) {
      if (!PAINTED[e.localName] || e.localName === 'tspan' || e.localName === 'textPath') return;
      var a = 0.01, len = 0; try { var bb = e.getBBox(); a = Math.max(0.01, bb.width * bb.height); len = e.getTotalLength ? e.getTotalLength() : 2 * (bb.width + bb.height); } catch (x) {}
      var m = styleMap(e), sw = parseFloat(m['stroke-width']) || 1, tg = e.localName;
      if (tg === 'circle' || tg === 'ellipse') a *= 0.785; else if (tg === 'text') a *= 0.45;    /* how much of its box a round shape / letters cover */
      vote(paintColor(m.fill, live), a); vote(paintColor(m.stroke, live), len * sw);
    });
    return best || '#7c7f9a';
  }
  /* measure every part in the root's own units (needs the browser to lay it out) */
  function measure(svgText) {
    var txt = String(svgText || '');
    if (txt.length > LIMIT.chars) throw new Error('This drawing is too big for SVG 360 (' + (Math.round(txt.length / 1e5) / 10) + ' MB, 2 MB at most). Make it simpler, or split it into a few costumes.');
    var root = parse(txt), count = root.getElementsByTagName('*').length;
    if (count > LIMIT.elements) throw new Error('This drawing has ' + count + ' pieces - SVG 360 can turn ' + LIMIT.elements + ' at most. Make it simpler first.');
    var host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-10000px;top:-10000px;width:10px;height:10px;overflow:hidden;visibility:hidden;pointer-events:none';
    var live = document.importNode(root, true);
    host.appendChild(live); document.body.appendChild(host);
    try {
      inlineColors(live);
      var L = findLayers(live), inv = live.getScreenCTM(), boxes = [], colors = [], allB = null;
      if (!inv) throw new Error('This costume could not be measured.');
      inv = inv.inverse();
      L.list.forEach(function (el) {
        var b = null;
        try {
          var bb = el.getBBox(), m = inv.multiply(el.getScreenCTM()), sw = 0;
          try { sw = parseFloat(getComputedStyle(el).strokeWidth) || 0; } catch (e) {}
          [[bb.x, bb.y], [bb.x + bb.width, bb.y], [bb.x, bb.y + bb.height], [bb.x + bb.width, bb.y + bb.height]].forEach(function (p) {
            var x = m.a * p[0] + m.c * p[1] + m.e, y = m.b * p[0] + m.d * p[1] + m.f;
            if (!b) b = { x0: x, y0: y, x1: x, y1: y }; else { b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); }
          });
          var g = Math.max(Math.abs(m.a) + Math.abs(m.c), Math.abs(m.b) + Math.abs(m.d)) * sw / 2;   /* half the line width sticks out */
          if (b) { b.x0 -= g; b.y0 -= g; b.x1 += g; b.y1 += g; }
        } catch (e) {}
        if (b && isFinite(b.x0) && b.x1 >= b.x0) { boxes.push(b); allB = allB ? { x0: Math.min(allB.x0, b.x0), y0: Math.min(allB.y0, b.y0), x1: Math.max(allB.x1, b.x1), y1: Math.max(allB.y1, b.y1) } : { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 }; }
        else boxes.push(null);
        colors.push(mainColor(el, live));
      });
      return { names: L.list.map(nameOf), boxes: boxes, all: allB, colors: colors, src: new XMLSerializer().serializeToString(live), count: count };
    } finally { host.remove(); }
  }

  /* ---------- 3D ---------- */
  function rotation(rx, ry, rz) {     /* R = Rz * Ry * Rx ; x right, y down, z toward the viewer */
    var a = rx * D2R, b = ry * D2R, c = rz * D2R, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
    var X = [[1, 0, 0], [0, ca, -sa], [0, sa, ca]], Y = [[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]], Z = [[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]];
    return mul3(Z, mul3(Y, X));
  }
  function mul3(A, B) { var r = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) for (var k = 0; k < 3; k++) r[i][j] += A[i][k] * B[k][j]; return r; }
  var LIGHT = (function () { var v = [-0.45, -0.6, 0.66], n = Math.hypot(v[0], v[1], v[2]); return [v[0] / n, v[1] / n, v[2] / n]; })();
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function fx(n) { return (Math.round(n * 1000) / 1000).toString(); }

  /* the part settings: depth spreads the parts in paint order (later = nearer); per-part settings win */
  function layerSettings(count, o) {
    var out = [], per = o.layers || [];
    for (var i = 0; i < count; i++) {
      var p = per[i] || {}, z = (i - (count - 1) / 2) * (o.depth == null ? 6 : +o.depth);
      out.push({ z: p.z != null ? +p.z : z, t: p.t != null ? +p.t : (o.thickness == null ? 6 : +o.thickness), hide: !!p.hide, tx: +p.tx || 0, ty: +p.ty || 0 });
    }
    return out;
  }

  /* one view of the costume: a list of slices {layer, matrix, depth, shade, face, facing} plus the turned bounds.
     A part can also be STOOD UP in 3D on its own (tilt X / tilt Y around its own middle): a wing drawn from above
     with tilt X 90 is edge-on from the side and fully seen after a 90 degree roll. Still one flat plate = exact. */
  function solve(meta, o) {
    var R = rotation(+o.rx || 0, +o.ry || 0, +o.rz || 0), a = meta.all;
    var cx = o.cx != null ? +o.cx : (a.x0 + a.x1) / 2, cy = o.cy != null ? +o.cy : (a.y0 + a.y1) / 2;
    var S = layerSettings(meta.boxes.length, o), light = o.light == null ? 0.6 : clamp(+o.light, 0, 1);
    var slices = [], b = null;
    meta.boxes.forEach(function (box, i) {
      var s = S[i]; if (!box || s.hide) return;
      var M = (s.tx || s.ty) ? mul3(R, rotation(s.tx, s.ty, 0)) : R;
      var lx = (box.x0 + box.x1) / 2, ly = (box.y0 + box.y1) / 2;
      var v = [lx - cx, ly - cy, s.z], Rv = [R[0][0] * v[0] + R[0][1] * v[1] + R[0][2] * v[2], R[1][0] * v[0] + R[1][1] * v[1] + R[1][2] * v[2], R[2][0] * v[0] + R[2][1] * v[1] + R[2][2] * v[2]];
      var nx = M[0][2], ny = M[1][2], nz = M[2][2], facing = nz >= 0 ? 1 : -1;
      var lit = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) * facing;
      var faceShade = clamp(1 - light * 0.35 + light * 0.55 * Math.max(0, lit), 0.35, 1.35) * (facing > 0 ? 1 : 0.86);
      var sideShade = clamp(faceShade * 0.62, 0.2, 1);
      var gap = Math.abs(nz) < 0.3 ? 1.2 : 2;               /* close to edge-on the slices sit closer so the side is one solid band */
      var t = Math.max(0, s.t), n = t > 0 ? clamp(Math.ceil(t * Math.hypot(nx, ny) / gap), 1, 24) : 0;
      /* exactly edge-on a flat part has no area and the browser would skip it (a matrix that can't be undone):
         give it the thinnest solid height (about 2 px) along the line it collapsed to, so its edge still shows */
      var L0 = M[0][0], L1 = M[1][0], L2 = M[0][1], L3 = M[1][1], det = L0 * L3 - L1 * L2, big = Math.max(Math.hypot(L0, L1), Math.hypot(L2, L3), 1e-9);
      if (Math.abs(det) < 0.04 * big) {
        var kx = -L2, ky = L0; if (Math.hypot(-L3, L1) > Math.hypot(kx, ky)) { kx = -L3; ky = L1; }
        var kn = Math.hypot(kx, ky) || 1; kx /= kn; ky /= kn;
        var wx = Math.hypot(L0, L1) >= Math.hypot(L2, L3) ? L0 : L2, wy = Math.hypot(L0, L1) >= Math.hypot(L2, L3) ? L1 : L3, wn = Math.hypot(wx, wy) || 1;
        var ek = Math.abs(kx) * (box.x1 - box.x0) + Math.abs(ky) * (box.y1 - box.y0) || 1;
        var px = -wy / wn, py = wx / wn, eps = Math.max(0.04 * big, 2.2 / ek);
        L0 += eps * px * kx; L2 += eps * px * ky; L1 += eps * py * kx; L3 += eps * py * ky;
      }
      function add(off, shade, face) {
        var m = [L0, L1, L2, L3, cx + Rv[0] - L0 * lx - L2 * ly + nx * off, cy + Rv[1] - L1 * lx - L3 * ly + ny * off];
        slices.push({ layer: i, m: m, depth: Rv[2] + nz * off, shade: shade, face: face, facing: facing });
        [[box.x0, box.y0], [box.x1, box.y0], [box.x0, box.y1], [box.x1, box.y1]].forEach(function (p) {
          var x = m[0] * p[0] + m[2] * p[1] + m[4], y = m[1] * p[0] + m[3] * p[1] + m[5];
          if (!b) b = { x0: x, y0: y, x1: x, y1: y }; else { b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); }
        });
      }
      /* the hidden face first, then the side slices, then the face you see */
      var near = facing * t / 2, far = -near;
      if (n > 0) { add(far, sideShade, false); for (var k = 1; k < n; k++) add(far + (near - far) * k / n, sideShade, false); }
      add(t > 0 ? near : 0, faceShade, true);
    });
    /* painter's order: far first; one part's slices stay together in their own order */
    var order = slices.map(function (s2, k) { return { s: s2, k: k }; }), layerDepth = {};
    order.forEach(function (o2) { var L = o2.s.layer; layerDepth[L] = Math.max(layerDepth[L] == null ? -1e9 : layerDepth[L], o2.s.depth); });
    order.sort(function (p, q) { var d = layerDepth[p.s.layer] - layerDepth[q.s.layer]; return Math.abs(d) > 1e-6 ? d : (p.s.layer !== q.s.layer ? p.s.layer - q.s.layer : p.k - q.k); });
    return { slices: order.map(function (x) { return x.s; }), bounds: b, cx: cx, cy: cy };
  }

  /* ---------- writing the SVG ---------- */
  function write(meta, sol, box, o) {
    o = o || {};
    var root = parse(meta.src), L = findLayers(root), ser = new XMLSerializer(), defsEls = [], byId = {}, extra = [], shaded = {}, faces = {}, sils = {}, nSil = 0, silBody = {};
    /* keep every gradient, clip-path, pattern, <style> ... the drawing has - once */
    (function collect(el) { for (var i = 0; i < el.childNodes.length; i++) { var c = el.childNodes[i]; if (c.nodeType !== 1) continue; if (SKIP[c.localName]) { if (!NOT_DEF[c.localName]) defsEls.push(c); } else if (!PAINTED[c.localName] && c.localName !== 'image') collect(c); } })(root);
    defsEls.forEach(function (d) { all(d).forEach(function (e) { var id = e.getAttribute('id'); if (id && !byId[id]) byId[id] = e; }); });
    var kBox = Math.min(1, MAX_W / box.w, MAX_H / box.h);
    function clean(el) { var c = el.cloneNode(true); [].slice.call(c.getElementsByTagName('*')).forEach(function (e) { if (SKIP[e.localName] && e.parentNode) e.parentNode.removeChild(e); }); return c; }
    function shadeRef(id, k) {      /* a shaded copy of a gradient (its stops shaded), made once per light level */
      var key = id + '|' + k; if (shaded[key]) return shaded[key];
      var src = byId[id]; if (!src || !/Gradient$/.test(src.localName)) return id;
      var nid = id + '-gw' + Math.round(k * 100); shaded[key] = nid;
      var c = src.cloneNode(true); c.setAttribute('id', nid);
      all(c).forEach(function (e) { if (e !== c) e.removeAttribute('id'); shadeEl(e, k); });
      var h = hrefOf(c); if (h) setHref(c, shadeRef(h, k));
      extra.push(ser.serializeToString(c)); return nid;
    }
    function shadeVal(v, k) { var m = /^url\(\s*["']?#([^"')\s]+)["']?\s*\)$/.exec(String(v).trim()); if (m) return 'url(#' + shadeRef(m[1], k) + ')'; return shadeColor(v, k) || v; }
    function shadeEl(e, k) {
      ['fill', 'stroke', 'stop-color', 'flood-color'].forEach(function (a) { var v = e.getAttribute(a); if (v != null) { var nv = shadeVal(v, k); if (nv !== v) e.setAttribute(a, nv); } });
      var m = styleMap(e), ch = false;
      ['fill', 'stroke', 'stop-color', 'flood-color'].forEach(function (a) { if (m[a] != null) { var nv = shadeVal(m[a], k); if (nv !== m[a]) { m[a] = nv; ch = true; } } });
      if (ch) setStyleMap(e, m);
    }
    function wrapOpen() { return L.wrappers.map(function (w) { var a = []; for (var i = 0; i < w.attributes.length; i++) { var at = w.attributes[i]; if (at.name !== 'id') a.push(at.name + '="' + at.value.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"'); } return '<g ' + a.join(' ') + '>'; }).join(''); }
    function wrapClose() { return L.wrappers.map(function () { return '</g>'; }).join(''); }
    function label(s) { return (meta.names[s.layer] || ('part ' + (s.layer + 1))).replace(/[<>&"]/g, ''); }
    function face(li, k) {          /* the part itself, its colours shaded (ids kept: every part's face is written once) */
      var key = li + '|' + k; if (faces[key] != null) return faces[key];
      var c = clean(L.list[li]); if (Math.abs(k - 1) > 0.004) all(c).forEach(function (e) { shadeEl(e, k); });
      return (faces[key] = wrapOpen() + ser.serializeToString(c) + wrapClose());
    }
    function flat(v, k) { var c = parseColor(v); if (!c) { var m = /url\(\s*["']?#([^"')\s]+)/.exec(String(v || '')), g = m && byId[m[1]]; for (var d = 0; g && !c && d < 4; d++) { var st = g.getElementsByTagName('stop')[0]; if (st) c = parseColor(styleMap(st)['stop-color'] || st.getAttribute('stop-color')); else g = byId[hrefOf(g)]; } } return c ? fmt({ r: c.r * k, g: c.g * k, b: c.b * k, a: c.a }) : null; }
    /* the part with flat colours and no ids, kept in <defs>: col = one colour for everything (a plain back); col = null = every
       shape keeps its own colour, shaded by k (the sides). fat > 0: every shape gets an outline that many SCREEN pixels wide
       (vector-effect non-scaling-stroke), so the side slices melt into one solid band even where a part is seen edge-on */
    function sil(li, col, fat, k) {
      var key = li + '|' + col + '|' + fat + '|' + k; if (sils[key]) return sils[key];
      var id = 'gw360sil' + (nSil++); sils[key] = id;
      var c = clean(L.list[li]);
      all(c).forEach(function (e) {
        e.removeAttribute('id');
        if (e.localName === 'image') { e.setAttribute('opacity', '0'); return; }
        if (!PAINTED[e.localName]) return;
        var m = styleMap(e), f = m.fill != null ? m.fill : e.getAttribute('fill'), s = m.stroke != null ? m.stroke : e.getAttribute('stroke');
        var hasF = f != null && f !== 'none' && f !== 'transparent', hasS = s != null && s !== 'none' && s !== 'transparent';
        if (f == null && e.localName !== 'use' && e.localName !== 'tspan' && e.localName !== 'textPath') hasF = true;    /* SVG's default fill is black */
        if (!hasF && !hasS) return;
        var fc = col || flat(f == null ? '#000' : f, k) || '#444444', sc = col || (hasF && fat > 0 ? fc : flat(s, k)) || fc;   /* a side band is the shape's own fill colour (its outline only on the face) */
        if (hasF) m.fill = fc; if (hasS) { m.stroke = sc; m['stroke-linejoin'] = 'round'; }
        if (fat > 0 && e.localName !== 'use') {
          var w0 = hasS ? (parseFloat(m['stroke-width']) || 1) * kBox : 0;
          if (!hasS) m.stroke = fc;
          m['stroke-width'] = fx(w0 + fat); m['stroke-linejoin'] = 'round'; if (!hasS || !m['stroke-linecap']) m['stroke-linecap'] = 'round';
          e.setAttribute('vector-effect', 'non-scaling-stroke');
        }
        e.removeAttribute('fill'); e.removeAttribute('stroke'); setStyleMap(e, m);
      });
      /* Claude (9 Dec): kept as text and written out as real copies below - real Scratch drops <use> when it cleans an SVG */
      silBody[id] = wrapOpen() + ser.serializeToString(c) + wrapClose();
      return id;
    }
    var body = '', i = 0, list = sol.slices, fat = 2.4;
    while (i < list.length) {
      var s0 = list[i], op = (o.focus != null && o.focus !== s0.layer) ? ' opacity="0.2"' : '', k0 = Math.round(s0.shade * 100) / 100;
      if (s0.face) {
        var mt = ' transform="matrix(' + s0.m.map(fx).join(' ') + ')"';
        if (s0.facing < 0 && o.back !== 'mirror') body += '<g data-gw360-layer="' + label(s0) + ' (back)"' + mt + op + '>' + silBody[sil(s0.layer, shadeColor(meta.colors[s0.layer], k0) || '#555555', 0, 1)] + '</g>';
        else body += '<g data-gw360-layer="' + label(s0) + '"' + mt + op + '>' + face(s0.layer, k0) + '</g>';
        i++; continue;
      }
      var j = i, part = '', sid = sil(s0.layer, null, fat, k0);
      while (j < list.length && !list[j].face && list[j].layer === s0.layer) { part += '<g transform="matrix(' + list[j].m.map(fx).join(' ') + ')">' + silBody[sid] + '</g>'; j++; }
      body += '<g data-gw360-side="' + label(s0) + '"' + op + '>' + part + '</g>'; i = j;
    }
    var keep = [], NOT = { width: 1, height: 1, viewBox: 1, xmlns: 1, 'xmlns:xlink': 1, version: 1, x: 1, y: 1, id: 1, preserveAspectRatio: 1, class: 1, 'xml:space': 1, baseProfile: 1, style: 1, fill: 1, stroke: 1 };
    for (var a = 0; a < root.attributes.length; a++) { var at = root.attributes[a]; if (!NOT[at.name] && at.name.indexOf('xmlns') !== 0 && at.name.indexOf('on') !== 0 && at.name.indexOf('data-') !== 0) keep.push(at.name + '="' + at.value.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"'); }
    if (keep.length) body = '<g ' + keep.join(' ') + '>' + body + '</g>';   /* line caps / opacity set on the drawing itself (its colours are on every shape now) */
    /* the picture starts at 0,0 and 1 unit = 1 pixel, so Scratch and G-Warp read its size and turning point the same way */
    var w = box.w, h = box.h, W = w * kBox, H = h * kBox;
    return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + fx(W) + '" height="' + fx(H) + '" viewBox="0 0 ' + fx(W) + ' ' + fx(H) + '" data-gw360-box="' + fx(box.x) + ' ' + fx(box.y) + ' ' + fx(w) + ' ' + fx(h) + '">'
      + '<!-- made with G-Warp SVG 360 -->' + (extra.length ? '<defs>' + extra.join('') + '</defs>' : '') + defsEls.map(function (d) { return ser.serializeToString(d); }).join('')
      + '<g transform="matrix(' + fx(kBox) + ' 0 0 ' + fx(kBox) + ' ' + fx(-box.x * kBox) + ' ' + fx(-box.y * kBox) + ')">' + body + '</g></svg>';
  }
  /* a box around the turning point, big enough for the turned bounds (so frames line up: centre = turning point) */
  function centredBox(cx, cy, bounds, pad) {
    var hw = Math.max(cx - bounds.x0, bounds.x1 - cx, 1) + pad, hh = Math.max(cy - bounds.y0, bounds.y1 - cy, 1) + pad;
    return { x: cx - hw, y: cy - hh, w: 2 * hw, h: 2 * hh };
  }
  function prep(svgText) { var meta = measure(svgText); if (!meta.all || !meta.boxes.some(Boolean)) throw new Error('Nothing to turn: this costume has no visible shapes.'); return meta; }

  /* render one view.  o: { rx, ry, rz (degrees), depth, thickness, light 0..1, back: 'plain'|'mirror', layers: [{z, t, hide, tx, ty}], focus } */
  function render(svgText, o) {
    o = o || {}; var meta = o.meta || prep(svgText), sol = solve(meta, o);
    var pad = 2 + 0.02 * Math.max(meta.all.x1 - meta.all.x0, meta.all.y1 - meta.all.y0);
    return write(meta, sol, centredBox(sol.cx, sol.cy, sol.bounds, pad), o);
  }
  /* n frames turning round one axis ('x' | 'y' | 'z'), same canvas for every frame.
     range: null = all the way round (360 / n apart); [from, to] = from..to degrees, first and last frame included */
  function angles(n, range) { var a = []; for (var i = 0; i < n; i++) a.push(range ? range[0] + (range[1] - range[0]) * i / (n - 1) : 360 * i / n); return a; }
  function frames(svgText, o, axis, n, range) {
    o = o || {}; n = clamp(Math.round(+n || 16), 2, 72); axis = String(axis || 'y').toLowerCase();
    var meta = o.meta || prep(svgText), key = axis === 'x' ? 'rx' : axis === 'z' ? 'rz' : 'ry', views = [], allB = null, A = angles(n, range), out = [], size = 0;
    for (var i = 0; i < n; i++) {
      var oi = {}; for (var k in o) oi[k] = o[k]; oi[key] = (+o[key] || 0) + A[i];
      var sol = solve(meta, oi); views.push(sol);
      var bb = sol.bounds; allB = allB ? { x0: Math.min(allB.x0, bb.x0), y0: Math.min(allB.y0, bb.y0), x1: Math.max(allB.x1, bb.x1), y1: Math.max(allB.y1, bb.y1) } : { x0: bb.x0, y0: bb.y0, x1: bb.x1, y1: bb.y1 };
    }
    var pad = 2 + 0.02 * Math.max(meta.all.x1 - meta.all.x0, meta.all.y1 - meta.all.y0), box = centredBox(views[0].cx, views[0].cy, allB, pad);
    for (var f = 0; f < views.length; f++) {
      var svg = write(meta, views[f], box, o); size += svg.length;
      if (size > LIMIT.allFrames) throw new Error('These frames would be too big for such a detailed drawing. Pick fewer frames, or make the drawing simpler.');
      out.push(svg);
    }
    return out;
  }
  /* 1.2.0 (Claude, 25 Nov, owner: "the default sample must match what the user made, like a stickman"):
     guess depths and part names from the drawing itself. The body is the shape that touches the most other shapes. Parts that stick
     out of it (head, arms, legs) stay in the body's plane, so they stay joined when the picture turns; parts that sit on the body
     (a face, a logo, a belt) go in front if drawn after it, behind if drawn before it. */
  function guess(meta, gap) {
    var B = meta.boxes, n = B.length, i, j; gap = gap == null ? 6 : +gap;
    var area = function (b) { return b ? Math.max(1, b.x1 - b.x0) * Math.max(1, b.y1 - b.y0) : 0; };
    var touch = function (a, b) { return a && b && a.x0 - 2 <= b.x1 && b.x0 - 2 <= a.x1 && a.y0 - 2 <= b.y1 && b.y0 - 2 <= a.y1; };
    var main = -1, best = -1;
    for (i = 0; i < n; i++) { if (!B[i]) continue; var t = 0; for (j = 0; j < n; j++) if (j !== i && touch(B[i], B[j])) t++; var score = t * 1e9 + area(B[i]); if (score > best) { best = score; main = i; } }
    var z = [], labels = [], kind = [], order = [], used = {}, front = 0, backN = 0, M = B[main];
    var name = function (base) { used[base] = (used[base] || 0) + 1; return used[base] > 1 ? base + ' ' + used[base] : base; };
    for (i = 0; i < n; i++) {
      var b = B[i]; kind.push('joined'); order.push(0); if (!b || !M) { z.push(0); labels.push(''); continue; }
      if (i === main) { z.push(0); labels.push(name('body')); kind[i] = 'body'; continue; }
      var ix = Math.max(0, Math.min(b.x1, M.x1) - Math.max(b.x0, M.x0)), iy = Math.max(0, Math.min(b.y1, M.y1) - Math.max(b.y0, M.y0)), ov = ix * iy / area(b);
      var cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, mx = (M.x0 + M.x1) / 2, mw = Math.max(1, M.x1 - M.x0, (meta.all.x1 - meta.all.x0) / 4), mh = Math.max(1, M.y1 - M.y0);
      if (ov >= 0.6) { if (i > main) { front++; z.push(gap * front); labels.push(name('front detail')); kind[i] = 'front'; order[i] = front; } else { backN++; z.push(-gap * backN); labels.push(name('back part')); kind[i] = 'back'; order[i] = backN; } continue; }
      z.push((i - main) * 0.01);
      if (cy < M.y0 + mh * 0.15 && Math.abs(cx - mx) < mw * 0.6) labels.push(name(b.y1 < M.y0 - mh * 0.5 ? 'hat' : 'head'));
      else labels.push(name((cx < mx ? 'left ' : 'right ') + (b.y0 < M.y0 + mh * 0.6 ? 'arm' : 'leg')));
    }
    return { main: main, z: z, labels: labels, kind: kind, order: order };   /* 2.0.0: kind/order - a detail drawn on the body becomes a thin sticker on its face */
  }
  function unnamed(meta) { return meta.names.every(function (nm) { return /^[a-zA-Z]+ \d+$/.test(nm); }); }   /* nobody named the parts: a plain drawing */
  function layers(svgText) { var m = measure(svgText); return m.names.map(function (n, i) { return { name: n, visible: !!m.boxes[i] }; }); }

  /* ---------- the window (Costumes tab: the "SVG 360" button, or right-click a vector costume > SVG 360) ---------- */
  var by = function (id) { return document.getElementById(id); };
  function engine() { return window.Engine || {}; }
  function sprite() { var E = engine(); return E.sprites && E.sprites[E.activeSpriteIndex]; }
  function stageOn() { try { return !!(window.GW_STAGE_SELECT && window.GW_STAGE_SELECT.isStage()); } catch (e) { return false; } }
  function toast(t) { try { if (window.GW_TOAST) return window.GW_TOAST(t); } catch (e) {} var d = document.createElement('div'); d.className = 'gw360-toast'; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600); }

  /* 2.0.0 (9 Dec): G-Warp's own look - dark navy, purple edges, green for the main action; the side panel scrolls on its own
     and the bottom row (Undo / Redo / Reset / Close) always shows, so nothing is cut off on a small screen */
  var CSS = '.gw360-back{position:fixed;inset:0;z-index:100000;background:rgba(5,6,14,.66);display:flex;align-items:center;justify-content:center;font:13px system-ui,Segoe UI,sans-serif;color:#e6e8f5}'
    + '.gw360{width:min(1000px,96vw);height:min(720px,94vh);background:#121628;border:1px solid #3b2f6b;border-radius:14px;box-shadow:0 0 0 1px rgba(139,92,246,.25),0 18px 60px rgba(0,0,0,.6);display:flex;flex-direction:column;overflow:hidden}'
    + '.gw360-hd{display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid #2a2450;background:linear-gradient(90deg,rgba(139,92,246,.22),rgba(34,197,94,.10));font-size:15px;font-weight:700;color:#fff}'
    + '.gw360-hd .b3{display:inline-flex;width:24px;height:24px;border-radius:7px;align-items:center;justify-content:center;background:#7c3aed;color:#fff;font-size:12px}'
    + '.gw360-hd .nm{font-weight:500;color:#c9cce6;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.gw-prev-tag{display:inline-flex;align-items:center;padding:1px 7px;border-radius:999px;border:1px solid #f59e0b;color:#fcd34d;background:rgba(245,158,11,.12);font:700 10.5px system-ui,sans-serif;letter-spacing:.03em;text-transform:uppercase;line-height:16px}'
    + '.gw360-hd .x{margin-left:auto;background:none;border:0;color:#a5a9c9;font-size:18px;cursor:pointer;padding:2px 6px;border-radius:6px}.gw360-hd .x:hover{color:#fff;background:#2a2450}'
    + '.gw360-main{flex:1;min-height:0;display:grid;grid-template-columns:1fr 350px}'
    + '.gw360-view{position:relative;padding:12px;display:flex;flex-direction:column;gap:8px;min-width:0;min-height:0}'
    + '.gw360-stage{flex:1;min-height:180px;border-radius:10px;background:repeating-conic-gradient(#1a1f36 0 25%,#151a2e 0 50%) 0 0/24px 24px;border:1px solid #2a2f4d;display:flex;align-items:center;justify-content:center;cursor:grab;touch-action:none;overflow:hidden;outline:none}'
    + '.gw360-stage:focus-visible{border-color:#4ade80}.gw360-stage:active{cursor:grabbing}.gw360-stage img{width:88%;height:88%;object-fit:contain;pointer-events:none;user-select:none}'
    + '.gw360-hint{color:#a5a9c9;font-size:12.5px;min-height:18px}.gw360-hint b{color:#e6e8f5}.gw360-err{color:#fca5a5;font-size:12.5px}'
    + '.gw360-views{display:flex;flex-wrap:wrap;gap:6px}'
    + '.gw360-side{border-left:1px solid #2a2450;padding:10px 12px 12px;display:flex;flex-direction:column;gap:7px;overflow:auto;min-height:0}.gw360-side>*{flex:none}'
    + '.gw360-sec{color:#a78bfa;font-weight:700;margin-top:6px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;display:flex;align-items:center;gap:6px}'
    + '.gw360-sec small{color:#8e93b5;font-weight:500;text-transform:none;letter-spacing:0}'
    + '.gw360-row{display:grid;grid-template-columns:104px 1fr 50px;align-items:center;gap:6px}'
    + '.gw360-row label{color:#d7d9ee}.gw360-row input[type=range]{width:100%;accent-color:#8b5cf6}'
    + '.gw360 input[type=number]{width:50px;background:#0b0e1c;color:#fff;border:1px solid #2f3456;border-radius:6px;padding:2px 4px;font:inherit}'
    + '.gw360 select{background:#0b0e1c;color:#fff;border:1px solid #2f3456;border-radius:6px;padding:4px;font:inherit}'
    + '.gw360-parts{display:flex;flex-direction:column;gap:3px;max-height:200px;overflow:auto;border:1px solid #262b48;border-radius:8px;padding:4px}'
    + '.gw360-part{display:flex;align-items:center;gap:5px;padding:2px 4px;border-radius:6px}.gw360-part:hover,.gw360-part:focus-within{background:#1d1838}'
    + '.gw360-part .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#e6e8f5}'
    + '.gw360-part .sw{width:12px;height:12px;border-radius:3px;border:1px solid #0008;flex:none}'
    + '.gw360-part .z{width:34px;text-align:right;color:#8e93b5;font-variant-numeric:tabular-nums;font-size:12px}'
    + '.gw360-part .ex{display:none;gap:3px}.gw360.expert .gw360-part .ex{display:flex}.gw360.expert .gw360-part .z{display:none}'
    + '.gw360-part .ex input{width:42px}'
    + '.gw360-btns{display:flex;flex-wrap:wrap;gap:6px;align-items:center}'
    + '.gw360 button{border:1px solid #3b3270;background:#1d1838;color:#fff;border-radius:8px;padding:6px 10px;cursor:pointer;font:inherit;display:inline-flex;align-items:center;gap:6px}'
    + '.gw360 button:hover{border-color:#8b5cf6}.gw360 button:focus-visible,.gw360 select:focus-visible,.gw360 input:focus-visible{outline:2px solid #4ade80;outline-offset:1px}'
    + '.gw360 button.small{padding:3px 8px;font-size:12px}.gw360 button.icon{padding:3px 7px}'
    + '.gw360 button.go{background:#15803d;border-color:#22c55e;font-weight:700}.gw360 button.go2{background:#6d28d9;border-color:#8b5cf6;font-weight:700}'
    + '.gw360 button[aria-pressed=true]{background:#2d2160;border-color:#a78bfa}'
    + '.gw360 button:disabled{opacity:.45;cursor:default}'
    + '.gw360-ft{display:flex;gap:6px;align-items:center;padding:8px 12px;border-top:1px solid #2a2450;background:#0f1324}.gw360-ft .sp{flex:1}'
    + '.gw360-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#1d1838;color:#fff;border:1px solid #8b5cf6;border-radius:10px;padding:8px 14px;z-index:100001;font:13px system-ui,sans-serif}'
    + '@media (max-width:820px){.gw360-main{grid-template-columns:1fr;overflow:auto}.gw360-side{border-left:0;border-top:1px solid #2a2450;overflow:visible}.gw360-stage{min-height:240px}}';
  function ensureCss() { if (by('gw360Css')) return; var s = document.createElement('style'); s.id = 'gw360Css'; s.textContent = CSS; document.head.appendChild(s); }
  function el(tag, attrs, kids2) { var e = document.createElement(tag); if (attrs) for (var k in attrs) { if (k === 'text') e.textContent = attrs[k]; else if (k === 'html') e.innerHTML = attrs[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); } (kids2 || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); return e; }
  function ic(name) { return el('i', { class: 'fa-solid ' + name, 'aria-hidden': 'true' }); }
  function btn(text, icon, title, cls) { return el('button', { type: 'button', class: cls || '', title: title || text }, [icon ? ic(icon) : null, text ? el('span', { text: text }) : null]); }

  var cur = null;    /* the open window */
  function close() { if (!cur) return; try { cur.stop && cur.stop(); } catch (e) {} try { cur.back.remove(); } catch (e) {} try { cur.url && URL.revokeObjectURL(cur.url); } catch (e) {} cur = null; }
  /* 9 Dec (owner: "make sure everything we added does not affect any other code around it"): the window's keys. This listener is
     added when the file loads - before the app's own shortcut listeners - and while SVG 360 is open NO key reaches them: Ctrl+Z here
     must not undo the costume editor behind it, Delete must not delete a sprite, typing a number must not start a script.
     Typing, Tab, Space and Enter still work as usual (only the listeners are stopped, not what the key does). */
  function guardKeys(e) { if (!cur) return; try { cur.onKey(e); } catch (x) {} e.stopImmediatePropagation(); }
  window.addEventListener('keydown', guardKeys, true); window.addEventListener('keyup', guardKeys, true);

  function open(index) {
    ensureCss(); close();
    var s = sprite(); if (!s || !s.costumes || stageOn()) { toast('SVG 360 works on a sprite\'s costumes: pick a sprite first.'); return false; }
    if (index == null) index = s.activeCostume || 0;
    var c = s.costumes[index];
    if (!c || !c.svg) { toast('SVG 360 needs a vector costume. Convert it to vector first.'); return false; }
    var src = c.svg, meta;
    try { meta = prep(src); } catch (e) { toast(e.message || 'This costume could not be turned.'); return false; }
    var nP = meta.names.length, plain = unnamed(meta) && nP > 1;
    var G = guess(meta, 6), shown = meta.names.map(function (nm, i) { return plain && G.labels[i] ? G.labels[i] : nm; });
    var DEF = { rx: 0, ry: 30, rz: 0, depth: 6, thickness: 8, light: 60, back: 'plain' };
    var st = { rx: DEF.rx, ry: DEF.ry, rz: DEF.rz, depth: DEF.depth, thickness: DEF.thickness, light: DEF.light, back: DEF.back, layers: meta.names.map(function () { return {}; }) };
    /* Auto: parts that stick out stay in the body's plane; a detail drawn on the body is a thin sticker on its front (or back) face */
    function useGuess() { var g = guess(meta, st.depth); st.layers.forEach(function (p, i) { var kd = g.kind[i]; if (kd === 'front' || kd === 'back') { p.z = (kd === 'front' ? 1 : -1) * (st.thickness / 2 + 0.6 * g.order[i]); p.t = Math.min(1, st.thickness); } else { p.z = g.z[i]; delete p.t; } }); }
    if (nP > 1) useGuess();          /* 2.0.0: every drawing starts with Auto depths - the parts stay joined */
    var focus = null, play = null;
    var img = el('img', { alt: 'SVG 360 preview' }), stage = el('div', { class: 'gw360-stage', tabindex: '0', role: 'img', 'aria-label': 'The turned costume. Drag it, or use the arrow keys, to turn it.', title: 'Drag to turn it (arrow keys work too)' }, [img]);
    var hint = el('div', { class: 'gw360-hint', 'aria-live': 'polite' }), err = el('div', { class: 'gw360-err', role: 'alert' });
    function opts(final) { var L = st.layers.map(function (p) { return { z: p.z, t: p.t, hide: p.hide, tx: p.tx, ty: p.ty }; }); return { meta: meta, rx: st.rx, ry: st.ry, rz: st.rz, depth: st.depth, thickness: st.thickness, light: st.light / 100, back: st.back, layers: L, focus: final ? null : focus }; }
    function show(svg) { try { var u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); img.src = u; if (cur && cur.url) URL.revokeObjectURL(cur.url); if (cur) cur.url = u; } catch (e) { img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); } }
    var raf = 0;
    function draw() { raf = 0; if (play) return; try { show(render(src, opts())); err.textContent = ''; } catch (e) { err.textContent = e.message || String(e); } }
    function redraw() { if (play) stopPlay(); if (!raf) raf = requestAnimationFrame(draw); }

    /* ---- undo / redo: every finished change is one step ---- */
    var U = [], R = [], saved = null;
    function snapState() { return JSON.stringify({ rx: st.rx, ry: st.ry, rz: st.rz, depth: st.depth, thickness: st.thickness, light: st.light, back: st.back, layers: st.layers }); }
    function remember() { var now = snapState(); if (now === saved) return; U.push(saved); if (U.length > 120) U.shift(); R = []; saved = now; undoBtns(); }
    function setState(json) { var o = JSON.parse(json); ['rx', 'ry', 'rz', 'depth', 'thickness', 'light'].forEach(function (k) { inputs[k](o[k], true); }); st.back = o.back; back.value = o.back; st.layers = o.layers; saved = json; partRows(); redraw(); undoBtns(); }
    function undo() { if (!U.length) return; R.push(snapState()); setState(U.pop()); say('Undone.'); }
    function redo() { if (!R.length) return; U.push(snapState()); setState(R.pop()); say('Redone.'); }
    function undoBtns() { undoBtn.disabled = !U.length; redoBtn.disabled = !R.length; }
    function say(t) { hint.innerHTML = t; }

    /* ---- sliders ---- */
    var inputs = {};
    function slider(key, label, min, max, title, after) {
      var r = el('input', { type: 'range', min: min, max: max, step: 1, value: st[key], 'aria-label': label, title: title });
      var n = el('input', { type: 'number', min: min, max: max, step: 1, value: st[key], 'aria-label': label + ' (number)', title: title });
      function set(v, quiet) { v = clamp(Math.round(+v || 0), min, max); st[key] = v; r.value = v; n.value = v; if (!quiet) redraw(); }
      function commit() { if (after) after(); remember(); }
      r.addEventListener('input', function () { set(r.value); }); r.addEventListener('change', commit);
      n.addEventListener('change', function () { set(n.value); commit(); });
      inputs[key] = set;
      return el('div', { class: 'gw360-row', title: title }, [el('label', { text: label }), r, n]);
    }
    function wrapDeg(v) { v = ((v + 180) % 360 + 360) % 360 - 180; return Math.round(v); }

    /* ---- parts ---- */
    var partBox = el('div', { class: 'gw360-parts', role: 'list', 'aria-label': 'Parts of the drawing' });
    function partRows() {
      partBox.innerHTML = '';
      var S = layerSettings(nP, opts());
      meta.names.forEach(function (nm, i) {
        var p = st.layers[i];
        var eye = btn('', p.hide ? 'fa-eye-slash' : 'fa-eye', p.hide ? 'Show this part' : 'Hide this part', 'icon small');
        eye.setAttribute('aria-pressed', String(!p.hide)); eye.setAttribute('aria-label', (p.hide ? 'Show ' : 'Hide ') + shown[i]);
        eye.addEventListener('click', function () { p.hide = !p.hide; remember(); partRows(); redraw(); });
        var up = btn('', 'fa-arrow-up', 'Bring this part toward you (in front of the others)', 'icon small'), dn = btn('', 'fa-arrow-down', 'Push this part away from you (behind the others)', 'icon small');
        up.setAttribute('aria-label', shown[i] + ' toward you'); dn.setAttribute('aria-label', shown[i] + ' away from you');
        var step = Math.max(2, st.depth || 6);
        up.addEventListener('click', function () { p.z = Math.round((S[i].z + step) * 10) / 10; remember(); partRows(); redraw(); });
        dn.addEventListener('click', function () { p.z = Math.round((S[i].z - step) * 10) / 10; remember(); partRows(); redraw(); });
        function num(key, val, title, lab) { var x = el('input', { type: 'number', step: key === 'tx' || key === 'ty' ? 5 : 1, value: val, title: title, 'aria-label': shown[i] + ' ' + lab }); x.addEventListener('change', function () { var v = +x.value || 0; if (key === 't') v = Math.max(0, v); p[key] = v; remember(); redraw(); }); return x; }
        var ex = el('span', { class: 'ex' }, [num('z', Math.round(S[i].z * 10) / 10, 'Depth: how far in front (+) or behind (-) this part sits', 'depth'), num('t', Math.round(S[i].t * 10) / 10, 'Thickness of this part', 'thickness'),
          num('tx', p.tx || 0, 'Tilt this part on its own (X): 90 = a wing drawn from above, lying flat', 'tilt X'), num('ty', p.ty || 0, 'Tilt this part on its own (Y)', 'tilt Y')]);
        var row = el('div', { class: 'gw360-part', role: 'listitem' }, [eye, el('span', { class: 'sw', style: 'background:' + meta.colors[i] }), el('span', { class: 'nm', text: shown[i], title: shown[i] === nm ? nm : shown[i] + ' (' + nm + ')' }),
          el('span', { class: 'z', text: Math.round(S[i].z) ? (S[i].z > 0 ? '+' : '') + Math.round(S[i].z) : '0', title: 'Depth (+ = toward you)' }), up, dn, ex]);
        row.addEventListener('pointerenter', function () { focus = i; redraw(); }); row.addEventListener('pointerleave', function () { focus = null; redraw(); });
        row.addEventListener('focusin', function () { focus = i; redraw(); }); row.addEventListener('focusout', function () { focus = null; redraw(); });
        partBox.appendChild(row);
      });
    }
    /* moving a shared slider makes every part follow it again (one Undo step) */
    var depthRow = slider('depth', 'Space between parts', 0, 40, 'How far apart the parts sit (front to back): used by "Paper layers" and the toward / away arrows', function () { st.layers.forEach(function (p) { delete p.z; }); if (nP > 1 && autoOn) useGuess(); partRows(); redraw(); });
    var thickRow = slider('thickness', 'Thickness', 0, 40, 'How thick every part is: 0 = flat paper, 20 = a thick cookie', function () { st.layers.forEach(function (p) { delete p.t; }); if (nP > 1 && autoOn) useGuess(); partRows(); redraw(); });
    var back = el('select', { 'aria-label': 'Back side', title: 'What the back of a part looks like when you turn it round' }, [el('option', { value: 'plain', text: 'Back: plain colour' }), el('option', { value: 'mirror', text: 'Back: mirror of the front' })]);
    back.value = st.back; back.addEventListener('change', function () { st.back = back.value; remember(); redraw(); });
    var autoOn = true;
    var autoBtn = btn('Auto (stay joined)', 'fa-wand-magic-sparkles', 'Work out the depths from your drawing: parts that stick out of the body (arms, legs, head) stay joined to it, things drawn on top go in front', 'small');
    var paperBtn = btn('Paper layers', 'fa-layer-group', 'Every part one step in front of the one before it, like paper cut-outs', 'small');
    autoBtn.addEventListener('click', function () { autoOn = true; useGuess(); remember(); partRows(); redraw(); say('<b>Auto:</b> parts that stick out of the body stay joined to it.'); });
    paperBtn.addEventListener('click', function () { autoOn = false; st.layers.forEach(function (p) { delete p.z; }); remember(); partRows(); redraw(); say('<b>Paper layers:</b> every part sits one step in front of the one drawn before it.'); });
    var expert = el('input', { type: 'checkbox', id: 'gw360Expert' }), boxEl;
    expert.addEventListener('change', function () { boxEl.classList.toggle('expert', expert.checked); });

    /* ---- views ---- */
    var VIEWS = [['Front', 'fa-circle-dot', 0, 0, 'Straight from the front'], ['Turn a bit', 'fa-rotate-right', 0, 30, 'Turned a little, like a 3/4 view'], ['Side', 'fa-arrows-left-right', 0, 80, 'From the side'], ['Back', 'fa-rotate', 0, 180, 'From behind'], ['From above', 'fa-arrow-down', 50, 0, 'Looking down from above']];
    var views = el('div', { class: 'gw360-views', role: 'group', 'aria-label': 'Look from' }, VIEWS.map(function (v) {
      var b = btn(v[0], v[1], v[4], 'small'); b.addEventListener('click', function () { inputs.rx(v[2], true); inputs.ry(v[3], true); inputs.rz(0, true); remember(); redraw(); }); return b; }));
    /* ---- turning animation ---- */
    var axis = el('select', { 'aria-label': 'Turn around', title: 'Which way the animation turns' }, [el('option', { value: 'y', text: 'Turn left / right' }), el('option', { value: 'x', text: 'Roll over (up / down)' }), el('option', { value: 'z', text: 'Spin flat' })]);
    var count = el('select', { 'aria-label': 'Frames', title: 'How many costumes the animation gets (more = smoother)' }, [8, 12, 16, 24, 36].map(function (n) { var o = el('option', { value: n, text: n + ' frames' }); if (n === 16) o.selected = true; return o; }));
    var RANGES = { full: null, half: [-90, 90], tilt: [-45, 45], small: [-20, 20] };
    var range = el('select', { 'aria-label': 'How far', title: 'How far it turns' }, [['full', 'All the way round'], ['half', 'Half turn (-90 to 90)'], ['tilt', 'Lean (-45 to 45)'], ['small', 'Small lean (-20 to 20)']].map(function (x) { return el('option', { value: x[0], text: x[1] }); }));
    var codeChk = el('input', { type: 'checkbox', id: 'gw360Code' }); codeChk.checked = true;
    function howMany() { var n = +count.value; return RANGES[range.value] && n % 2 === 0 ? n + 1 : n; }   /* a lean gets an odd number of frames, so the middle one is straight */
    var playBtn = btn('Play', 'fa-play', 'Play the turning animation before you make it'), spinUrls = [];
    function stopPlay() { if (!play) return; clearInterval(play.t); play = null; spinUrls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) {} }); spinUrls = []; playBtn.innerHTML = '<i class="fa-solid fa-play" aria-hidden="true"></i><span>Play</span>'; redraw(); }
    playBtn.addEventListener('click', function () {
      if (play) return stopPlay();
      try {
        var list = frames(src, opts(true), axis.value, howMany(), RANGES[range.value]), k = 0, dir = 1, loop = !RANGES[range.value];
        spinUrls = list.map(function (svg) { return URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); });
        play = { t: setInterval(function () { img.src = spinUrls[k]; if (loop) k = (k + 1) % spinUrls.length; else { if (k + dir < 0 || k + dir >= spinUrls.length) dir = -dir; k += dir; } }, 1000 / 12) };
        playBtn.innerHTML = '<i class="fa-solid fa-stop" aria-hidden="true"></i><span>Stop</span>'; err.textContent = '';
      } catch (e) { err.textContent = e.message || String(e); }
    });
    [axis, count, range].forEach(function (x) { x.addEventListener('change', stopPlay); });
    var addBtn = btn('Add this view as a costume', 'fa-plus', 'Add what you see now as a new costume (a normal 2D drawing)', 'go');
    var framesBtn = btn('Make animation frames', 'fa-film', 'Add one costume for every frame of the turning animation, in their own folder', 'go2');
    function busy(on) { addBtn.disabled = framesBtn.disabled = on; }
    addBtn.addEventListener('click', function () {
      busy(true); var name = String(c.name).replace(/\/\//g, ' ') + ' 360';
      try { addCostumes([{ name: name, svg: render(src, opts(true)) }]).then(function (n) { busy(false); if (n) { toast('Added costume "' + name + '"'); say('Added the costume <b>' + name.replace(/[<&]/g, '') + '</b>. Turn it again to make another one.'); } }); } catch (e) { busy(false); err.textContent = e.message; }
    });
    framesBtn.addEventListener('click', function () {
      busy(true);
      try {
        stopPlay();
        var ax = axis.value, n = howMany(), rg = RANGES[range.value], list = frames(src, opts(true), ax, n, rg), base = freeBase(s, String(c.name).replace(/\/\//g, ' ') + ' 360 ' + ax.toUpperCase()), who = engine().activeSpriteIndex;
        addCostumes(list.map(function (svg, i) { return { name: base + '//' + (i < 9 ? '0' : '') + (i + 1), svg: svg }; })).then(function (k) {
          if (!k) { busy(false); return; }
          if (!codeChk.checked || k !== n) { busy(false); toast(k + ' turn frames added (folder "' + base + '")'); return; }
          addTurnCode(who, base, n, rg).then(function (pc) { busy(false); toast(k + ' turn frames added (folder "' + base + '")' + (pc ? ' and the My Block "' + pc.replace('%s', '(angle)') + '"' : '')); },
            function (e) { busy(false); toast(k + ' turn frames added; the turn code could not be added: ' + (e && e.message || e)); });
        });
      } catch (e) { busy(false); err.textContent = e.message; }
    });
    var undoBtn = btn('Undo', 'fa-rotate-left', 'Undo (Ctrl+Z)', 'small'), redoBtn = btn('Redo', 'fa-rotate-right', 'Redo (Ctrl+Y)', 'small');
    var resetBtn = btn('Start again', 'fa-arrows-rotate', 'Put every setting back to how it started (Undo brings yours back)', 'small'), closeBtn = btn('Close', 'fa-xmark', 'Close SVG 360 (Esc)', 'small');
    undoBtn.addEventListener('click', undo); redoBtn.addEventListener('click', redo); closeBtn.addEventListener('click', close);
    resetBtn.addEventListener('click', function () { ['rx', 'ry', 'rz', 'depth', 'thickness', 'light'].forEach(function (k) { inputs[k](DEF[k], true); }); st.back = back.value = DEF.back; st.layers = meta.names.map(function () { return {}; }); autoOn = true; if (nP > 1) useGuess(); remember(); partRows(); redraw(); say('Back to the start. <b>Undo</b> brings your settings back.'); });
    /* drag the picture to turn it; arrow keys turn it 5 degrees */
    var drag = null;
    stage.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, rx: st.rx, ry: st.ry }; try { stage.setPointerCapture(e.pointerId); } catch (x) {} });
    stage.addEventListener('pointermove', function (e) { if (!drag) return; inputs.ry(wrapDeg(drag.ry + (e.clientX - drag.x) * 0.6), true); inputs.rx(wrapDeg(drag.rx - (e.clientY - drag.y) * 0.6), true); redraw(); });
    function endDrag() { if (!drag) return; drag = null; remember(); }
    stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
    var tip = nP < 2 ? 'This drawing is one single shape, so it turns like a thick card. Draw the parts as separate shapes to give it depth.'
      : 'Drag the picture to turn it. Point at a part in the list to see which one it is.';
    boxEl = el('div', { class: 'gw360', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'SVG 360' }, [
      el('div', { class: 'gw360-hd' }, [el('span', { class: 'b3', text: '3D' }), el('span', { text: 'SVG 360' }), el('span', { class: 'nm', text: '- ' + c.name }), el('span', { class: 'gw-prev-tag', text: 'Preview', title: 'SVG 360 is new: it still gets better' }), closeX()]),
      el('div', { class: 'gw360-main' }, [
        el('div', { class: 'gw360-view' }, [stage, views, hint, err]),
        el('div', { class: 'gw360-side' }, [
          el('div', { class: 'gw360-sec', text: '1  Turn it' }),
          slider('ry', 'Left / right', -180, 180, 'Turn it left or right (like turning your head)'), slider('rx', 'Up / down', -180, 180, 'Tip it forward or back (like nodding)'), slider('rz', 'Spin flat', -180, 180, 'Spin it like a wheel, flat on the screen'),
          el('div', { class: 'gw360-sec', text: '2  Make it 3D' }), thickRow, slider('light', 'Light', 0, 100, 'How strong the light is: 0 = no shading, 100 = strong light and shadow'), depthRow,
          el('div', { class: 'gw360-btns' }, [back]),
          el('div', { class: 'gw360-sec' }, [document.createTextNode('3  Parts '), el('small', { text: '(' + nP + ')' })]), partBox,
          el('div', { class: 'gw360-btns' }, [autoBtn, paperBtn]),
          el('div', { class: 'gw360-btns' }, [expert, el('label', { for: 'gw360Expert', text: 'Expert numbers (depth, thickness, tilt per part)' })]),
          el('div', { class: 'gw360-sec', text: '4  Make' }), el('div', { class: 'gw360-btns' }, [addBtn]),
          el('div', { class: 'gw360-btns' }, [axis, count, range]),
          el('div', { class: 'gw360-btns' }, [playBtn, framesBtn]),
          el('div', { class: 'gw360-btns' }, [codeChk, el('label', { for: 'gw360Code', text: 'Add turn code (a My Block that picks the frame for an angle)' })])
        ])
      ]),
      el('div', { class: 'gw360-ft' }, [undoBtn, redoBtn, resetBtn, el('span', { class: 'sp' }), closeBtn])
    ]);
    function closeX() { var x = el('button', { type: 'button', class: 'x', title: 'Close (Esc)', 'aria-label': 'Close' }, [ic('fa-xmark')]); x.addEventListener('click', close); return x; }
    var backEl = el('div', { class: 'gw360-back' }, [boxEl]);
    backEl.addEventListener('pointerdown', function (e) { if (e.target === backEl) close(); });
    var onKey = function (e) {        /* called by guardKeys (above) for every key while the window is open */
      if (e.type !== 'keydown') return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      var inField = /^(INPUT|SELECT|TEXTAREA)$/.test((e.target && e.target.tagName) || '') && e.target.type !== 'range' && e.target.type !== 'checkbox';
      if ((e.ctrlKey || e.metaKey) && !inField) {
        var k = String(e.key).toLowerCase();
        if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
        if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); return; }
      }
      var d = e.target === stage && { ArrowLeft: [0, -5], ArrowRight: [0, 5], ArrowUp: [5, 0], ArrowDown: [-5, 0] }[e.key];
      if (d) { e.preventDefault(); inputs.rx(wrapDeg(st.rx + d[0]), true); inputs.ry(wrapDeg(st.ry + d[1]), true); remember(); redraw(); }
    };
    document.body.appendChild(backEl);
    cur = { back: backEl, onKey: onKey, index: index, stop: stopPlay, url: '', state: st, undo: undo, redo: redo };
    saved = snapState(); undoBtns(); partRows(); say(tip); draw();
    try { stage.focus({ preventScroll: true }); } catch (e) {}
    return true;
  }

  /* the turn code: My Block "show <base> at angle (angle)" on the sprite. angle 0 = the first frame. */
  function turnCode(base, n, range) {
    var K = window.GW_SB3_BLOCKS; if (!K) throw new Error('needs the Big map tool (shared block builder)');
    var lv = {}, loc = {}; ['360 angle', '360 frame'].forEach(function (nm) { var id = K.nid(); lv[id] = [nm, 0]; loc[nm] = [nm, id]; });
    var B = new K.Blocks(function (nm) { return loc[nm]; }), comments = {}, V = function (x) { return ['var', x]; }, body, note;
    var pc = 'show ' + base.replace(/%/g, ' ') + ' at angle %s';
    if (!range) {
      var step = 360 / n;
      body = [['set', '360 frame', ['+', ['mod', ['round', ['/', ['arg', 'angle'], step]], n], 1]]];
      note = 'SVG 360 turn code: shows the frame of "' + base + '" for any angle (0 = the first frame, 90 = a quarter turn, it goes round and round). '
        + n + ' frames, ' + (Math.round(step * 100) / 100) + ' degrees apart. Use it in your own scripts, for example with a direction or a speed. Plain Scratch blocks.';
    } else {
      var a = range[0], b = range[1], st = (b - a) / (n - 1);
      body = [['set', '360 angle', ['arg', 'angle']], ['if', ['<', V('360 angle'), a], [['set', '360 angle', a]]], ['if', ['>', V('360 angle'), b], [['set', '360 angle', b]]],
        ['set', '360 frame', ['+', ['round', ['/', ['-', V('360 angle'), a], st]], 1]]];
      note = 'SVG 360 turn code: shows the frame of "' + base + '" for an angle from ' + a + ' to ' + b + ' (0 = the middle, how you set it up). '
        + 'Angles outside that stay on the first / last frame. Great for a plane leaning into a turn. Plain Scratch blocks.';
    }
    body.push(['ifelse', ['<', V('360 frame'), 10], [['costume', ['join', base + '//0', V('360 frame')], base + '//01']], [['costume', ['join', base + '//', V('360 frame')], base + '//01']]]);
    B.define(pc, ['angle'], true, body, 40, 40, note, comments);
    return { variables: lv, blocks: B.b, comments: comments, proccode: pc };
  }
  function addTurnCode(index, base, n, range) {
    var api = window.GW_V1580_SB3, E = engine(), s = E.sprites && E.sprites[index];
    if (!api || !api.addSprites || !s) return Promise.resolve(null);
    var code = turnCode(base, n, range);
    return api.addSprites({ targets: [{ isStage: true, name: 'Stage', variables: {}, blocks: {} }, { isStage: false, gwSprite: index, name: s.name, variables: code.variables, lists: {}, blocks: code.blocks, comments: code.comments, costumes: [], sounds: [] }] }, {})
      .then(function () { return code.proccode; });
  }
  function freeBase(s, want) {     /* a folder name no costume uses yet, so every frame keeps its exact name */
    var used = function (b) { return s.costumes.some(function (c) { return String(c.name).indexOf(b + '//') === 0; }); };
    if (!used(want)) return want; for (var i = 2; i < 99; i++) if (!used(want + ' ' + i)) return want + ' ' + i; return want + ' ' + Date.now();
  }

  /* add costumes through the app's own upload path (same sizing, undo and list refresh as "Upload costume") */
  function addCostumes(list) {
    var s = sprite(), input = by('gwCosFile');
    if (!s || !input) { toast('Open the Costumes tab first.'); return Promise.resolve(0); }
    var before = s.costumes.length;
    try {
      var dt = new DataTransfer();
      list.forEach(function (it, i) { dt.items.add(new File([it.svg], 'gw360-' + i + '.svg', { type: 'image/svg+xml' })); });
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (e) { toast('Could not add the costume: ' + (e.message || e)); return Promise.resolve(0); }
    return new Promise(function (res) {
      var t0 = Date.now();
      (function wait() {
        if (s.costumes.length >= before + list.length || Date.now() - t0 > 8000) {
          var made = s.costumes.slice(before);
          made.forEach(function (cos, i) { if (list[i] && list[i].name) cos.name = uniqueName(s, list[i].name, cos); });
          try { window.GW_V1570_STUDIO && window.GW_V1570_STUDIO.renderCostumeList(true); } catch (e) {}
          try { window.renderSpritesGrid && window.renderSpritesGrid(); } catch (e) {}
          return res(made.length);
        }
        setTimeout(wait, 40);
      })();
    });
  }
  function uniqueName(s, want, self) {
    var taken = {}; s.costumes.forEach(function (c) { if (c !== self) taken[c.name] = 1; });
    if (!taken[want]) return want; for (var i = 2; i < 999; i++) if (!taken[want + ' ' + i]) return want + ' ' + i; return want + ' ' + Date.now();
  }

  /* right-click a costume: "SVG 360..." in the costume menu (vector costumes). 9 Dec: for everyone, marked Preview */
  var lastIndex = -1;
  document.addEventListener('contextmenu', function (e) { var it = e.target && e.target.closest && e.target.closest('#costumesSidebar .gw7-cos-item'); lastIndex = it ? +it.dataset.index : -1; }, true);
  function addMenuItem(menu) {
    if (stageOn() || lastIndex < 0 || menu.querySelector('[data-gw360]')) return;
    var s = sprite(), c = s && s.costumes && s.costumes[lastIndex]; if (!c || !c.svg) return;
    var idx = lastIndex, b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'menuitem'); b.setAttribute('data-gw360', '1'); b.textContent = 'SVG 360 (Preview)…';
    b.addEventListener('click', function (ev) { ev.stopPropagation(); try { menu.remove(); } catch (x) {} open(idx); });
    var del = menu.querySelector('.gw37-danger'); menu.insertBefore(b, del || null);
  }
  function watch() { new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.id === 'gw37Menu') addMenuItem(n); }); }); }).observe(document.body, { childList: true }); }
  if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);

  /* a button in the costume editor's top row, next to "Animation" (sprites only). 9 Dec (owner): for everyone, with a small
     "Preview" tag - it was Developer mode only before */
  function entry() {
    var row = by('gwCostumeModeV15'); if (!row) return false;
    var b = by('gw360Btn');
    if (!b) {
      ensureCss();
      b = document.createElement('button'); b.type = 'button'; b.id = 'gw360Btn'; b.className = 'gw-costume-mode gw18-entry';
      b.title = 'SVG 360 (Preview): turn this vector costume in 3D and make turning costumes';
      b.innerHTML = '<i class="fa-solid fa-cube" aria-hidden="true"></i> SVG 360 <span class="gw-prev-tag" aria-label="Preview">Preview</span>';
      b.addEventListener('click', function () { var s = sprite(); open(s ? s.activeCostume : 0); });
      row.appendChild(b);
    }
    b.style.display = '';
    return true;
  }
  (function boot(n) { if (!entry() && n < 120) setTimeout(function () { boot(n + 1); }, 500); })(0);

  window.GW_SVG360 = { version: '2.0.0', guess: guess, render: render, frames: frames, angles: angles, turnCode: turnCode, addTurnCode: addTurnCode, layers: layers, open: open, close: close, limits: LIMIT, _rotation: rotation, _solve: solve, _measure: measure, _cur: function () { return cur; } };
})();
