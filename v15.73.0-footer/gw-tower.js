/* G-Warp: the electric tower loader. Claude, 7 Dec 2026 (owner: G Packager's loading screen = "option B's tornado + option A's
   electricity", the battery "replaced by an electrical tower"). A power tower fills up with electricity as the % goes up; while the
   % is not known yet, an electric tornado spins around it. Used by games made with G Packager (their loading screen) and by
   G Packager itself (its preview and the "making the app" progress).
     const t = GW_TOWER.make({ label: 'Loading My Game…' });  parent.append(t.el);
     t.set(42)      -> 42 %, the tower fills to 42 %          t.set(null) -> % not known: the tornado
     t.label('…')   -> the line under it                       t.stop()    -> stops every animation (before removing it) */
(function () {
  'use strict';
  if (window.GW_TOWER) return;
  var NS = 'http://www.w3.org/2000/svg', n = 0;
  var CSS = '.gwt{display:flex;flex-direction:column;align-items:center;gap:6px;color:#eef0fa;font:600 15px system-ui,"Segoe UI",sans-serif;user-select:none}'
    + '.gwt svg{width:min(240px,46vmin);height:auto;overflow:visible}'
    + '.gwt-pct{font-size:22px;font-weight:800;letter-spacing:.5px;color:#fac775;min-height:28px;font-variant-numeric:tabular-nums;text-shadow:0 0 12px rgba(250,199,117,.45)}'
    + '.gwt-lab{font-weight:600;color:#cecbf6;max-width:80vw;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.gwt-dim{fill:none;stroke:#3d3575;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}'
    + '.gwt-lit{fill:none;stroke:#fac775;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}'
    + '.gwt-fill{transform-box:fill-box;transform-origin:50% 100%;transition:transform .35s ease-out}'
    + '.gwt-wire{fill:none;stroke:#3d3575;stroke-width:1.4}'
    + '.gwt-flow{fill:none;stroke:#fac775;stroke-width:1.6;stroke-dasharray:3 15;animation:gwtFlow .7s linear infinite;opacity:0;transition:opacity .4s}'
    + '.gwt.on .gwt-flow{opacity:.85}'
    + '.gwt-bolt{fill:none;stroke:#fff3d6;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round;opacity:0}'
    + '.gwt-bolt.b1{animation:gwtZap 1.3s steps(1,end) infinite}.gwt-bolt.b2{animation:gwtZap 1.7s steps(1,end) -.6s infinite}'
    + '.gwt-bolt.b3{animation:gwtZap 1.1s steps(1,end) -.3s infinite}.gwt-bolt.b4{animation:gwtZap 1.9s steps(1,end) -1.1s infinite}'
    + '.gwt-orb{fill:#fac775;animation:gwtPulse 1.2s ease-in-out infinite}'
    + '.gwt-torn{opacity:0;transition:opacity .45s}.gwt.spin .gwt-torn{opacity:1}'
    + '.gwt-torn ellipse{fill:none;stroke-linecap:round;animation:gwtSpin 1s linear infinite}'
    + '.gwt-torn ellipse:nth-child(odd){stroke:#fac775;stroke-width:2.2;stroke-dasharray:26 18}'
    + '.gwt-torn ellipse:nth-child(even){stroke:#ef9f27;stroke-width:1.6;stroke-dasharray:10 22;animation-direction:reverse;animation-duration:1.4s}'
    + '@keyframes gwtSpin{to{stroke-dashoffset:-88}}'
    + '@keyframes gwtFlow{to{stroke-dashoffset:-18}}'
    + '@keyframes gwtZap{0%{opacity:0}8%{opacity:1}14%{opacity:.2}20%{opacity:1}28%,100%{opacity:0}}'
    + '@keyframes gwtPulse{50%{opacity:.45}}'
    + '.gwt.stop *{animation-play-state:paused!important}'
    + '@media (prefers-reduced-motion:reduce){.gwt *{animation:none!important;transition:none!important}.gwt.spin .gwt-torn ellipse{stroke-dasharray:none;opacity:.5}}';

  function style() {
    if (document.getElementById('gw-tower-css')) return;
    var s = document.createElement('style'); s.id = 'gw-tower-css'; s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }
  function el(tag, attrs, kids) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    (kids || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }
  // the tower's lines: two legs, cross bracing, two cross arms with hanging insulators, and the top
  function towerPath() {
    var d = '', lx = function (y) { return 62 + (230 - y) * (88 - 62) / 190; }, rx = function (y) { return 200 - lx(y); };
    d += 'M62 230L88 40L100 14L112 40L138 230';                                // legs and peak
    var ys = [230, 192, 156, 122, 92, 64, 40];
    for (var i = 0; i < ys.length - 1; i++) {                                   // X bracing, level by level
      var a = ys[i], b = ys[i + 1];
      d += 'M' + lx(a) + ' ' + a + 'L' + rx(b) + ' ' + b + 'M' + rx(a) + ' ' + a + 'L' + lx(b) + ' ' + b + 'M' + lx(b) + ' ' + b + 'L' + rx(b) + ' ' + b;
    }
    d += 'M40 64L160 64M46 64L' + lx(84) + ' 84M154 64L' + rx(84) + ' 84';    // top arm
    d += 'M52 104L148 104M58 104L' + lx(122) + ' 122M142 104L' + rx(122) + ' 122'; // lower arm
    [44, 156, 56, 144].forEach(function (x, j) { var y = j < 2 ? 64 : 104; d += 'M' + x + ' ' + y + 'L' + x + ' ' + (y + 9); }); // insulators
    return d;
  }
  function make(opts) {
    style(); opts = opts || {};
    var id = 'gwt' + (++n), P = towerPath();
    var wires = el('g', {}, [
      el('path', { class: 'gwt-wire', d: 'M44 73Q10 82-30 78M156 73Q190 82 230 78M56 113Q20 124-30 120M144 113Q180 124 230 120' }),
      el('path', { class: 'gwt-flow', d: 'M44 73Q10 82-30 78M156 73Q190 82 230 78M56 113Q20 124-30 120M144 113Q180 124 230 120' })]);
    var clipRect = el('rect', { class: 'gwt-fill', x: '0', y: '10', width: '200', height: '222', style: 'transform:scaleY(0)' });
    var defs = el('defs', {}, [
      el('clipPath', { id: id + 'c' }, [clipRect]),
      (function () { var f = el('filter', { id: id + 'g', x: '-30%', y: '-30%', width: '160%', height: '160%' });
        f.appendChild(el('feGaussianBlur', { stdDeviation: '2.4', result: 'b' }));
        var m = el('feMerge'); m.appendChild(el('feMergeNode', { in: 'b' })); m.appendChild(el('feMergeNode', { in: 'SourceGraphic' })); f.appendChild(m); return f; })()]);
    var torn = el('g', { class: 'gwt-torn', 'aria-hidden': 'true' }, [
      el('ellipse', { cx: '100', cy: '34', rx: '78', ry: '11' }), el('ellipse', { cx: '100', cy: '74', rx: '68', ry: '10' }),
      el('ellipse', { cx: '100', cy: '114', rx: '56', ry: '9' }), el('ellipse', { cx: '100', cy: '154', rx: '44', ry: '8' }),
      el('ellipse', { cx: '100', cy: '192', rx: '33', ry: '7' }), el('ellipse', { cx: '100', cy: '226', rx: '22', ry: '5' })]);
    var bolts = el('g', { filter: 'url(#' + id + 'g)' }, [
      el('path', { class: 'gwt-bolt b1', d: 'M100 12L94 0L102 -4L96 -16' }),
      el('path', { class: 'gwt-bolt b2', d: 'M40 64L30 56L36 52L24 42' }),
      el('path', { class: 'gwt-bolt b3', d: 'M160 64L170 56L164 52L176 42' }),
      el('path', { class: 'gwt-bolt b4', d: 'M148 104L160 98L154 92L168 86' })]);
    var svg = el('svg', { viewBox: '-30 -20 260 256', role: 'img', 'aria-label': 'Loading' }, [
      defs, wires,
      el('path', { class: 'gwt-dim', d: P }),
      el('g', { 'clip-path': 'url(#' + id + 'c)', filter: 'url(#' + id + 'g)' }, [el('path', { class: 'gwt-lit', d: P })]),
      el('circle', { class: 'gwt-orb', cx: '100', cy: '14', r: '3.5' }),
      el('line', { x1: '40', y1: '231', x2: '160', y2: '231', stroke: '#2a2550', 'stroke-width': '2', 'stroke-linecap': 'round' }),
      torn, bolts]);
    var root = document.createElement('div'); root.className = 'gwt spin'; root.setAttribute('role', 'status');
    var pct = document.createElement('div'); pct.className = 'gwt-pct';
    var lab = document.createElement('div'); lab.className = 'gwt-lab'; lab.textContent = opts.label || 'Loading…';
    root.appendChild(svg); root.appendChild(pct); root.appendChild(lab);
    var now = null;
    var api = {
      el: root,
      set: function (p) {
        if (p == null || !isFinite(p)) { now = null; root.classList.add('spin'); root.classList.remove('on'); pct.textContent = ''; clipRect.style.transform = 'scaleY(0)'; return; }
        p = Math.max(0, Math.min(100, Math.round(p))); if (now != null && p < now) p = now;   // the tower never empties again
        now = p; root.classList.remove('spin'); root.classList.add('on');
        pct.textContent = p + '%'; clipRect.style.transform = 'scaleY(' + (p / 100) + ')';
      },
      reset: function () { now = null; api.set(null); },
      label: function (t) { lab.textContent = t; },
      stop: function () { root.classList.add('stop'); },
      get value() { return now; }
    };
    if (opts.pct != null) api.set(opts.pct);
    return api;
  }
  window.GW_TOWER = { make: make };
})();
