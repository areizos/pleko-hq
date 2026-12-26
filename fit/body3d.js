/* pleko Fit: the spinning body for the muscle map.
   No library and no picture files: the body is described as a few dozen soft shapes (SHAPES),
   turned into a surface once when it is mounted, and drawn with the phone's own 3D (WebGL).
   Muscles are painted on by MUSCLES. Change a number there and the figure changes.

   window.PlekoBody.mount(el, { look, load, label }) gives back { set, spin, destroy }, or null without 3D.
   load = { chest: 0.4, quads: 1, ... } from 0 (not touched, mint) to 1 (worked most, burnt orange).
   Nothing here is saved or sent anywhere. */
(function (root) {
  'use strict';

  var KEYS = ['chest', 'shoulders', 'biceps', 'triceps', 'forearms', 'core', 'obliques', 'upperback', 'lowerback', 'glutes', 'quads', 'hamstrings', 'innerthighs', 'calves'];

  /* Colours, as 0 to 1 red, green, blue. */
  var SKIN = [0.812, 0.929, 0.890];          /* the body, and a muscle not touched: pale mint #CFEDE3 */
  var INK = [0.078, 0.188, 0.184];           /* outline, #14302F */
  var LOW = [0.965, 0.816, 0.698], TOP = [0.800, 0.333, 0.000];   /* worked a little #F6D0B2, worked most: burnt orange #CC5500 */
  function tint(v) {
    if (!(v > 0)) return SKIN;
    var f = Math.min(1, v);
    return [LOW[0] + (TOP[0] - LOW[0]) * f, LOW[1] + (TOP[1] - LOW[1]) * f, LOW[2] + (TOP[2] - LOW[2]) * f];
  }

  /* ---------- the body, in metres. x = to the side, y = up, z = to the front. One side only: it is mirrored. ---------- */
  var LOOKS = {
    /* tall: height, wide: thickness of everything, sh: shoulders, hip: hips, waist: waist, bust: chest depth */
    man: { sh: 1, hip: 1, waist: 1, bust: 1, limb: 1 },
    woman: { sh: 0.9, hip: 1.1, waist: 0.9, bust: 1.08, limb: 0.9 },
    short: 0.93, medium: 1, tall: 1.07,
    slim: 0.9, broad: 1.13
  };
  function measures(look) {
    look = look || {};
    var s = LOOKS[look.sex] || LOOKS.man;
    return { tall: LOOKS[look.height] || 1, wide: (LOOKS[look.build] || 1), sh: s.sh, hip: s.hip, waist: s.waist, bust: s.bust, limb: s.limb };
  }

  /* cap = a rounded stick from a to b with two thicknesses, ball = a stretched ball. Last number: how softly it melts into the rest. */
  function shapes(m) {
    var W = m.wide, L = m.limb * m.wide, S = m.sh, H = m.hip, T = m.tall;
    var sx = 0.214 * S * (0.5 + 0.5 * W), hx = 0.088 * H;
    var list = [
      ['ball', 0, 1.642, 0.006, 0.076, 0.094, 0.088, 0.001],                       /* head */
      ['ball', 0, 1.596, 0.028, 0.058, 0.060, 0.062, 0.030],                       /* jaw */
      ['cap', 0, 1.440, -0.014, 0, 1.575, -0.006, 0.056 * W, 0.050 * W, 0.020],    /* neck */
      ['ball', 0, 1.300, -0.004, 0.168 * S * W, 0.170, 0.112 * W * m.bust, 0.030], /* rib cage */
      ['ball', 0, 1.100, 0.002, 0.136 * m.waist * W, 0.150, 0.096 * W, 0.050],     /* belly */
      ['ball', 0, 0.960, -0.004, 0.136 * H * W, 0.105, 0.098 * W, 0.050],          /* pelvis */
      ['cap', 0, 1.480, -0.030, sx - 0.045, 1.440, -0.016, 0.042 * W, 0.036 * W, 0.040], /* neck to shoulder */
      ['ball', sx, 1.408, -0.006, 0.062 * L, 0.068, 0.064 * L, 0.025],             /* shoulder */
      ['cap', sx + 0.008, 1.380, -0.006, sx + 0.056, 1.115, -0.016, 0.050 * L, 0.040 * L, 0.020], /* upper arm */
      ['ball', sx + 0.028, 1.262, 0.014, 0.038 * L, 0.085, 0.040 * L, 0.020],      /* biceps */
      ['ball', sx + 0.034, 1.250, -0.034, 0.036 * L, 0.090, 0.036 * L, 0.020],     /* triceps */
      ['cap', sx + 0.056, 1.115, -0.016, sx + 0.098, 0.875, 0.030, 0.042 * L, 0.027 * L, 0.015], /* forearm */
      ['ball', sx + 0.107, 0.790, 0.046, 0.021, 0.060, 0.036, 0.020],              /* hand */
      ['ball', 0.082 * S, 1.335, 0.058 * m.bust, 0.090 * S * W, 0.060, 0.042 * W * m.bust, 0.035], /* chest muscle */
      ['ball', 0.116 * S, 1.245, -0.048, 0.064 * W, 0.135, 0.058 * W, 0.040],      /* side of the back */
      ['ball', hx * 0.85, 0.925, -0.050, 0.072 * H * W, 0.080, 0.064 * W, 0.030],  /* buttock */
      ['cap', hx, 0.890, 0.000, hx + 0.004, 0.500, 0.008, 0.081 * L * H, 0.055 * L, 0.030], /* thigh */
      ['ball', hx + 0.008, 0.720, 0.034, 0.058 * L, 0.170, 0.052 * L, 0.030],      /* front of thigh */
      ['ball', hx + 0.004, 0.700, -0.030, 0.052 * L, 0.150, 0.048 * L, 0.030],     /* back of thigh */
      ['cap', hx + 0.004, 0.500, 0.008, hx + 0.004, 0.085, -0.012, 0.051 * L, 0.034 * L, 0.020], /* shin */
      ['ball', hx + 0.006, 0.365, -0.036, 0.050 * L, 0.110, 0.050 * L, 0.025],     /* calf */
      ['ball', hx + 0.006, 0.031, 0.045, 0.042, 0.030, 0.100, 0.020]               /* foot */
    ];
    return { list: list, tall: T, sx: sx, hx: hx };
  }

  /* Where each muscle is painted: [key, x, y, z, reach x, reach y, reach z, facing x, facing y, facing z].
     "Facing" keeps a muscle on one side of the body (0 0 0 = all round). */
  function muscles(b, m) {
    var sx = b.sx, hx = b.hx, W = m.wide;
    return [
      ['chest', 0.086 * m.sh, 1.332, 0.070, 0.090 * W, 0.070, 0.080, 0, 0, 1],
      ['shoulders', sx + 0.004, 1.412, -0.006, 0.070 * W, 0.076, 0.085, 0, 0, 0],
      ['biceps', sx + 0.028, 1.250, 0.022, 0.052 * W, 0.098, 0.052, -0.2, 0, 1],
      ['triceps', sx + 0.034, 1.245, -0.034, 0.052 * W, 0.105, 0.052, 0.2, 0, -1],
      ['forearms', sx + 0.074, 1.000, 0.006, 0.050 * W, 0.105, 0.058, 0, 0, 0],
      ['core', 0.039, 1.205, 0.085, 0.037, 0.039, 0.070, 0, 0, 1],
      ['core', 0.038, 1.122, 0.085, 0.036, 0.039, 0.070, 0, 0, 1],
      ['core', 0.037, 1.040, 0.085, 0.035, 0.039, 0.070, 0, 0, 1],
      ['core', 0, 0.955, 0.080, 0.058, 0.042, 0.070, 0, 0, 1],
      ['obliques', 0.122 * W, 1.090, 0.020, 0.062, 0.115, 0.085, 1, 0, 0.3],
      ['upperback', 0, 1.425, -0.075, 0.140 * m.sh * W, 0.085, 0.080, 0, 0.2, -1],
      ['upperback', 0.104 * m.sh, 1.238, -0.075, 0.090 * W, 0.120, 0.080, 0.2, 0, -1],
      ['lowerback', 0.034, 1.050, -0.085, 0.038, 0.085, 0.070, 0, 0, -1],
      ['glutes', hx * 0.85, 0.922, -0.064, 0.086 * m.hip * W, 0.086, 0.085, 0, 0, -1],
      ['quads', hx + 0.012, 0.700, 0.040, 0.072 * W, 0.205, 0.080, 0.3, 0, 1],
      ['hamstrings', hx + 0.004, 0.680, -0.040, 0.066 * W, 0.170, 0.075, 0, 0, -1],
      ['innerthighs', hx - 0.045, 0.740, 0.000, 0.055, 0.140, 0.065, -1, 0, 0.1],
      ['calves', hx + 0.006, 0.355, -0.038, 0.056 * W, 0.125, 0.062, 0, 0, -1]
    ];
  }

  /* ---------- from shapes to a surface ---------- */
  function field(b) {
    var P = [], T = b.tall, n = b.list.length, i;
    for (i = 0; i < n; i++) {
      var s = b.list[i];
      if (s[0] === 'cap') P.push(0, s[1], s[2] * T, s[3], s[4], s[5] * T, s[6], s[7], s[8], s[9]);
      else P.push(1, s[1], s[2] * T, s[3], s[4], s[5] * (s[2] > 1.5 ? 1 : T), s[6], s[7], 0, 0);
    }
    /* keep the head its own size on a taller or shorter body */
    return function (x, y, z) {
      x = x < 0 ? -x : x;
      var d = 9, o, di, k, h;
      for (o = 0; o < P.length; o += 10) {
        if (P[o] === 0) {
          var ax = P[o + 1], ay = P[o + 2], az = P[o + 3], bx = P[o + 4] - ax, by = P[o + 5] - ay, bz = P[o + 6] - az;
          var px = x - ax, py = y - ay, pz = z - az, t = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz);
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          px -= bx * t; py -= by * t; pz -= bz * t;
          di = Math.sqrt(px * px + py * py + pz * pz) - (P[o + 7] + (P[o + 8] - P[o + 7]) * t); k = P[o + 9];
        } else {
          var qx = (x - P[o + 1]) / P[o + 4], qy = (y - P[o + 2]) / P[o + 5], qz = (z - P[o + 3]) / P[o + 6];
          var k0 = Math.sqrt(qx * qx + qy * qy + qz * qz);
          qx /= P[o + 4]; qy /= P[o + 5]; qz /= P[o + 6];
          var k1 = Math.sqrt(qx * qx + qy * qy + qz * qz);
          di = k1 > 0 ? k0 * (k0 - 1) / k1 : -Math.min(P[o + 4], P[o + 5], P[o + 6]); k = P[o + 7];
        }
        h = k - Math.abs(d - di); h = h > 0 ? h / k : 0;
        d = (d < di ? d : di) - h * h * k * 0.25;
      }
      return d;
    };
  }

  function surface(look) {
    var m = measures(look), b = shapes(m), f = field(b), ms = muscles(b, m), T = b.tall;
    var h = 0.013, top = 1.76 * T + 0.02;
    var hw = Math.ceil((b.sx + 0.19) / h), nx = hw * 2 + 1, ny = Math.ceil((top + 0.03) / h) + 1, nz = Math.ceil(0.36 / h) + 1;
    var x0 = -hw * h, y0 = -0.02, z0 = -0.17;
    var F = new Float32Array(nx * ny * nz), i, j, k;
    for (k = 0; k < nz; k++) for (j = 0; j < ny; j++) for (i = hw; i < nx; i++) {
      var v = f(x0 + i * h, y0 + j * h, z0 + k * h), row = (k * ny + j) * nx;
      F[row + i] = v; F[row + nx - 1 - i] = v;
    }
    /* one point in every little box the surface passes through */
    var cx = nx - 1, cy = ny - 1, cz = nz - 1, cell = new Int32Array(cx * cy * cz), pos = [], count = 0;
    var EA = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7], c = new Float32Array(8);
    for (k = 0; k < cz; k++) for (j = 0; j < cy; j++) for (i = 0; i < cx; i++) {
      var mask = 0, q;
      for (q = 0; q < 8; q++) { c[q] = F[((k + (q >> 2)) * ny + j + ((q >> 1) & 1)) * nx + i + (q & 1)]; if (c[q] < 0) mask |= 1 << q; }
      var id = (k * cy + j) * cx + i;
      if (mask === 0 || mask === 255) { cell[id] = -1; continue; }
      var px = 0, py = 0, pz = 0, hits = 0;
      for (q = 0; q < 24; q += 2) {
        var a = EA[q], e = EA[q + 1];
        if ((c[a] < 0) === (c[e] < 0)) continue;
        var t = c[a] / (c[a] - c[e]);
        px += (a & 1) + ((e & 1) - (a & 1)) * t; py += ((a >> 1) & 1) + (((e >> 1) & 1) - ((a >> 1) & 1)) * t; pz += (a >> 2) + ((e >> 2) - (a >> 2)) * t; hits++;
      }
      cell[id] = count++;
      pos.push(x0 + (i + px / hits) * h, y0 + (j + py / hits) * h, z0 + (k + pz / hits) * h);
    }
    if (count > 65535) return null;
    /* settle each point on the surface and find which way it faces */
    var V = new Float32Array(count * 6), g = 0.004, o, n;
    for (n = 0; n < count; n++) {
      var x = pos[n * 3], y = pos[n * 3 + 1], z = pos[n * 3 + 2], pass;
      var gx, gy, gz, len;
      for (pass = 0; pass < 2; pass++) {
        gx = f(x + g, y, z) - f(x - g, y, z); gy = f(x, y + g, z) - f(x, y - g, z); gz = f(x, y, z + g) - f(x, y, z - g);
        len = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= len; gy /= len; gz /= len;
        if (pass === 0) { var d = f(x, y, z); x -= gx * d; y -= gy * d; z -= gz * d; }
      }
      if (Math.abs(x) < h * 0.5) gx = 0;
      o = n * 6; V[o] = x; V[o + 1] = y; V[o + 2] = z; V[o + 3] = gx; V[o + 4] = gy; V[o + 5] = gz;
    }
    /* join the points into triangles */
    var I = [], step = [1, cx, cx * cy];
    function tri(a, e, q) {
      a *= 6; e *= 6; q *= 6;
      var ux = V[e] - V[a], uy = V[e + 1] - V[a + 1], uz = V[e + 2] - V[a + 2], vx = V[q] - V[a], vy = V[q + 1] - V[a + 1], vz = V[q + 2] - V[a + 2];
      var flip = (uy * vz - uz * vy) * (V[a + 3] + V[e + 3] + V[q + 3]) + (uz * vx - ux * vz) * (V[a + 4] + V[e + 4] + V[q + 4]) + (ux * vy - uy * vx) * (V[a + 5] + V[e + 5] + V[q + 5]) < 0;
      if (flip) I.push(a / 6, q / 6, e / 6); else I.push(a / 6, e / 6, q / 6);
    }
    for (k = 0; k < cz; k++) for (j = 0; j < cy; j++) for (i = 0; i < cx; i++) {
      var here = F[(k * ny + j) * nx + i] < 0, at = [i, j, k], idc = (k * cy + j) * cx + i;
      for (var ax2 = 0; ax2 < 3; ax2++) {
        var b1 = (ax2 + 1) % 3, b2 = (ax2 + 2) % 3;
        if (at[b1] === 0 || at[b2] === 0) continue;
        var there = F[((k + (ax2 === 2 ? 1 : 0)) * ny + j + (ax2 === 1 ? 1 : 0)) * nx + i + (ax2 === 0 ? 1 : 0)] < 0;
        if (here === there) continue;
        var v0 = cell[idc], v1 = cell[idc - step[b1]], v2 = cell[idc - step[b1] - step[b2]], v3 = cell[idc - step[b2]];
        if (v0 < 0 || v1 < 0 || v2 < 0 || v3 < 0) continue;
        tri(v0, v1, v2); tri(v0, v2, v3);
      }
    }
    /* the muscles, ready for the drawing step: middle, reach and facing of each, stretched with the body */
    var N = ms.length, mc = new Float32Array(N * 3), mr = new Float32Array(N * 3), mf = new Float32Array(N * 3), mk = [];
    for (n = 0; n < N; n++) {
      var M = ms[n], fl = Math.sqrt(M[7] * M[7] + M[8] * M[8] + M[9] * M[9]) || 1;
      mc[n * 3] = M[1]; mc[n * 3 + 1] = M[2] * T; mc[n * 3 + 2] = M[3];
      mr[n * 3] = 1 / M[4]; mr[n * 3 + 1] = 1 / (M[5] * T); mr[n * 3 + 2] = 1 / M[6];
      mf[n * 3] = M[7] / fl; mf[n * 3 + 1] = M[8] / fl; mf[n * 3 + 2] = M[9] / fl;
      mk.push(KEYS.indexOf(M[0]));
    }
    return { V: V, I: new Uint16Array(I), top: top - 0.02, mc: mc, mr: mr, mf: mf, mk: mk };
  }

  /* ---------- drawing ---------- */
  var PADS = 18;   /* how many painted patches MUSCLES gives back */
  var VS = 'attribute vec3 p;attribute vec3 n;uniform mat4 view;uniform mat3 turn;uniform float grow;varying vec3 vn;varying vec3 vm;varying vec3 vp;' +
    'void main(){gl_Position=view*vec4(p+n*grow,1.);vn=turn*n;vm=n;vp=p;}';
  var FS = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
    'varying vec3 vn;varying vec3 vm;varying vec3 vp;uniform vec4 ink;uniform vec3 skin;uniform vec3 mc[' + PADS + '];uniform vec3 mr[' + PADS + '];uniform vec3 mf[' + PADS + '];uniform vec3 mcol[' + PADS + '];' +
    'void main(){if(ink.a>.5){gl_FragColor=vec4(ink.rgb,1.);return;}' +
    'vec3 q=vec3(abs(vp.x),vp.y,vp.z);vec3 nm=normalize(vm);nm.x*=vp.x<0.?-1.:1.;vec3 pc=skin;float best=0.;' +
    'for(int i=0;i<' + PADS + ';i++){float r=length((q-mc[i])*mr[i]);if(r<1.){float w=1.-smoothstep(.84,1.,r);if(dot(mf[i],mf[i])>.5)w*=smoothstep(.05,.38,dot(nm,mf[i]));if(w>best){best=w;pc=mcol[i];}}}' +
    'vec3 n=normalize(vn);float d=dot(n,normalize(vec3(-.45,.55,.7)))*.5+.5;' +
    'float s=mix(.76,1.,smoothstep(.3,.72,d));float e=smoothstep(.0,.42,n.z);vec3 c=mix(skin,pc,best)*s*mix(.84,1.,e);' +
    'c+=vec3(1.)*pow(max(dot(n,normalize(vec3(-.3,.45,1.))),0.),26.)*.2;gl_FragColor=vec4(c,1.);}';

  function mount(el, opt) {
    opt = opt || {};
    if (!el || !root.WebGLRenderingContext) return null;
    var canvas = document.createElement('canvas'), gl;
    try { gl = canvas.getContext('webgl', { antialias: true, alpha: true }) || canvas.getContext('experimental-webgl'); } catch (e) { gl = null; }
    if (!gl) return null;
    canvas.className = 'body3d';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', opt.label || 'A figure showing which muscles were worked');
    canvas.tabIndex = 0;
    el.appendChild(canvas);

    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var prog = gl.createProgram(), buf = gl.createBuffer(), ibuf = gl.createBuffer(), mesh = null, alive = true;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { el.removeChild(canvas); return null; }
    gl.useProgram(prog);
    var U = {}; ['view', 'turn', 'grow', 'skin', 'ink', 'mc', 'mr', 'mf', 'mcol'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    var A = { p: gl.getAttribLocation(prog, 'p'), n: gl.getAttribLocation(prog, 'n') };

    var still = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var yaw = -0.55, vel = 0, auto = !still, held = false, seen = true, raf = 0, last = 0, dirty = true;
    var want = new Float32Array(14), have = new Float32Array(14), cols = new Float32Array(PADS * 3);

    function load(l) { for (var i = 0; i < 14; i++) { var v = l && +l[KEYS[i]]; want[i] = v > 0 ? Math.min(1, v) : 0; if (still) have[i] = want[i]; } }
    function build(look) {
      mesh = surface(look);
      if (!mesh) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, mesh.V, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.I, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(A.p); gl.vertexAttribPointer(A.p, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(A.n); gl.vertexAttribPointer(A.n, 3, gl.FLOAT, false, 24, 12);
      gl.uniform3fv(U.mc, mesh.mc); gl.uniform3fv(U.mr, mesh.mr); gl.uniform3fv(U.mf, mesh.mf);
    }
    function size() {
      var r = canvas.getBoundingClientRect(), dpr = Math.min(root.devicePixelRatio || 1, 2), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; dirty = true; }
    }
    function draw() {
      if (!mesh || mesh.mk.length !== PADS || !canvas.width) return;
      var w = canvas.width, h = canvas.height, cy = Math.cos(yaw), sy = Math.sin(yaw), tilt = 0.09, ct = Math.cos(tilt), st = Math.sin(tilt);
      /* turn round the upright axis, then lean the view a little */
      var R = [cy, st * sy, -ct * sy, 0, ct, st, sy, -st * cy, ct * cy];
      var mid = mesh.top * 0.5, span = mesh.top * 0.5 + 0.07, f = 1 / Math.tan(0.19), dist = span * f, near = dist - 1, far = dist + 1;
      var tx = -(R[3] * mid), ty = -(R[4] * mid), tz = -(R[5] * mid) - dist, a = f * h / w, p22 = (far + near) / (near - far), p32 = 2 * far * near / (near - far);
      var Mv = [a * R[0], f * R[1], p22 * R[2], -R[2], a * R[3], f * R[4], p22 * R[5], -R[5], a * R[6], f * R[7], p22 * R[8], -R[8], a * tx, f * ty, p22 * tz + p32, -tz];
      for (var i = 0; i < PADS; i++) { var c = tint(have[mesh.mk[i]]); cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2]; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
      gl.uniformMatrix4fv(U.view, false, Mv); gl.uniformMatrix3fv(U.turn, false, R); gl.uniform3fv(U.skin, SKIN); gl.uniform3fv(U.mcol, cols);
      gl.cullFace(gl.FRONT); gl.uniform1f(U.grow, 0.0045); gl.uniform4f(U.ink, INK[0], INK[1], INK[2], 1);
      gl.drawElements(gl.TRIANGLES, mesh.I.length, gl.UNSIGNED_SHORT, 0);
      gl.cullFace(gl.BACK); gl.uniform1f(U.grow, 0); gl.uniform4f(U.ink, 0, 0, 0, 0);
      gl.drawElements(gl.TRIANGLES, mesh.I.length, gl.UNSIGNED_SHORT, 0);
    }
    function frame(now) {
      raf = 0;
      if (!alive) return;
      var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
      var moving = false, i;
      if (!held) {
        if (auto) { vel += (0.42 - vel) * Math.min(1, dt * 2.5); moving = true; }      /* about 15 seconds a turn */
        else if (Math.abs(vel) > 0.02) { vel *= Math.pow(0.04, dt); moving = true; } else vel = 0;
        yaw += vel * dt;
      }
      for (i = 0; i < 14; i++) if (have[i] !== want[i]) { var d = want[i] - have[i]; have[i] = Math.abs(d) < 0.004 ? want[i] : have[i] + d * Math.min(1, dt * 5); moving = true; }
      if (moving || dirty) { dirty = false; draw(); }
      if ((moving || held) && seen && !document.hidden) raf = root.requestAnimationFrame(frame);
    }
    function wake() { if (alive && !raf) { last = root.performance.now(); raf = root.requestAnimationFrame(frame); } }

    /* a finger stops it and turns it */
    var px = 0, pt = 0, pid = null;
    function down(e) { if (pid !== null) return; pid = e.pointerId; held = true; auto = false; vel = 0; px = e.clientX; pt = e.timeStamp; try { canvas.setPointerCapture(pid); } catch (x) {} said(); wake(); }
    function move(e) {
      if (e.pointerId !== pid) return;
      var dx = e.clientX - px, dt = Math.max(1, e.timeStamp - pt) / 1000, k = 5.2 / (canvas.clientWidth || 300);
      yaw += dx * k; vel = vel * 0.6 + (dx * k / dt) * 0.4; if (vel > 9) vel = 9; if (vel < -9) vel = -9;
      px = e.clientX; pt = e.timeStamp; dirty = true;
    }
    function up(e) { if (e.pointerId !== pid) return; pid = null; held = false; if (still || e.timeStamp - pt > 120) vel = 0; wake(); }
    function key(e) { var d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (!d) return; e.preventDefault(); auto = false; vel = 0; yaw += d * 0.26; dirty = true; said(); wake(); }
    function vis() { wake(); }
    function said() { if (opt.onspin) opt.onspin(auto); }
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('keydown', key);
    document.addEventListener('visibilitychange', vis); root.addEventListener('resize', onsize);
    function onsize() { size(); wake(); }
    var io = root.IntersectionObserver ? new root.IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; if (seen) wake(); }) : null;
    if (io) io.observe(canvas);
    var ro = root.ResizeObserver ? new root.ResizeObserver(onsize) : null;
    if (ro) ro.observe(canvas);

    load(opt.load);
    /* the surface takes a moment to work out, so let the page show first */
    var t0 = root.setTimeout(function () { if (!alive) return; build(opt.look); size(); dirty = true; canvas.classList.add('on'); wake(); }, 30);

    return {
      set: function (o) { if (!alive || !o) return; if (o.look) { build(o.look); dirty = true; } if (o.load) load(o.load); wake(); },
      spin: function (on) { if (on === undefined) return auto; auto = !!on; if (!auto) vel = 0; said(); wake(); return auto; },
      destroy: function () {
        if (!alive) return; alive = false;
        root.clearTimeout(t0); if (raf) root.cancelAnimationFrame(raf);
        document.removeEventListener('visibilitychange', vis); root.removeEventListener('resize', onsize);
        if (io) io.disconnect(); if (ro) ro.disconnect();
        gl.deleteBuffer(buf); gl.deleteBuffer(ibuf); gl.deleteProgram(prog);
        var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      }
    };
  }

  root.PlekoBody = { mount: mount, keys: KEYS.slice(), tint: tint };
})(window);
