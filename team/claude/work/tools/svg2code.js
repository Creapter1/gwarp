#!/usr/bin/env node
/* svg2code.js - G-Warp SVG CODE compiler (Claude, 6 Dec 2026; owner: "compile the icon svg that we have into a full code mode, so it's
   easy to read and gets in the app for the online ... the code is less MB").
   Turns costume packs (GW_PACK items with svg: "...") into packs whose costumes are short drawing code (code: `...`).
   G-Warp turns the code back into SVG when the pack loads - the decoder is GW_SVG_CODE in app.html, and this tool uses that same
   decoder to check every costume: a costume whose code does not give back the same picture keeps its SVG.
     node tools/svg2code.js <app.html> <out-folder> <pack.js> [more packs...]                                              */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const [appHtml, outDir, ...packs] = process.argv.slice(2);
if (!appHtml || !outDir || !packs.length) { console.log('usage: node svg2code.js <app.html> <out-folder> <pack.js> [...]'); process.exit(1); }

// the decoder from app.html (one source of truth)
const html = fs.readFileSync(appHtml, 'utf8'), m = /<script id="gw-svg-code">([\s\S]*?)<\/script>/.exec(html);
if (!m) throw new Error('no gw-svg-code script in ' + appHtml);
const box = { window: {} }; vm.runInNewContext(m[1], box); const { toSvg } = box.window.GW_SVG_CODE;

const SHAPE = { circle: ['C', ['cx', 'cy', 'r']], ellipse: ['E', ['cx', 'cy', 'rx', 'ry']], rect: ['R', ['x', 'y', 'width', 'height', 'rx', 'ry']], path: ['P', [], 'd'], polygon: ['Y', [], 'points'], g: ['G', []] };
const KEY = { fill: 'f', stroke: 's', 'stroke-width': 'w', 'fill-opacity': 'o', 'stroke-opacity': 'q', opacity: 'a', 'stroke-linejoin': 'j', 'stroke-linecap': 'c', transform: 't' };
const WORD = { j: { round: 'r', miter: 'm', bevel: 'b' }, c: { round: 'r', butt: 'b', square: 's' } };

// a small parser for these machine-made SVGs: tags and quoted attributes only (any text, comment or unknown tag = not compiled)
function parse(svg) {
  const re = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[^\s=\/>]+\s*=\s*"[^"]*")*)\s*(\/?)>/g, root = { kids: [] }, stack = [root]; let at = 0, mm;
  while ((mm = re.exec(svg))) {
    if (svg.slice(at, mm.index).trim()) throw new Error('text or comment in the SVG'); at = re.lastIndex;
    const [, close, tag, attrText, self] = mm;
    if (close) { const top = stack.pop(); if (!top || top.tag !== tag) throw new Error('bad nesting'); continue; }
    const attrs = [...attrText.matchAll(/([^\s=]+)\s*=\s*"([^"]*)"/g)].map(a => [a[1], a[2].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')]);
    const el = { tag, attrs, kids: [] }; stack[stack.length - 1].kids.push(el); if (!self) stack.push(el);
  }
  if (svg.slice(at).trim() || stack.length !== 1 || root.kids.length !== 1 || root.kids[0].tag !== 'svg') throw new Error('not one <svg> element');
  return root.kids[0];
}
const plain = v => !/\s/.test(v) && v !== '-' && v !== '';
function token(k, v) {
  if (/^on/i.test(k)) throw new Error('event attribute');
  const L = KEY[k];
  if (L) {
    if (v === 'none') return L + '-';
    if (WORD[L]?.[v]) return L + WORD[L][v];
    if (L === 't' && !/,/.test(v) && v.trim() === v) return 't' + v.replace(/ /g, ',');
    if ((L === 'f' || L === 's') && /^hsl\(-?[\d.]+,-?[\d.]+%,-?[\d.]+%\)$/.test(v)) return L + 'h' + v.slice(4, -1).replace(/%/g, '');
    if (plain(v) && !(WORD[L] && Object.values(WORD[L]).includes(v)) && !/^h-?[\d.]+,/.test(v)) return L + v;
  }
  return '@' + k + '=' + encodeURIComponent(v);
}
function line(el, depth) {
  const S = SHAPE[el.tag]; if (!S) throw new Error('shape not in SVG code: <' + el.tag + '>');
  if (el.tag !== 'g' && el.kids.length) throw new Error('<' + el.tag + '> with parts inside');
  const a = new Map(el.attrs), out = [S[0]];
  for (const n of S[1]) { if (!a.has(n) || !/^[-+.\d]\S*$/.test(a.get(n))) break; out.push(a.get(n)); a.delete(n); }
  let tail = '';
  if (S[2] && a.has(S[2])) { const v = a.get(S[2]); if (!/[\n:]/.test(v) && v.trim() === v && v) { tail = ' :' + v; a.delete(S[2]); } }
  for (const [k, v] of a) out.push(token(k, v));
  const lines = [' '.repeat(depth) + out.join(' ') + tail];
  for (const k of el.kids) lines.push(...line(k, depth + 1));
  return lines;
}
function compile(svg) {
  const root = parse(svg), a = new Map(root.attrs); a.delete('xmlns');
  const vb = (a.get('viewBox') || '').trim().split(/[\s,]+/); if (vb.length !== 4 || !vb.every(x => /^[-+.\d]/.test(x))) throw new Error('no viewBox');
  a.delete('viewBox'); const head = ['V', ...vb];
  for (const n of ['width', 'height']) { if (!a.has(n)) head.push('@' + n + '=-'); else if (a.get(n) !== vb[n === 'width' ? 2 : 3]) head.push(token(n, a.get(n))); a.delete(n); }
  for (const [k, v] of a) head.push(token(k, v));
  return [head.join(' '), ...root.kids.flatMap(k => line(k, 0))].join('\n');
}
// the same picture? (same parts, same attributes; spaces / commas in viewBox and transforms don't matter)
const norm = (k, v) => /^(transform|viewBox|points)$/.test(k) ? v.trim().split(/[\s,]+/).join(' ') : v;
function same(x, y) {
  const ax = x.attrs.filter(([k]) => k !== 'xmlns'), ay = y.attrs.filter(([k]) => k !== 'xmlns');
  if (x.tag !== y.tag || ax.length !== ay.length || x.kids.length !== y.kids.length) return false;
  const my = new Map(ay); if (!ax.every(([k, v]) => my.has(k) && norm(k, my.get(k)) === norm(k, v))) return false;
  return x.kids.every((k, i) => same(k, y.kids[i]));
}

fs.mkdirSync(outDir, { recursive: true });
let all = { svg: 0, code: 0, items: 0, kept: 0 };
for (const file of packs) {
  const src = fs.readFileSync(file, 'utf8'); let pack = null;
  vm.runInNewContext(src, { GW_PACK: p => { pack = p; } });
  if (!pack || !/^(costumes|sprites)$/.test(pack.type)) { console.log('skip (not a costume pack):', file); continue; }
  const head = (src.match(/^(\s*\/\/[^\n]*\n|\s*\/\*[\s\S]*?\*\/\s*\n)+/) || [''])[0].trim();
  const items = pack.items.map(it => {
    if (typeof it.svg !== 'string') return { item: it };
    try { const code = compile(it.svg); if (!same(parse(it.svg), parse(toSvg(code)))) throw new Error('not the same picture'); return { item: it, code }; }
    catch (e) { all.kept++; console.log('  keeps SVG:', it.name, '-', e.message); return { item: it }; }
  });
  const lit = s => '`' + s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${') + '`';
  const body = items.map(({ item, code }) => {
    const { svg, ...rest } = item, keys = Object.entries(rest).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(', ');
    return code ? `{ ${keys}, code: ${lit('\n' + code + '\n')} }` : `{ ${keys}, svg: ${JSON.stringify(svg)} }`;
  }).join(',\n');
  const { items: _, ...meta } = pack;
  const out = (head ? head + '\n' : '') + `// SVG code (tools/svg2code.js, ${new Date().toISOString().slice(0, 10)}): the same costumes as short drawing code - the letters are explained in app.html (GW_SVG_CODE).\n`
    + 'GW_PACK({\n' + Object.entries(meta).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n') + '\n  items: [\n' + body + '\n  ]\n});\n';
  const dest = path.join(outDir, path.basename(file)); fs.writeFileSync(dest, out);
  const n = items.filter(i => i.code).length; all.svg += src.length; all.code += out.length; all.items += items.length;
  console.log(`${path.basename(file)}: ${n}/${items.length} as code, ${(src.length / 1024).toFixed(1)} KB -> ${(out.length / 1024).toFixed(1)} KB`);
}
console.log(`ALL: ${all.items} costumes (${all.kept} kept as SVG), ${(all.svg / 1048576).toFixed(2)} MB -> ${(all.code / 1048576).toFixed(2)} MB (${Math.round(100 - all.code / all.svg * 100)}% smaller)`);
