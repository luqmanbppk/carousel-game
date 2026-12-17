/* Carousel Pengetahuan — mesin 3D WebGL ringan (tanpa library eksternal) */
(function () {
  'use strict';
  const CP = (window.CP = window.CP || {});

  /* ------------------------------------------------------------ math */
  function m4() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; }
  function mul(out, a, b) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3], a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7],
      a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11], a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    for (let i = 0; i < 4; i++) {
      const b0 = b[i * 4], b1 = b[i * 4 + 1], b2 = b[i * 4 + 2], b3 = b[i * 4 + 3];
      out[i * 4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
      out[i * 4 + 1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
      out[i * 4 + 2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
      out[i * 4 + 3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    }
    return out;
  }
  function translate(a, x, y, z) {
    a[12] += a[0] * x + a[4] * y + a[8] * z; a[13] += a[1] * x + a[5] * y + a[9] * z;
    a[14] += a[2] * x + a[6] * y + a[10] * z; a[15] += a[3] * x + a[7] * y + a[11] * z; return a;
  }
  function rotX(a, r) {
    const s = Math.sin(r), c = Math.cos(r);
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7], a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    a[4] = a10 * c + a20 * s; a[5] = a11 * c + a21 * s; a[6] = a12 * c + a22 * s; a[7] = a13 * c + a23 * s;
    a[8] = a20 * c - a10 * s; a[9] = a21 * c - a11 * s; a[10] = a22 * c - a12 * s; a[11] = a23 * c - a13 * s; return a;
  }
  function rotY(a, r) {
    const s = Math.sin(r), c = Math.cos(r);
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3], a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    a[0] = a00 * c - a20 * s; a[1] = a01 * c - a21 * s; a[2] = a02 * c - a22 * s; a[3] = a03 * c - a23 * s;
    a[8] = a00 * s + a20 * c; a[9] = a01 * s + a21 * c; a[10] = a02 * s + a22 * c; a[11] = a03 * s + a23 * c; return a;
  }
  function rotZ(a, r) {
    const s = Math.sin(r), c = Math.cos(r);
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3], a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    a[0] = a00 * c + a10 * s; a[1] = a01 * c + a11 * s; a[2] = a02 * c + a12 * s; a[3] = a03 * c + a13 * s;
    a[4] = a10 * c - a00 * s; a[5] = a11 * c - a01 * s; a[6] = a12 * c - a02 * s; a[7] = a13 * c - a03 * s; return a;
  }
  function scale(a, x, y, z) {
    for (let i = 0; i < 4; i++) { a[i] *= x; a[4 + i] *= y; a[8 + i] *= z; } return a;
  }
  function perspective(out, fovy, asp, n, f) {
    const t = 1 / Math.tan(fovy / 2), nf = 1 / (n - f);
    out.fill(0); out[0] = t / asp; out[5] = t; out[10] = (f + n) * nf; out[11] = -1; out[14] = 2 * f * n * nf; return out;
  }
  function lookAt(out, e, c, up) {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
    let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
    l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
    out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
    out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
    out[12] = -(xx * e[0] + xy * e[1] + xz * e[2]);
    out[13] = -(yx * e[0] + yy * e[1] + yz * e[2]);
    out[14] = -(zx * e[0] + zy * e[1] + zz * e[2]); out[15] = 1; return out;
  }
  /* chainable transform: X().t(..).ry(..).s(..).m */
  class X {
    constructor(m) { this.m = m ? Float32Array.from(m) : m4(); }
    t(x, y, z) { translate(this.m, x, y, z); return this; }
    rx(a) { rotX(this.m, a); return this; }
    ry(a) { rotY(this.m, a); return this; }
    rz(a) { rotZ(this.m, a); return this; }
    s(x, y, z) { if (y === undefined) { y = z = x; } scale(this.m, x, y, z); return this; }
    c() { return new X(this.m); }
  }
  const Xf = (m) => new X(m);

  function hex(h, a) {
    if (Array.isArray(h)) return [h[0], h[1], h[2], a === undefined ? (h[3] || 0) : a];
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, a || 0];
  }
  function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, (a[3] || 0) + ((b[3] || 0) - (a[3] || 0)) * t]; }
  function shade(c, k) { return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k), c[3] || 0]; }

  /* ------------------------------------------------------------ geometry */
  // each primitive returns {p:[], n:[], c:[]} triangle lists
  function colAt(col, i, j) { return typeof col === 'function' ? col(i, j) : col; }
  function pushV(g, x, y, z, nx, ny, nz, c) { g.p.push(x, y, z); g.n.push(nx, ny, nz); g.c.push(c[0], c[1], c[2], c[3] || 0); }

  // profile: [[r,y],...]; revolution around Y.  x = r*sin(t), z = r*cos(t)
  function lathe(profile, seg, col, o) {
    o = o || {};
    const a0 = o.a0 || 0, a1 = o.a1 === undefined ? Math.PI * 2 : o.a1;
    const g = { p: [], n: [], c: [] };
    const np = profile.length;
    const segN = [];
    for (let i = 0; i < np - 1; i++) {
      const dr = profile[i + 1][0] - profile[i][0], dy = profile[i + 1][1] - profile[i][1];
      const l = Math.hypot(dr, dy) || 1; segN.push([dy / l, -dr / l]);
    }
    const vN = [];
    for (let i = 0; i < np; i++) {
      if (o.smooth) {
        const A = segN[Math.max(0, i - 1)], B = segN[Math.min(np - 2, i)];
        const x = A[0] + B[0], y = A[1] + B[1], l = Math.hypot(x, y) || 1; vN.push([x / l, y / l]);
      }
    }
    for (let i = 0; i < np - 1; i++) {
      const [r0, y0] = profile[i], [r1, y1] = profile[i + 1];
      for (let j = 0; j < seg; j++) {
        const t0 = a0 + (a1 - a0) * j / seg, t1 = a0 + (a1 - a0) * (j + 1) / seg;
        const c = colAt(col, i, j);
        const s0 = Math.sin(t0), c0 = Math.cos(t0), s1 = Math.sin(t1), c1 = Math.cos(t1);
        let n0a, n0b, n1a, n1b; // normals [radial, y]
        if (o.smooth) { n0a = vN[i]; n1a = vN[i + 1]; } else { n0a = n1a = segN[i]; }
        n0b = n0a; n1b = n1a;
        const fs = o.facet ? Math.sin((t0 + t1) / 2) : null, fc = o.facet ? Math.cos((t0 + t1) / 2) : null;
        const S0 = o.facet ? fs : s0, C0 = o.facet ? fc : c0, S1 = o.facet ? fs : s1, C1 = o.facet ? fc : c1;
        const P = [
          [r0 * s0, y0, r0 * c0, n0a[0] * S0, n0a[1], n0a[0] * C0],
          [r0 * s1, y0, r0 * c1, n0b[0] * S1, n0b[1], n0b[0] * C1],
          [r1 * s1, y1, r1 * c1, n1b[0] * S1, n1b[1], n1b[0] * C1],
          [r1 * s0, y1, r1 * c0, n1a[0] * S0, n1a[1], n1a[0] * C0]
        ];
        const tri = (a, b, d) => { for (const v of [P[a], P[b], P[d]]) pushV(g, v[0], v[1], v[2], v[3], v[4], v[5], c); };
        if (!(r0 === 0 && r1 === 0)) {
          if (r0 !== 0) tri(0, 1, 2);
          if (r1 !== 0) tri(0, 2, 3);
        }
      }
    }
    return g;
  }
  function cyl(rt, rb, h, seg, col, o) {
    o = o || {};
    const prof = [];
    if (o.bottom !== false && rb > 0) prof.push([0, -h / 2]);
    prof.push([rb, -h / 2], [rt, h / 2]);
    if (o.top !== false && rt > 0) prof.push([0, h / 2]);
    return lathe(prof, seg, col, o);
  }
  function sphere(r, ws, hs, col, o) {
    o = o || {};
    const prof = [];
    const p0 = o.phi0 === undefined ? 0 : o.phi0, p1 = o.phi1 === undefined ? Math.PI : o.phi1;
    for (let i = 0; i <= hs; i++) {
      const ph = p0 + (p1 - p0) * i / hs; // from bottom
      prof.push([Math.max(0, Math.sin(ph) * r), -Math.cos(ph) * r]);
    }
    return lathe(prof, ws, col, Object.assign({ smooth: true }, o));
  }
  function torus(R, r, seg, tseg, col, o) {
    o = o || {};
    const prof = [];
    for (let i = 0; i <= tseg; i++) { const a = -Math.PI + Math.PI * 2 * i / tseg; prof.push([R + Math.cos(a) * r, Math.sin(a) * r]); }
    return lathe(prof, seg, col, Object.assign({ smooth: true }, o));
  }
  function box(w, h, d, col) {
    const g = { p: [], n: [], c: [] }, x = w / 2, y = h / 2, z = d / 2;
    const F = [
      [[x, -y, -z], [x, y, -z], [x, y, z], [x, -y, z], [1, 0, 0]],
      [[-x, -y, z], [-x, y, z], [-x, y, -z], [-x, -y, -z], [-1, 0, 0]],
      [[-x, y, -z], [-x, y, z], [x, y, z], [x, y, -z], [0, 1, 0]],
      [[-x, -y, z], [-x, -y, -z], [x, -y, -z], [x, -y, z], [0, -1, 0]],
      [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z], [0, 0, 1]],
      [[x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z], [0, 0, -1]]
    ];
    F.forEach((f, i) => {
      const c = colAt(col, i, 0), n = f[4];
      for (const k of [0, 1, 2, 0, 2, 3]) pushV(g, f[k][0], f[k][1], f[k][2], n[0], n[1], n[2], c);
    });
    return g;
  }
  // flat polygon in XY plane (z=0) as triangle fan, double sided
  function poly(pts, col, double) {
    const g = { p: [], n: [], c: [] };
    for (let i = 1; i < pts.length - 1; i++) {
      for (const k of [0, i, i + 1]) pushV(g, pts[k][0], pts[k][1], 0, 0, 0, 1, col);
      if (double !== false) for (const k of [0, i + 1, i]) pushV(g, pts[k][0], pts[k][1], -0.001, 0, 0, -1, col);
    }
    return g;
  }

  class GB {
    constructor() { this.d = []; this.count = 0; }
    add(g, m) {
      m = m ? (m.m || m) : null;
      const d = this.d, P = g.p, N = g.n, Cc = g.c;
      let ax, ay, az, bx, by, bz, cx, cy, cz, sg = 1;
      if (m) {
        // columns
        const a = [m[0], m[1], m[2]], b = [m[4], m[5], m[6]], c = [m[8], m[9], m[10]];
        bx = b[1] * c[2] - b[2] * c[1]; by = b[2] * c[0] - b[0] * c[2]; bz = b[0] * c[1] - b[1] * c[0]; // b x c
        cx = c[1] * a[2] - c[2] * a[1]; cy = c[2] * a[0] - c[0] * a[2]; cz = c[0] * a[1] - c[1] * a[0]; // c x a
        ax = a[1] * b[2] - a[2] * b[1]; ay = a[2] * b[0] - a[0] * b[2]; az = a[0] * b[1] - a[1] * b[0]; // a x b
        sg = (a[0] * bx + a[1] * by + a[2] * bz) < 0 ? -1 : 1;
      }
      for (let i = 0, v = 0; i < P.length; i += 3, v += 4) {
        let x = P[i], y = P[i + 1], z = P[i + 2], nx = N[i], ny = N[i + 1], nz = N[i + 2];
        if (m) {
          const X0 = m[0] * x + m[4] * y + m[8] * z + m[12], Y0 = m[1] * x + m[5] * y + m[9] * z + m[13], Z0 = m[2] * x + m[6] * y + m[10] * z + m[14];
          x = X0; y = Y0; z = Z0;
          const nX = (nx * bx + ny * cx + nz * ax) * sg, nY = (nx * by + ny * cy + nz * ay) * sg, nZ = (nx * bz + ny * cz + nz * az) * sg;
          const l = Math.hypot(nX, nY, nZ) || 1; nx = nX / l; ny = nY / l; nz = nZ / l;
        }
        d.push(x, y, z, nx, ny, nz, Cc[v], Cc[v + 1], Cc[v + 2], Cc[v + 3]);
      }
      this.count = d.length / 10;
      return this;
    }
  }
  /* textured quads builder: x,y,z,u,v */
  class TB {
    constructor() { this.d = []; this.count = 0; }
    quad(m, w, h, u0, v0, u1, v1) { // quad in local XY plane centered, facing +Z
      m = m ? (m.m || m) : m4();
      u0 = u0 === undefined ? 0 : u0; v0 = v0 === undefined ? 0 : v0; u1 = u1 === undefined ? 1 : u1; v1 = v1 === undefined ? 1 : v1;
      const x = w / 2, y = h / 2;
      const V = [[-x, -y, u0, v1], [x, -y, u1, v1], [x, y, u1, v0], [-x, y, u0, v0]];
      for (const k of [0, 1, 2, 0, 2, 3]) {
        const [a, b, u, v] = V[k];
        this.d.push(m[0] * a + m[4] * b + m[12], m[1] * a + m[5] * b + m[13], m[2] * a + m[6] * b + m[14], u, v);
      }
      this.count = this.d.length / 5; return this;
    }
  }

  /* ------------------------------------------------------------ shaders */
  const HP = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  const LIT_VS = `attribute vec3 p;attribute vec3 n;attribute vec4 c;uniform mat4 vp,mdl;varying vec3 vN;varying vec4 vC;varying vec3 vW;
void main(){vec4 w=mdl*vec4(p,1.0);vW=w.xyz;vN=(mdl*vec4(n,0.0)).xyz;vC=c;gl_Position=vp*w;}`;
  const LIT_FS = HP + `uniform vec3 sunDir,sunCol,skyCol,gndCol,fogCol,eye;uniform vec2 fog;uniform vec4 tint,fx;varying vec3 vN;varying vec4 vC;varying vec3 vW;
void main(){vec3 N=normalize(vN);float d=max(dot(N,sunDir),0.0);float h=N.y*0.5+0.5;vec3 base=vC.rgb*tint.rgb;
vec3 lit=base*(mix(gndCol,skyCol,h)+sunCol*d);vec3 V=normalize(eye-vW);float rim=pow(1.0-max(dot(N,V),0.0),3.0);lit+=rim*skyCol*0.16;
vec3 col=mix(lit,base*fx.z,vC.a);float g=dot(col,vec3(0.299,0.587,0.114));col=mix(col,vec3(g)*0.85,fx.x);col=mix(col,vec3(1.0),fx.y);
float f=clamp((length(vW-eye)-fog.x)/(fog.y-fog.x),0.0,1.0);col=mix(col,fogCol,f*f*(1.0-0.6*vC.a));gl_FragColor=vec4(col,fx.w*tint.a);}`;
  const TEX_VS = `attribute vec3 p;attribute vec2 uv;uniform mat4 vp,mdl;varying vec2 vUv;varying vec3 vW;
void main(){vec4 w=mdl*vec4(p,1.0);vW=w.xyz;vUv=uv;gl_Position=vp*w;}`;
  const TEX_FS = HP + `uniform sampler2D tex;uniform vec4 tint;uniform vec3 eye,fogCol;uniform vec2 fog;varying vec2 vUv;varying vec3 vW;
void main(){vec4 t=texture2D(tex,vUv)*tint;if(t.a<0.02)discard;float f=clamp((length(vW-eye)-fog.x)/(fog.y-fog.x),0.0,1.0);t.rgb=mix(t.rgb,fogCol,f*f*0.4);gl_FragColor=t;}`;
  const PTS_VS = `attribute vec3 p;attribute vec4 c;attribute vec2 sz;uniform mat4 vp,mdl;uniform float time,scale,blink;uniform vec4 tint;varying vec4 vC;
void main(){vec4 w=mdl*vec4(p,1.0);gl_Position=vp*w;float b=1.0;
if(blink>1.5){b=0.3+0.7*step(0.5,fract(time*1.4+sz.y));}else if(blink>0.5){b=0.7+0.3*sin(time*5.0+sz.y*6.2831);}
gl_PointSize=clamp(sz.x*scale/gl_Position.w,1.0,200.0);vC=c*tint*vec4(b,b,b,1.0);}`;
  const PTS_FS = `precision mediump float;uniform float mode;varying vec4 vC;
void main(){vec2 q=gl_PointCoord*2.0-1.0;float r2=dot(q,q);if(r2>1.0)discard;
if(mode<0.5){float a=exp(-r2*3.5);float core=exp(-r2*30.0)*0.8;gl_FragColor=vec4((vC.rgb*a+vec3(core))*vC.a,1.0);}
else if(mode<1.5){gl_FragColor=vec4(vC.rgb,vC.a);} else {float a=smoothstep(1.0,0.3,r2);gl_FragColor=vec4(vC.rgb,vC.a*a);}}`;
  const SKY_VS = `attribute vec3 p;attribute vec3 n;attribute vec4 c;uniform mat4 vp;uniform vec3 eye;varying vec3 vD;
void main(){vD=p;gl_Position=vp*vec4(p*600.0+eye,1.0);}`;
  const SKY_FS = HP + `uniform vec3 top,hor,bot,sunDir,sunCol;uniform float stars,time;varying vec3 vD;
void main(){vec3 d=normalize(vD);float y=d.y;vec3 col=y>0.0?mix(hor,top,pow(min(y*1.5,1.0),0.65)):mix(hor,bot,min(-y*5.0,1.0));
float s=max(dot(d,sunDir),0.0);col+=sunCol*(pow(s,600.0)*1.4+pow(s,10.0)*0.22);
if(stars>0.0&&y>0.04){vec2 uv=vec2(atan(d.z,d.x)*38.0,asin(y)*48.0);vec2 cell=floor(uv);vec2 f=fract(uv)-0.5;
float h=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);float st=step(0.972,h)*smoothstep(0.28,0.0,length(f));
st*=0.55+0.45*sin(time*2.3+h*60.0);col+=vec3(st)*stars*smoothstep(0.04,0.35,y);}
gl_FragColor=vec4(col,1.0);}`;

  function compile(gl, vs, fs) {
    const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) + '\n' + s); return sh; };
    const pr = gl.createProgram();
    gl.attachShader(pr, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    const prog = { pr, a: {}, u: {} };
    const na = gl.getProgramParameter(pr, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < na; i++) { const info = gl.getActiveAttrib(pr, i); prog.a[info.name] = gl.getAttribLocation(pr, info.name); }
    const nu = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < nu; i++) { const info = gl.getActiveUniform(pr, i); prog.u[info.name] = gl.getUniformLocation(pr, info.name); }
    return prog;
  }

  /* ------------------------------------------------------------ renderer */
  class Renderer {
    constructor(canvas, opts) {
      opts = opts || {};
      this.canvas = canvas;
      const attrs = { antialias: opts.antialias !== false, alpha: !!opts.alpha, preserveDrawingBuffer: !!opts.preserve, powerPreference: 'high-performance', premultipliedAlpha: false };
      const gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs);
      if (!gl) throw new Error('WebGL tidak didukung');
      this.gl = gl;
      this.P = {
        lit: compile(gl, LIT_VS, LIT_FS), tex: compile(gl, TEX_VS, TEX_FS),
        pts: compile(gl, PTS_VS, PTS_FS), sky: compile(gl, SKY_VS, SKY_FS)
      };
      this.vp = m4(); this.view = m4(); this.proj = m4();
      this.eye = [0, 5, 10]; this.cur = null; this.time = 0;
      this.env = null; this.ptScale = 500; this.enabledAttr = new Set();
      this.skyMesh = this.mesh(new GB().add(sphere(1, 24, 14, [1, 1, 1, 1])));
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.CULL_FACE);
      this.w = canvas.width; this.h = canvas.height;
    }
    resize(w, h, dpr) {
      const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
      if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
      this.w = W; this.h = H;
    }
    mesh(gb) {
      const gl = this.gl, buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(gb.d), gl.STATIC_DRAW);
      return { buf, count: gb.count, kind: 'lit' };
    }
    texMesh(tb) {
      const gl = this.gl, buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(tb.d), gl.STATIC_DRAW);
      return { buf, count: tb.count, kind: 'tex' };
    }
    texture(canvas) {
      const gl = this.gl, t = gl.createTexture();
      t.pot = (canvas.width & (canvas.width - 1)) === 0 && (canvas.height & (canvas.height - 1)) === 0;
      this.updateTexture(t, canvas); return t;
    }
    updateTexture(t, canvas) {
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      if (t.pot) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
      else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    // points: data array of [x,y,z,r,g,b,a,size,phase]*
    points(cap, data) {
      const gl = this.gl, buf = gl.createBuffer();
      const arr = new Float32Array(cap * 9);
      if (data) arr.set(data.slice(0, cap * 9));
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, arr, data ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW);
      return { buf, data: arr, cap, count: data ? data.length / 9 : 0, kind: 'pts' };
    }
    updatePoints(pm, n) {
      const gl = this.gl; pm.count = n;
      gl.bindBuffer(gl.ARRAY_BUFFER, pm.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pm.data.subarray(0, n * 9));
    }
    setView(eye, target, fov, near, far) {
      this.eye = eye; this.fov = fov;
      perspective(this.proj, fov, this.w / this.h, near || 0.1, far || 900);
      lookAt(this.view, eye, target, [0, 1, 0]);
      mul(this.vp, this.proj, this.view);
      this.ptScale = this.h / (2 * Math.tan(fov / 2));
    }
    begin(env, time) {
      const gl = this.gl; this.env = env; this.time = time; this.cur = null;
      gl.viewport(0, 0, this.w, this.h);
      gl.clearColor(env.hor[0], env.hor[1], env.hor[2], 1);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      this.frameSet = {};
    }
    use(name) {
      const gl = this.gl, P = this.P[name];
      if (this.cur !== name) { gl.useProgram(P.pr); this.cur = name; }
      if (!this.frameSet[name]) {
        this.frameSet[name] = true; const u = P.u, e = this.env;
        if (u.vp) gl.uniformMatrix4fv(u.vp, false, this.vp);
        if (u.eye) gl.uniform3fv(u.eye, this.eye);
        if (u.fog) gl.uniform2f(u.fog, e.fog[0], e.fog[1]);
        if (u.fogCol) gl.uniform3fv(u.fogCol, e.fogCol);
        if (u.sunDir) gl.uniform3fv(u.sunDir, e.sunDir);
        if (u.sunCol) gl.uniform3fv(u.sunCol, e.sunCol);
        if (u.skyCol) gl.uniform3fv(u.skyCol, e.skyCol);
        if (u.gndCol) gl.uniform3fv(u.gndCol, e.gndCol);
        if (u.time) gl.uniform1f(u.time, this.time);
        if (u.scale) gl.uniform1f(u.scale, this.ptScale);
      }
      return P;
    }
    attribs(P, list, stride) {
      const gl = this.gl; let off = 0;
      const want = new Set();
      for (const [name, size] of list) {
        const loc = P.a[name];
        if (loc !== undefined && loc >= 0) { want.add(loc); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off); }
        off += size * 4;
      }
      for (const l of this.enabledAttr) if (!want.has(l)) gl.disableVertexAttribArray(l);
      this.enabledAttr = want;
    }
    blend(mode) {
      const gl = this.gl;
      if (mode === 'alpha') { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
      else if (mode === 'add') { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }
      else gl.disable(gl.BLEND);
    }
    drawSky(env) {
      const gl = this.gl, P = this.P.sky;
      if (this.cur !== 'sky') { gl.useProgram(P.pr); this.cur = 'sky'; }
      gl.uniformMatrix4fv(P.u.vp, false, this.vp); gl.uniform3fv(P.u.eye, this.eye);
      gl.uniform3fv(P.u.top, env.top); gl.uniform3fv(P.u.hor, env.hor); gl.uniform3fv(P.u.bot, env.bot);
      gl.uniform3fv(P.u.sunDir, env.sunDir); gl.uniform3fv(P.u.sunCol, env.sunDisc || env.sunCol);
      gl.uniform1f(P.u.stars, env.stars); gl.uniform1f(P.u.time, this.time);
      gl.depthMask(false); this.blend('none');
      gl.bindBuffer(gl.ARRAY_BUFFER, this.skyMesh.buf);
      this.attribs(P, [['p', 3], ['n', 3], ['c', 4]], 40);
      gl.drawArrays(gl.TRIANGLES, 0, this.skyMesh.count);
      gl.depthMask(true);
    }
    drawLit(mesh, model, o) {
      if (!mesh || !mesh.count) return;
      const gl = this.gl, P = this.use('lit');
      o = o || {};
      gl.uniformMatrix4fv(P.u.mdl, false, model || IDENT);
      const t = o.tint || WHITE; gl.uniform4f(P.u.tint, t[0], t[1], t[2], t[3] === undefined ? 1 : t[3]);
      gl.uniform4f(P.u.fx, o.gray || 0, o.flash || 0, o.glow || 1.25, o.alpha === undefined ? 1 : o.alpha);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
      this.attribs(P, [['p', 3], ['n', 3], ['c', 4]], 40);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    drawTex(mesh, tex, model, o) {
      if (!mesh || !mesh.count) return;
      const gl = this.gl, P = this.use('tex'); o = o || {};
      gl.uniformMatrix4fv(P.u.mdl, false, model || IDENT);
      const t = o.tint || WHITE; gl.uniform4f(P.u.tint, t[0], t[1], t[2], t[3] === undefined ? 1 : t[3]);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(P.u.tex, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
      this.attribs(P, [['p', 3], ['uv', 2]], 20);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    drawPts(pm, model, o) {
      if (!pm || !pm.count) return;
      const gl = this.gl, P = this.use('pts'); o = o || {};
      gl.uniformMatrix4fv(P.u.mdl, false, model || IDENT);
      const t = o.tint || WHITE; gl.uniform4f(P.u.tint, t[0], t[1], t[2], t[3] === undefined ? 1 : t[3]);
      gl.uniform1f(P.u.blink, o.blink || 0); gl.uniform1f(P.u.mode, o.mode || 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, pm.buf);
      this.attribs(P, [['p', 3], ['c', 4], ['sz', 2]], 36);
      gl.drawArrays(gl.POINTS, 0, pm.count);
    }
    // project world point to CSS pixels (returns null when behind camera)
    project(x, y, z, cssW, cssH) {
      const m = this.vp;
      const X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], W = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (W <= 0.1) return null;
      return [(X / W * 0.5 + 0.5) * cssW, (1 - (Y / W * 0.5 + 0.5)) * cssH, W];
    }
  }
  const IDENT = m4(), WHITE = [1, 1, 1, 1];

  /* ------------------------------------------------------------ canvas helpers */
  function canvas2d(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  function wrapLines(ctx, text, maxW) {
    const words = String(text).split(/\s+/); const lines = []; let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
    }
    if (cur) lines.push(cur); return lines;
  }
  // draws wrapped text fitted into box; returns font size used
  function fitText(ctx, text, x, y, w, h, o) {
    o = o || {};
    let size = o.max || 64; const min = o.min || 12, family = o.family || "'Fira Sans', sans-serif", weight = o.weight || '800';
    let lines;
    for (; size >= min; size -= 2) {
      ctx.font = `${weight} ${size}px ${family}`;
      lines = wrapLines(ctx, text, w);
      if (lines.length * size * (o.lh || 1.12) <= h && lines.every((l) => ctx.measureText(l).width <= w)) break;
    }
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const lh = size * (o.lh || 1.12), total = lines.length * lh;
    lines.forEach((l, i) => {
      const ly = y + h / 2 - total / 2 + lh * (i + 0.5);
      if (o.stroke) { ctx.lineWidth = o.strokeW || size * 0.16; ctx.strokeStyle = o.stroke; ctx.lineJoin = 'round'; ctx.strokeText(l, x + w / 2, ly); }
      ctx.fillStyle = o.color || '#fff'; ctx.fillText(l, x + w / 2, ly);
    });
    return size;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  CP.E = { m4, mul, translate, rotX, rotY, rotZ, scale, perspective, lookAt, Xf, X, hex, mixc, shade, lathe, cyl, sphere, torus, box, poly, GB, TB, Renderer, canvas2d, wrapLines, fitText, roundRect };
})();
