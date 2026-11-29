// <happiness-cake-3d sponge="#hex" filling="#hex" size="mini|bento|tall" label="text" cut="true">
// A cut bento cake in its box: the cut face shows the chosen sponge and filling, the top carries the inscription.
//
// Budget rules this file keeps:
//  - three.js (self-hosted, ~190 KB gzipped) is fetched only when the element nears the viewport, never on data saver.
//  - It draws on demand: a frame is rendered only while something changes (intro turn, drag, colour or size tween).
//    At rest the loop is stopped, so there is no continuous motion and nothing to pause.
//  - A child <img> is the poster: it shows until the first frame, and again if WebGL is missing or fails.
(function () {
  'use strict';
  if (customElements.get('happiness-cake-3d')) return;
  var SELF = document.currentScript && document.currentScript.src;
  var THREE_URL = new URL('vendor/three.module.min.js', SELF || location.href).href;
  var LOAD_TIMEOUT = 12000;
  var threeP = null;
  function loadThree() {
    if (!threeP) {
      threeP = Promise.race([
        import(THREE_URL),
        new Promise(function (_, no) { setTimeout(function () { no(new Error('three.js load timed out')); }, LOAD_TIMEOUT); })
      ]);
    }
    return threeP;
  }

  var SIZES = { mini: [1.0, 1], bento: [1.18, 1], tall: [1.18, 1.65] };
  // ring = [count, inset, scale(tangent, up, radial)]
  var LOOK = { coat: '#FFFCF6', top: '#F3E8CF', pipe: '#FFFCF6', ring: [18, 0.085, [1.75, 1.05, 1.3]] };
  var REST = -Math.PI / 2 + 0.4; // the cut wedge faces the camera
  var insts = new Set();
  var S = null, loopOn = false;
  var reduce = function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var coarse = function () { return window.matchMedia('(pointer: coarse)').matches; };

  function shared(T) {
    if (S) return S;
    var c = document.createElement('canvas');
    var r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true });
    r.setPixelRatio(1); r.setClearColor(0x000000, 0);
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.2;
    r.setSize(16, 16, false);
    S = { T: T, r: r, c: c, w: 16, h: 16, lost: false, geo: {
      kiss: new T.SphereGeometry(0.085, 18, 12), leaf: new T.SphereGeometry(1, 16, 10),
      torus: new T.TorusGeometry(1, 0.42, 10, 28), ribbon: new T.TorusGeometry(1, 0.3, 8, 24),
      tail: new T.BoxGeometry(0.03, 1, 0.006)
    } };
    c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); S.lost = true; });
    c.addEventListener('webglcontextrestored', function () { S.lost = false; insts.forEach(function (i) { i._wake(30); }); });
    return S;
  }
  function loop(t) {
    var busy = false;
    if (S && !S.lost) insts.forEach(function (i) { if (i._visible && i._frames > 0) { i._frame(t); busy = busy || i._frames > 0; } });
    if (busy) requestAnimationFrame(loop); else loopOn = false;
  }
  function startLoop() { if (!loopOn) { loopOn = true; requestAnimationFrame(loop); } }

  class Cake3D extends HTMLElement {
    static get observedAttributes() { return ['sponge', 'filling', 'size', 'label', 'cut']; }
    constructor() {
      super();
      this._v = { sponge: '#F1DDA8', filling: '#8E2F55', size: 'bento', label: '', cut: true };
      this._rotY = REST; this._vel = 0; this._drag = null; this._visible = false; this._frames = 0;
      this._target = null; this._state = 'idle';
    }
    attributeChangedCallback(n, o, v) { this._set(n, v); }
    _set(k, v) {
      if (v == null) return;
      if (k === 'size' && !SIZES[v]) return;
      if ((k === 'sponge' || k === 'filling') && !/^#[0-9a-f]{6}$/i.test(v)) return;
      var s = k === 'cut' ? String(v) !== 'false' : String(v);
      if (k === 'label') s = s.trim().slice(0, 24);
      if (this._v[k] === s) return;
      this._v[k] = s;
      if (!this._cake) return;
      if (k === 'cut') this._buildCake(this.T, this._hNow);
      if (k === 'label') { clearTimeout(this._lt); var me = this; this._lt = setTimeout(function () { me._retex(); me._wake(2); }, 180); }
      if (k === 'sponge' || k === 'filling') this._target = REST + Math.round((this._rotY - REST) / (Math.PI * 2)) * Math.PI * 2;
      this._wake(90);
    }
    /** Turn the cake by one step; dir is -1 or 1. The button equivalent of dragging. */
    turn(dir) {
      if (!this._cake) return;
      this._target = (this._target == null ? this._rotY : this._target) + (dir < 0 ? -1 : 1) * 0.7;
      this._wake(90);
    }
    get state() { return this._state; }
    _wake(n) { this._frames = Math.max(this._frames, n); if (this._visible && this._scene) startLoop(); }
    _emit(name) { this._state = name; this.dispatchEvent(new CustomEvent('cake3d:' + name, { bubbles: true })); }

    connectedCallback() {
      var me = this;
      this._poster = this.querySelector('img');
      if (!this._cv) {
        var cv = this._cv = document.createElement('canvas');
        Object.assign(cv.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', touchAction: 'pan-y', opacity: '0' });
        cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', this.getAttribute('aria-label') || 'הדמיה תלת־ממדית של העוגה');
        this.appendChild(cv); this._ctx = cv.getContext('2d');
        cv.addEventListener('pointerdown', function (e) {
          if (!me._cake) return;
          me._drag = { x: e.clientX, r: me._rotY }; me._vel = 0; me._target = null; me.style.cursor = 'grabbing';
          try { cv.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
        });
        cv.addEventListener('pointermove', function (e) {
          if (!me._drag) return;
          var n = me._drag.r + (e.clientX - me._drag.x) * 0.012; me._vel = n - me._rotY; me._rotY = n; me._wake(2);
        });
        var up = function () { if (me._drag) { me._drag = null; me.style.cursor = 'grab'; me._wake(120); } };
        cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      }
      if (this._state === 'failed') return;
      if (this._scene) insts.add(this);
      var conn = navigator.connection;
      if (conn && conn.saveData) { this._fail('data saver is on'); return; }
      this._io = new IntersectionObserver(function (es) {
        me._visible = es[es.length - 1].isIntersecting;
        if (!me._visible) return;
        if (!me._booted) { me._booted = true; me._boot(); } else me._wake(2);
      }, { rootMargin: '300px' });
      this._io.observe(this);
      this._ro = new ResizeObserver(function () { me._wake(2); });
      this._ro.observe(this);
    }
    disconnectedCallback() {
      insts.delete(this);
      if (this._io) this._io.disconnect();
      if (this._ro) this._ro.disconnect();
      clearTimeout(this._lt);
    }
    _boot() {
      var me = this;
      loadThree().then(function (T) {
        if (!me.isConnected || me._state === 'failed') return;
        try { me._init(T); } catch (e) { me._fail(e); }
      }, function (e) { me._fail(e); });
    }
    _fail(e) {
      if (this._state === 'failed') return;
      console.warn('happiness-cake-3d: showing the photo instead.', e);
      insts.delete(this);
      if (this._cv) this._cv.style.display = 'none';
      if (this._poster) this._poster.hidden = false;
      this.style.cursor = '';
      this._emit('failed');
    }

    _init(T) {
      var sh = shared(T); if (sh.lost) throw new Error('WebGL context lost');
      this.T = T;
      var scene = this._scene = new T.Scene();
      this._cam = new T.PerspectiveCamera(32, 1, 0.1, 50);
      this._cam.position.set(0, 4.4, 5.0); this._cam.lookAt(0, 0.6, 0);
      scene.add(new T.HemisphereLight(0xfff6ee, 0x5a3527, 1.9));
      var key = new T.DirectionalLight(0xfff1e0, 2.4); key.position.set(-3, 6, 4); key.castShadow = true;
      key.shadow.mapSize.set(coarse() ? 512 : 1024, coarse() ? 512 : 1024);
      Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); key.shadow.camera.updateProjectionMatrix();
      scene.add(key);
      var rim = new T.DirectionalLight(0xf7d6da, 1.2); rim.position.set(3, 2, -4); scene.add(rim);
      var ground = new T.Mesh(new T.PlaneGeometry(12, 12), new T.ShadowMaterial({ opacity: 0.28 }));
      ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
      this._root = new T.Group(); scene.add(this._root);
      this._buildBox(T);
      var M = function (name, color, rough, metal) { return new T.MeshStandardMaterial({ name: name, color: color, roughness: rough, metalness: metal || 0 }); };
      this._mats = {
        sponge: M('sponge', this._v.sponge, 0.9), filling: M('filling', this._v.filling, 0.6),
        coat: M('coat', LOOK.coat, 0.5), top: M('top', '#FFFFFF', 0.5), pipe: M('pipe', LOOK.pipe, 0.5),
        roses: [M('rose-mauve', '#8F6A8A', 0.55), M('rose-pink', '#EFA3BF', 0.55), M('rose-ivory', '#F1E8D8', 0.55)],
        leaf: M('leaf', '#78A84A', 0.5), bow: M('ribbon', '#141414', 0.28, 0.15)
      };
      this._mats.coat.side = T.DoubleSide; this._mats.sponge.side = T.DoubleSide; this._mats.filling.side = T.DoubleSide;
      this._mats.top.map = this._topTexture(T);
      this._cake = new T.Group(); this._root.add(this._cake);
      var sz = SIZES[this._v.size] || SIZES.bento;
      this._scaleNow = sz[0]; this._hNow = this._hBuilt = sz[1];
      this._c1 = new T.Color(); this._c2 = new T.Color(); this._t0 = performance.now();
      this._buildCake(T, this._hNow);
      if (!reduce()) { this._rotY = REST + 0.9; this._target = REST; }
      insts.add(this);
      var me = this;
      if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(function () { if (me._scene) { me._retex(); me._wake(2); } });
      this._wake(reduce() ? 3 : 120);
    }

    _retex() {
      var Mt = this._mats; if (!Mt) return;
      if (Mt.top.map) Mt.top.map.dispose();
      Mt.top.map = this._topTexture(this.T); Mt.top.needsUpdate = true;
    }
    _topTexture(T) {
      var N = 1024, m = N / 2, c = document.createElement('canvas'); c.width = c.height = N;
      var g = c.getContext('2d'), t = this._v.label;
      g.fillStyle = LOOK.top; g.fillRect(0, 0, N, N);
      if (t) {
        g.fillStyle = '#161312'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.textAlign = 'center';
        var fs = 126;
        do { fs -= 6; g.font = '600 ' + fs + 'px "Frank Ruhl Libre", Georgia, serif'; } while (g.measureText(t).width > N * 0.56 && fs > 30);
        // Upright when the cut wedge faces the camera, and set back from the wedge's tip.
        g.save(); g.translate(m - N * 0.2, m); g.rotate(-Math.PI / 2); g.fillText(t, 0, 0); g.restore();
      }
      var tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; tex.needsUpdate = true;
      return tex;
    }

    _resize() {
      var dpr = Math.min(coarse() ? 1.25 : 1.5, window.devicePixelRatio || 1);
      var w = Math.max(16, Math.round((this.clientWidth || 300) * dpr)), h = Math.max(16, Math.round((this.clientHeight || 300) * dpr));
      if (this._cv.width !== w || this._cv.height !== h) { this._cv.width = w; this._cv.height = h; this._cam.aspect = w / h; this._cam.updateProjectionMatrix(); }
      return [w, h];
    }

    _frame(t) {
      if (!this._scene || !S || S.lost) return;
      this._frames--;
      this._t0 = t;
      if (!this._drag) {
        if (this._target != null) {
          var d = this._target - this._rotY;
          if (Math.abs(d) < 0.002) { this._rotY = this._target; this._target = null; } else { this._rotY += d * (reduce() ? 1 : 0.1); this._wake(2); }
        } else if (Math.abs(this._vel) > 0.0005) { this._vel *= 0.92; this._rotY += this._vel; this._wake(2); }
      }
      this._root.rotation.y = this._rotY;
      this._c1.set(this._v.sponge); this._c2.set(this._v.filling);
      var k = reduce() ? 1 : 0.14;
      this._mats.sponge.color.lerp(this._c1, k); this._mats.filling.color.lerp(this._c2, k);
      var sz = SIZES[this._v.size] || SIZES.bento;
      this._scaleNow += (sz[0] - this._scaleNow) * (reduce() ? 1 : 0.14);
      this._hNow += (sz[1] - this._hNow) * (reduce() ? 1 : 0.16);
      if (Math.abs(sz[0] - this._scaleNow) > 0.002 || Math.abs(sz[1] - this._hNow) > 0.004) this._wake(2);
      else { this._scaleNow = sz[0]; this._hNow = sz[1]; }
      // Rebuilding geometry is the expensive part: do it in a few coarse steps, and once more on arrival.
      if (Math.abs(this._hNow - this._hBuilt) > 0.08 || (this._hNow === sz[1] && this._hBuilt !== sz[1])) { this._buildCake(this.T, this._hNow); this._hBuilt = this._hNow; }
      this._cake.scale.setScalar(this._scaleNow);
      var wh = this._resize(), w = wh[0], h = wh[1];
      if (S.w < w || S.h < h) { S.w = Math.max(S.w, w); S.h = Math.max(S.h, h); S.r.setSize(S.w, S.h, false); }
      S.r.setViewport(0, S.h - h, w, h); S.r.setScissor(0, S.h - h, w, h); S.r.setScissorTest(true);
      S.r.clear(); S.r.render(this._scene, this._cam);
      this._ctx.clearRect(0, 0, w, h);
      this._ctx.drawImage(S.c, 0, 0, w, h, 0, 0, w, h);
      this.frameCount = (this.frameCount || 0) + 1;
      if (this._state !== 'ready') {
        this._cv.style.opacity = '1'; this.style.cursor = 'grab';
        if (this._poster) this._poster.hidden = true;
        this._emit('ready');
      }
    }

    _buildBox(T) {
      var paper = new T.MeshStandardMaterial({ name: 'box', color: '#F4EFE7', roughness: 0.95 });
      var root = this._root;
      var tray = function (name) {
        var g = new T.Group(); g.name = name;
        var W = 2.6, D = 2.6, H = 0.5, t = 0.05;
        var add = function (w, h, d, x, y, z) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), paper); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); };
        add(W, t, D, 0, t / 2, 0);
        add(W, H, t, 0, H / 2, D / 2); add(W, H, t, 0, H / 2, -D / 2);
        add(t, H, D, W / 2, H / 2, 0); add(t, H, D, -W / 2, H / 2, 0);
        return g;
      };
      root.add(tray('box-base'));
      var hinge = new T.Group(); hinge.position.set(0, 0.5, -1.3); root.add(hinge);
      var lid = tray('box-lid'); lid.rotation.x = Math.PI; lid.position.set(0, 0, 1.3);
      var lidPivot = new T.Group(); lidPivot.add(lid); lidPivot.rotation.x = -Math.PI * 0.56; hinge.add(lidPivot);
      var sheet = new T.Mesh(new T.CircleGeometry(1.25, 48), new T.MeshStandardMaterial({ name: 'parchment', color: '#FFFFFF', roughness: 1, transparent: true, opacity: 0.9 }));
      sheet.rotation.x = -Math.PI / 2; sheet.position.y = 0.056; sheet.receiveShadow = true; root.add(sheet);
    }

    _buildCake(T, hMul) {
      var G = S.geo, Mt = this._mats, cut = this._v.cut, g = this._cake;
      (function clear(node) {
        while (node.children.length) { var c = node.children.pop(); if (c.children.length) clear(c); if (c.userData.own && c.geometry) c.geometry.dispose(); }
      })(g);
      var R = 0.95, base = 0.06, wedge = cut ? 1.15 : 0, start = cut ? wedge / 2 + Math.PI / 2 : 0, len = Math.PI * 2 - wedge;
      var layers = [['sponge', 0.22], ['filling', 0.08], ['sponge', 0.22], ['filling', 0.08], ['sponge', 0.22]].map(function (l) { return [l[0], l[1] * hMul]; });
      var total = layers.reduce(function (a, l) { return a + l[1]; }, 0) + 0.06, topY = base + total;
      var add = function (geo, mat, own, cast, parent) { var m = new T.Mesh(geo, mat); m.castShadow = cast !== false; m.receiveShadow = true; m.userData.own = own; (parent || g).add(m); return m; };
      var ang = function (f) { return start + len * f; };
      var at = function (m, a, r, y) { m.position.set(Math.sin(a) * r, y, Math.cos(a) * r); return m; };

      add(new T.CylinderGeometry(R, R, total, 72, 1, true, start, len), Mt.coat, true).position.y = base + total / 2;
      var top = add(new T.CircleGeometry(R, 72, start - Math.PI / 2, len), Mt.top, true);
      top.rotation.x = -Math.PI / 2; top.position.y = topY + 0.001;
      if (cut) {
        var y = base;
        layers.forEach(function (l) {
          [start, start + len].forEach(function (a) {
            var pl = add(new T.PlaneGeometry(R, l[1]), Mt[l[0]], true, false);
            pl.position.set(Math.sin(a) * R / 2, y + l[1] / 2, Math.cos(a) * R / 2); pl.rotation.y = a - Math.PI / 2;
          });
          y += l[1];
        });
        [start, start + len].forEach(function (a) {
          var pl = add(new T.PlaneGeometry(R, 0.06), Mt.coat, true, false);
          pl.position.set(Math.sin(a) * R / 2, y + 0.03, Math.cos(a) * R / 2); pl.rotation.y = a - Math.PI / 2;
        });
      }
      var n0 = LOOK.ring[0], inset = LOOK.ring[1], sc = LOOK.ring[2], n = Math.max(6, Math.round((n0 * len) / (Math.PI * 2)));
      for (var i = 0; i < n + (cut ? 1 : 0); i++) {
        var a = ang(i / n), kk = at(add(G.kiss, Mt.pipe, false), a, R - inset, topY + 0.04);
        kk.scale.set(sc[0], sc[1], sc[2]); kk.rotation.y = a;
      }
      var bow = function (a, r, yy, s, tail) {
        var grp = new T.Group(); grp.position.set(Math.sin(a) * r, yy, Math.cos(a) * r); grp.rotation.y = a; g.add(grp);
        var part = function (geo, sx, sy, sz, x, py, z, rz) { var m = add(geo, Mt.bow, false, true, grp); m.scale.set(sx, sy, sz); m.position.set(x, py, z); m.rotation.z = rz; return m; };
        [-1, 1].forEach(function (d) { part(G.ribbon, 0.065 * s, 0.042 * s, 0.06 * s, d * 0.062 * s, 0.012 * s, 0, -d * 0.35); });
        part(G.kiss, 0.3 * s, 0.3 * s, 0.3 * s, 0, 0, 0.012 * s, 0);
        [-1, 1].forEach(function (d) { var f = d * 0.22; part(G.tail, s, tail, s, d * 0.02 * s + Math.sin(f) * tail / 2, -Math.cos(f) * tail / 2, 0.01 * s, f); });
      };
      var rose = function (a, r, yy, s, mat) {
        var x = Math.sin(a) * r, z = Math.cos(a) * r;
        for (var q = 0; q < 3; q++) { var t = add(G.torus, mat, false); t.rotation.x = -Math.PI / 2; var w = s * (1 - q * 0.3); t.scale.set(w, w, w * 0.9); t.position.set(x, yy + q * s * 0.32, z); }
        var c = add(G.leaf, mat, false); c.scale.setScalar(s * 0.35); c.position.set(x, yy + s * 0.9, z);
        [-1, 1].forEach(function (d) { var l = at(add(G.leaf, Mt.leaf, false), a + d * 0.1, r + 0.02, yy - 0.01); l.scale.set(0.055, 0.014, 0.028); l.rotation.y = a + Math.PI / 2 + d * 0.5; });
      };
      var slots = cut ? 9 : 12;
      for (var j = 0; j < slots; j++) {
        var b = ang((j + 0.5) / slots);
        if (j % 2) bow(b, R - 0.01, topY + 0.1, 0.95, 0.18);
        else rose(b, R - 0.085, topY + 0.13, 0.07, Mt.roses[(j / 2) % 3]);
      }
    }
  }
  customElements.define('happiness-cake-3d', Cake3D);
})();
