/* 9 Dec 2026 (A3, GAP B1 "skin bridge"): extensions that give a sprite its own picture ("skin") instead of its costume now work in G-Warp:
   Animated Text (TurboWarp's first gallery extension), Lily's Skins and Lily's Video. Scratch's renderer draws skins with WebGL; G-Warp
   draws the same picture on its 2D stage: the skin's canvas / image / video at the sprite's place, size, direction and effects, centred on
   the skin's rotation centre. renderer.exports gets Skin, BitmapSkin, SVGSkin, CanvasMeasurementProvider and a tiny twgl; renderer gets
   createBitmapSkin / createSVGSkin / update... / destroySkin / updateDrawableSkinId / _allSkins / _nextSkinId / createTextWrapper.
   Like Scratch, switching costume (or setCostume / updateAllDrawableProperties) gives the sprite its costume back; a new clone shows its
   costume unless the extension gives it a skin. Extensions that need real WebGL (Pen+, Simple 3D, Clipping & Blending, Particle Engine,
   Video Sprites) still see no Skin / WebGL while they start, so they still say "doesn't work in G-Warp yet" exactly as before.
   Off (before the page starts): window.GW_SKINS = false */
(() => {
  if (window.GW_SKINS === false) return;
  const ALLOWED = /(?:^|\/)(?:lab\/text|Lily\/Skins|Lily\/Video)\.js(?:$|[?#])/i;   // the extensions this bridge was checked with
  const starting = () => { const u = window.GW_EXT_LOADING; return u ? (ALLOWED.test(String(u)) ? 'ok' : 'other') : ''; };
  function boot(n = 0) {
    const B = window.GW_EXT_BRIDGE, R = B && B.vm && B.vm.renderer, GW = window.GW, E = window.Engine;
    if (!R || !GW || !E) return (window.GW_TRY || ((a, b) => a < b))(n, 80) && setTimeout(() => boot(n + 1), 250);
    if (R.__gwSkins) return; R.__gwSkins = true;
    const skinOf = new WeakMap();   // sprite -> { skin, costume }  (a WeakMap, so a clone never inherits its parent's skin by copying)
    const redraw = () => { GW.__redraw = true; try { window.GW_IDLE && window.GW_IDLE.poke(); } catch (e) {} };

    /* ---- Skin classes, the parts of scratch-render's API that extensions use ---- */
    class Skin {
      constructor(id, renderer) { this._id = id; this._renderer = renderer || R; this._rotationCenter = [0, 0]; this._size = [0, 0]; this._texture = null; this._uniforms = { u_skinSize: [0, 0], u_skin: null };
        this._silhouette = { unlazy() {}, update() {}, isTouchingNearest: () => false, isTouchingLinear: () => false, colorAtNearest: (v, d) => d, colorAtLinear: (v, d) => d, _width: 0, _height: 0, _colorData: null };
        this.__gwImg = null; this.__gwEv = {}; }
      get id() { return this._id; }
      get rotationCenter() { return this._rotationCenter; }
      get size() { return this._size; }
      useNearest() { return true; }
      dispose() { this._id = -1; this.__gwImg = null; }
      setRotationCenter(x, y) { this._rotationCenter[0] = x; this._rotationCenter[1] = y; this.emitWasAltered(); }
      calculateRotationCenter() { return [this.size[0] / 2, this.size[1] / 2]; }
      getTexture() { return this._texture; }
      getUniforms(scale) { this._uniforms.u_skin = this.getTexture(scale); this._uniforms.u_skinSize = this.size; return this._uniforms; }
      updateSilhouette() {}
      isTouchingNearest() { return false; } isTouchingLinear() { return false; }
      _setTexture(img) { this.__gwImg = img || null; }          // scratch-render uploads it to WebGL; G-Warp keeps it to draw
      setEmptyImageData() { this._size = [0, 0]; this.__gwImg = null; this.emitWasAltered(); }
      resetMIPs() {}
      on(t, f) { (this.__gwEv[t] || (this.__gwEv[t] = [])).push(f); return this; } off(t, f) { const a = this.__gwEv[t]; if (a) this.__gwEv[t] = a.filter(x => x !== f); return this; }
      emit(t, ...a) { for (const f of (this.__gwEv[t] || []).slice()) { try { f(...a); } catch (e) { console.warn('[skin]', e); } } return true; }
      emitWasAltered() { this.emit('WasAltered', this); redraw(); }
    }
    Skin.Events = { WasAltered: 'WasAltered' };
    const dims = b => b ? [b.videoWidth || b.naturalWidth || b.width || 0, b.videoHeight || b.naturalHeight || b.height || 0] : [0, 0];
    class BitmapSkin extends Skin {
      constructor(id, renderer) { super(id, renderer); this._costumeResolution = 1; this._textureSize = [0, 0]; }
      get size() { return [this._textureSize[0] / this._costumeResolution, this._textureSize[1] / this._costumeResolution]; }
      setBitmap(bitmapData, costumeResolution, rotationCenter) {
        let img = bitmapData; const [w, h] = dims(bitmapData);
        if (!w || !h) { this._textureSize = [0, 0]; this.__gwImg = null; this.emitWasAltered(); return; }
        if (typeof ImageData !== 'undefined' && bitmapData instanceof ImageData) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(bitmapData, 0, 0); img = c; }
        this._costumeResolution = costumeResolution || 2; this._textureSize = [w, h];
        if (typeof rotationCenter === 'undefined') rotationCenter = [w / 2, h / 2];
        this._rotationCenter[0] = rotationCenter[0] / this._costumeResolution; this._rotationCenter[1] = rotationCenter[1] / this._costumeResolution;
        this.__gwImg = img; this.emitWasAltered();
      }
    }
    class SVGSkin extends Skin {
      constructor(id, renderer) { super(id, renderer); this._svgImage = new Image(); this._maxTextureScale = 1; this._svgImageLoaded = false; }
      get size() { return this._size; }
      setSVG(svg, rotationCenter) {
        const text = typeof svg === 'string' ? svg : new XMLSerializer().serializeToString(svg);
        let w = 0, h = 0; try { const d = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement; const vb = (d.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
          w = parseFloat(d.getAttribute('width')) || vb[2] || 0; h = parseFloat(d.getAttribute('height')) || vb[3] || 0; } catch (e) {}
        this._size = [w, h]; this._svgImageLoaded = false;
        const rc = typeof rotationCenter === 'undefined' ? [w / 2, h / 2] : rotationCenter; this._rotationCenter = [rc[0], rc[1]];
        const img = this._svgImage; img.onload = () => { this._svgImageLoaded = true; this.__gwImg = img; this.emitWasAltered(); };
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text);
      }
    }
    // scratch-render's measuring helper and text wrapping (Animated Text)
    class CanvasMeasurementProvider {
      constructor(ctx) { this._ctx = ctx; this._cache = new Map(); }
      beginMeasurementSession() {} endMeasurementSession() {}
      measureText(t) { t = String(t); let w = this._cache.get(t); if (w === undefined) { w = this._ctx.measureText(t).width; if (this._cache.size < 2000) this._cache.set(t, w); } return w; }
    }
    const createTextWrapper = mp => ({ wrapText(maxWidth, text) {
      const out = []; const W = s => mp.measureText(s);
      for (const para of String(text).split('\n')) {
        let line = '';
        for (const part of para.split(/(\s+)/)) { if (!part) continue; const t = line + part;
          if (line && !/^\s+$/.test(part) && W(t.replace(/\s+$/, '')) > maxWidth) { out.push(line); line = part; } else line = t;
          while (line && W(line.replace(/\s+$/, '')) > maxWidth && line.replace(/\s+$/, '').length > 1) { let k = line.length; while (k > 1 && W(line.slice(0, k)) > maxWidth) k--; out.push(line.slice(0, k)); line = line.slice(k); } }
        out.push(line);
      }
      return out; } });
    // a tiny twgl / WebGL stand-in: textures only remember their picture
    const twgl = { createTexture(gl, o) { return { __gwTexture: true, src: o && o.src || null }; }, setTextureFromElement(gl, t, el) { if (t) t.src = el; }, resizeTexture() {}, setTextureParameters() {} };
    let bound = null; const glStub = new Proxy({ TEXTURE_2D: 3553, RGBA: 6408, UNSIGNED_BYTE: 5121, LINEAR: 9729, NEAREST: 9728, CLAMP_TO_EDGE: 33071, TEXTURE_WRAP_S: 10242, TEXTURE_WRAP_T: 10243,
      TEXTURE_MIN_FILTER: 10241, TEXTURE_MAG_FILTER: 10240, UNPACK_PREMULTIPLY_ALPHA_WEBGL: 37441, FRAMEBUFFER_BINDING: 36006, FRAMEBUFFER: 36160,
      createTexture: () => ({ __gwTexture: true, src: null }), deleteTexture() {}, bindTexture(t, x) { bound = x; }, texImage2D(...a) { const el = a[a.length - 1]; if (bound && el && typeof el === 'object') bound.src = el; },
      texParameteri() {}, pixelStorei() {}, activeTexture() {}, getParameter: () => null, isContextLost: () => false },
      { get(o, k) { if (k in o) return o[k]; if (typeof k === 'string' && /^[A-Z_0-9]+$/.test(k)) return 0; return undefined; } });

    /* ---- the renderer API ---- */
    const allSkins = []; let nextId = 1;
    const ex = R.exports || (R.exports = {});
    const gate = v => () => starting() === 'other' ? undefined : v;   // an extension we did not check sees no Skin while it starts (as before)
    for (const [k, v] of Object.entries({ Skin, BitmapSkin, SVGSkin, CanvasMeasurementProvider, twgl })) Object.defineProperty(ex, k, { configurable: true, enumerable: true, get: gate(v) });
    const gl0 = Object.getOwnPropertyDescriptor(R, 'gl');
    Object.defineProperty(R, 'gl', { configurable: true, enumerable: true, get: () => starting() === 'ok' ? glStub : (gl0 && gl0.get ? gl0.get.call(R) : (gl0 ? gl0.value : null)) });
    Object.defineProperty(R, '_allSkins', { configurable: true, get: () => allSkins });
    Object.defineProperty(R, '_nextSkinId', { configurable: true, get: () => nextId, set: v => { nextId = Math.max(nextId, Number(v) || 0); } });
    R.maxTextureDimension = R.maxTextureDimension || 4096; R._snapshotCallbacks = R._snapshotCallbacks || []; R.createTextWrapper = createTextWrapper;
    const add = s => { const id = nextId++; s._id = id; allSkins[id] = s; return id; };
    R.createBitmapSkin = (data, res, rc) => { const s = new BitmapSkin(0, R); const id = add(s); s.setBitmap(data, res, rc); return id; };
    R.updateBitmapSkin = (id, data, res, rc) => { const s = allSkins[id]; if (s && s.setBitmap) s.setBitmap(data, res, rc); };
    R.createSVGSkin = (svg, rc) => { const s = new SVGSkin(0, R); const id = add(s); s.setSVG(svg, rc); return id; };
    R.updateSVGSkin = (id, svg, rc) => { const s = allSkins[id]; if (s && s.setSVG) s.setSVG(svg, rc); };
    R.destroySkin = id => { const s = allSkins[id]; if (!s) return; try { s.dispose(); } catch (e) {} delete allSkins[id]; for (const sp of E.sprites) { const k = skinOf.get(sp); if (k && k.skin === s) skinOf.delete(sp); } redraw(); };
    R.getSkinSize = id => { const s = allSkins[id]; return s ? s.size : [0, 0]; };
    R.getSkinRotationCenter = id => { const s = allSkins[id]; return s ? s.rotationCenter : [0, 0]; };
    const setSkin = (sp, skin) => { if (!sp) return; if (skin && skin instanceof Skin && skin._id !== -1) { skinOf.set(sp, { skin, costume: sp.activeCostume }); GW.__skinsOn = true; } else skinOf.delete(sp); redraw(); };
    R.updateDrawableSkinId = (did, id) => setSkin(E.sprites[did], allSkins[id]);
    GW.__setSkin = setSkin;
    GW.__skinOf = sp => { const k = skinOf.get(sp); return k && k.skin._id !== -1 ? k.skin : null; };

    // targets: setCostume and updateAllDrawableProperties give the costume back, like Scratch (in app.html, they call GW.__setSkin(s, null))
    // Animated Text gives a clone the text of its parent by patching RenderedTarget.prototype.makeClone: G-Warp's clones call it too
    try { const RT = B.vm.exports && B.vm.exports.RenderedTarget; if (RT && !RT.prototype.makeClone) RT.prototype.makeClone = function () { return this.__gwNewClone || null; };
      const cc = GW.createClone; if (typeof cc === 'function' && !cc.__gwSkins) { GW.createClone = function (src) { const c = cc.apply(this, arguments);
        try { if (c && src && skinOf.has(src) && RT && RT.prototype.makeClone) { const pt = (B.targetFor)(src), ct = (B.targetFor)(c); if (pt && ct) { pt.__gwNewClone = ct; try { RT.prototype.makeClone.call(pt); } finally { pt.__gwNewClone = null; } } } } catch (e) { console.warn('[skin clone]', e); }
        return c; }; GW.createClone.__gwSkins = true; Object.keys(cc).forEach(k => { if (!(k in GW.createClone)) GW.createClone[k] = cc[k]; }); } } catch (e) {}

    /* ---- drawing: called by the stage for every visible sprite (after its place, direction, size and effects are set) ---- */
    GW.drawSkin = (ctx, sp) => {
      const k = skinOf.get(sp); if (!k) return false; const sk = k.skin;
      if (sk._id === -1) { skinOf.delete(sp); return false; }
      if (sp.activeCostume !== k.costume) { skinOf.delete(sp); return false; }   // the sprite switched costume: Scratch shows the costume again
      try { const sc = sp.size == null ? 100 : sp.size; const tex = sk.getTexture([sc, sc]); if (tex && tex.__gwTexture && tex.src && !sk.__gwImg) sk.__gwImg = tex.src; } catch (e) { console.warn('[skin]', e); }
      const img = sk.__gwImg, size = sk.size || [0, 0], rc = sk.rotationCenter || [0, 0];
      if (!img || !(size[0] > 0) || !(size[1] > 0)) return true;   // an empty skin draws nothing (like Scratch)
      try { ctx.drawImage(img, -rc[0], -rc[1], size[0], size[1]); } catch (e) {}
      return true;
    };
  }
  boot();
})();
