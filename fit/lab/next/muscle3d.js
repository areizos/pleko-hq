/* pleko Fit: the muscle map as a real 3D body that turns (try-out, 26 Dec 2026).
   Needs fit/muscle3d.bin (made by _build/fit_muscle3d.py) and musclemap.css for the card.

   window.PlekoMuscles3D.mount(el, { src, load, label, onspin, onready, onfail })
   gives back { set({ load }), spin(on), destroy() }, or null when the phone cannot draw 3D.
   load = { chest: 0.4, quads: 1, ... } from 0 (not touched) to 1 (worked most), the same 14 keys as musclemap.js.
   It turns slowly by itself; a finger stops it and turns it. With reduce-motion it stands still until it is dragged.
   The body is open anatomy data (BodyParts3D and Z-Anatomy, CC BY-SA): see fit/muscle3d-LICENSE.txt. Nothing is saved or sent. */
(function (root) {
  'use strict';
  var KEYS = ['chest', 'shoulders', 'biceps', 'triceps', 'forearms', 'core', 'obliques', 'upperback', 'lowerback', 'glutes', 'quads', 'hamstrings', 'innerthighs', 'calves'];
  /* Look "C4": the same colours as the flat figure */
  var C = { bone: '#0A7A78', part: '#1D8C88', rest: '#2E9C97', line: '#005A5A', hair: '#004E4E', card: '#E9F7F1', ramp: ['#F3DFAC', '#F0A24A', '#E0600A'] };
  function rgb(h) { return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]; }
  function tint(v) {
    if (!(v > 0)) return rgb(C.rest);
    var x = Math.min(1, v) * 2, i = x >= 1 ? 1 : 0, f = x - i, a = rgb(C.ramp[i]), b = rgb(C.ramp[i + 1] || C.ramp[i]);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }

  var VS = 'attribute vec3 p;attribute vec3 n;attribute float g;uniform vec3 col[17];uniform vec2 rot;uniform vec3 mid;uniform vec3 fit;uniform float grow;varying vec3 vc;varying vec3 vn;' +
    'void main(){vec3 q=p+n*grow-mid;vec3 w=vec3(q.x*rot.x-q.y*rot.y,q.z,q.x*rot.y+q.y*rot.x);' +
    'vn=vec3(n.x*rot.x-n.y*rot.y,n.z,n.x*rot.y+n.y*rot.x);vc=col[int(g)];gl_Position=vec4(w.x*fit.x,w.y*fit.y,w.z*fit.z,1.0);}';
  var FS = 'precision mediump float;varying vec3 vc;varying vec3 vn;uniform vec3 line;uniform float ink;' +
    'void main(){if(ink>0.5){gl_FragColor=vec4(line,1.0);return;}vec3 n=normalize(vn);float f=-n.z;' +
    'float l=0.74+0.26*max(dot(n,normalize(vec3(-0.35,0.55,-0.75))),0.0);' +
    'float e=smoothstep(0.22,0.04,abs(f));gl_FragColor=vec4(mix(vc*l,line,e*0.7),1.0);}';

  function mount(el, opt) {
    opt = opt || {};
    var canvas = document.createElement('canvas'), gl = null;
    try { gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false }); } catch (x) {}
    if (!el || !gl || !gl.getExtension('OES_element_index_uint') || !root.fetch) return null;
    var wrap = document.createElement('div');
    wrap.className = 'mm-fig mm-3d'; wrap.tabIndex = 0;
    wrap.setAttribute('role', 'img');
    wrap.setAttribute('aria-label', opt.label || 'A body turning slowly, showing which muscles were worked');
    wrap.appendChild(canvas); el.appendChild(wrap);

    var still = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var alive = true, ready = false, count = 0, mid = [0, 0, 0], tall = 1, deep = 1;
    var yaw = 0, vel = 0, auto = !still, held = false, raf = 0, last = 0, seen = true, dirty = true, pid = null, px = 0, pt = 0;
    var cols = new Float32Array(51), want = new Float32Array(51);

    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { el.removeChild(wrap); return null; }
    gl.useProgram(prog);
    var U = {}; ['col', 'rot', 'mid', 'fit', 'grow', 'line', 'ink'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    gl.uniform3fv(U.line, rgb(C.line));
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);

    function takeLoad(l, now) {
      var i, c;
      for (i = 0; i < 14; i++) { c = tint(l && +l[KEYS[i]]); want.set(c, i * 3); }
      want.set(rgb(C.part), 42); want.set(rgb(C.bone), 45); want.set(rgb(C.hair), 48);
      if (now) cols.set(want);
      dirty = true;
    }
    function size() {
      var r = Math.min(2, root.devicePixelRatio || 1), w = Math.round(canvas.clientWidth * r), h = Math.round(canvas.clientHeight * r);
      if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, canvas.width, canvas.height); dirty = true;
    }
    function draw() {
      if (!ready) return;
      var asp = canvas.width / (canvas.height || 1), s = 1.9 / tall;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3fv(U.col, cols); gl.uniform2f(U.rot, Math.cos(yaw), Math.sin(yaw));
      gl.uniform3f(U.mid, mid[0], mid[1], mid[2]); gl.uniform3f(U.fit, s / asp, s, 1 / deep);
      /* the dark outline: the body a touch bigger, drawn inside out */
      gl.cullFace(gl.FRONT); gl.uniform1f(U.ink, 1); gl.uniform1f(U.grow, tall * 0.0028);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
      gl.cullFace(gl.BACK); gl.uniform1f(U.ink, 0); gl.uniform1f(U.grow, 0);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
    }
    function frame(now) {
      raf = 0; if (!alive) return;
      var dt = Math.min(0.05, (now - last) / 1000 || 0.016), moving = false, i, d; last = now;
      if (!held) {
        if (auto) { vel += (0.42 - vel) * Math.min(1, dt * 2.5); moving = true; }      /* about 15 seconds a turn */
        else if (Math.abs(vel) > 0.02) { vel *= Math.pow(0.04, dt); moving = true; } else vel = 0;
        yaw += vel * dt;
      }
      for (i = 0; i < 51; i++) if (cols[i] !== want[i]) { d = want[i] - cols[i]; cols[i] = Math.abs(d) < 0.004 || still ? want[i] : cols[i] + d * Math.min(1, dt * 6); moving = true; }
      if (moving || held || dirty) { dirty = false; draw(); }
      if ((moving || held) && seen && !document.hidden) raf = root.requestAnimationFrame(frame);
    }
    function wake() { if (alive && !raf) { last = root.performance.now(); raf = root.requestAnimationFrame(frame); } }
    function said() { if (opt.onspin) opt.onspin(auto); }
    function down(e) { if (pid !== null) return; pid = e.pointerId; held = true; auto = false; vel = 0; px = e.clientX; pt = e.timeStamp; try { wrap.setPointerCapture(pid); } catch (x) {} said(); wake(); }
    function move(e) {
      if (e.pointerId !== pid) return;
      var dx = e.clientX - px, dt = Math.max(1, e.timeStamp - pt) / 1000, k = 5.2 / (wrap.clientWidth || 300);
      yaw += dx * k; vel = vel * 0.6 + (dx * k / dt) * 0.4; if (vel > 9) vel = 9; if (vel < -9) vel = -9;
      px = e.clientX; pt = e.timeStamp; dirty = true;
    }
    function up(e) { if (e.pointerId !== pid) return; pid = null; held = false; if (still || e.timeStamp - pt > 120) vel = 0; wake(); }
    function key(e) { var d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (!d) return; e.preventDefault(); auto = false; vel = 0; yaw += d * 0.26; dirty = true; said(); wake(); }
    function onsize() { size(); wake(); }
    wrap.addEventListener('pointerdown', down); wrap.addEventListener('pointermove', move);
    wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', up); wrap.addEventListener('keydown', key);
    document.addEventListener('visibilitychange', wake); root.addEventListener('resize', onsize);
    var io = root.IntersectionObserver ? new root.IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; if (seen) wake(); }) : null;
    if (io) io.observe(wrap);

    function fail() { if (!alive) return; api.destroy(); if (opt.onfail) opt.onfail(); }
    takeLoad(opt.load, true);
    root.fetch(opt.src || 'muscle3d.bin').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (buf) {
      if (!alive) return;
      var dv = new DataView(buf);
      if (dv.getUint32(0, true) !== 0x314d4b50) throw 0;                              /* "PKM1" */
      var nv = dv.getUint32(4, true), ni = dv.getUint32(8, true), lo = [dv.getFloat32(12, true), dv.getFloat32(16, true), dv.getFloat32(20, true)], sc = dv.getFloat32(24, true);
      var at = 28, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), grp = new Float32Array(nv), i, k, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], v;
      for (i = 0; i < nv; i++, at += 10) {
        for (k = 0; k < 3; k++) { v = lo[k] + dv.getUint16(at + k * 2, true) * sc; pos[i * 3 + k] = v; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; nor[i * 3 + k] = dv.getInt8(at + 6 + k) / 127; }
        grp[i] = dv.getUint8(at + 9);
      }
      var idx = new Uint32Array(buf.slice(at, at + ni * 4));
      mid = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2]; tall = mx[2] - mn[2]; deep = tall;
      [['p', pos, 3], ['n', nor, 3], ['g', grp, 1]].forEach(function (a) {
        var loc = gl.getAttribLocation(prog, a[0]); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, a[1], gl.STATIC_DRAW);
        gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, a[2], gl.FLOAT, false, 0, 0);
      });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      count = ni; ready = true; size(); wrap.classList.add('on'); if (opt.onready) opt.onready(); wake();
    }).catch(fail);

    var api = {
      set: function (o) { if (alive && o && o.load) { takeLoad(o.load, false); wake(); } },
      spin: function (on) { auto = !!on && !still; if (!auto) vel = 0; said(); wake(); },
      turnTo: function (a) { auto = false; vel = 0; yaw = a; dirty = true; wake(); },
      destroy: function () {
        if (!alive) return; alive = false; if (raf) root.cancelAnimationFrame(raf); if (io) io.disconnect();
        document.removeEventListener('visibilitychange', wake); root.removeEventListener('resize', onsize);
        var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      }
    };
    return api;
  }
  root.PlekoMuscles3D = { mount: mount, keys: KEYS.slice() };
})(window);
