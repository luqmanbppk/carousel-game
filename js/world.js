/* Carousel Pengetahuan — dunia 3D: carousel, kamar A-D, lingkungan karnaval */
(function () {
  'use strict';
  const CP = (window.CP = window.CP || {});
  const E = CP.E, S = CP.S;
  const { GB, TB, box, cyl, sphere, torus, lathe, poly, Xf, hex, mixc, shade } = E;

  const ENV = {
    dusk: {
      top: h3('#120C36'), hor: h3('#8C4A8F'), bot: h3('#2A1838'),
      sunDir: norm([-0.55, 0.2, -0.8]), sunCol: [0.95, 0.68, 0.5], sunDisc: [1.0, 0.62, 0.38],
      skyCol: [0.56, 0.5, 0.8], gndCol: [0.32, 0.24, 0.32], fogCol: [0.5, 0.28, 0.52], fog: [70, 280], stars: 1
    },
    day: {
      top: h3('#1E86E6'), hor: h3('#C4E9FF'), bot: h3('#7AA36A'),
      sunDir: norm([0.45, 0.85, 0.35]), sunCol: [1.0, 0.96, 0.86], sunDisc: [1, 0.98, 0.85],
      skyCol: [0.6, 0.68, 0.84], gndCol: [0.42, 0.4, 0.32], fogCol: [0.78, 0.9, 1.0], fog: [100, 330], stars: 0
    }
  };
  function h3(h) { return hex(h).slice(0, 3); }
  function norm(v) { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  function lerpEnv(a, b, t) {
    const o = {}; for (const k in a) { const A = a[k], B = b[k]; o[k] = Array.isArray(A) ? A.map((v, i) => v + (B[i] - v) * t) : A + (B - A) * t; }
    o.sunDir = norm(o.sunDir); return o;
  }

  const C = (h, a) => hex(h, a);
  const GOLD = C('#E0B33E'), GOLD2 = C('#F5D372'), RED = C('#C8202B'), CREAM = C('#F6ECD6'), TEAL = C('#7FC9C2', 0.25), NAVY = C('#1F2C5C');
  const BULB = C('#FFF2C4', 1);

  class World {
    constructor(R) {
      this.R = R; this.rnd = S.rng(20251111);
      this.bulbs = []; this.lights = []; this.ferrisLights = [];
      this.time = 0;
      this.buildEnv(); this.buildCarousel(); this.buildRooms(); this.buildFerris(); this.buildSigns(); this.buildMisc();
      this.parts = []; this.transient = [];
      this.glowPM = R.points(2600); this.solidPM = R.points(1600);
      this.roomState = [0, 1, 2, 3].map(() => ({ mode: 'normal', count: 0, cap: 0, opt: null, optShown: false, flip: 1, key: '' }));
      this.railSink = 0; this.railTarget = 0; this.qKey = ''; this.balloons = [];
      this.optionsVisible = false;
    }

    /* ======================================================== ENVIRONMENT */
    buildEnv() {
      const g = new GB(), rnd = this.rnd;
      // grass ground
      const gr = [[170, 0], [120, 0], [80, 0], [55, 0], [38, 0], [27, 0]];
      const grassA = C('#4E9A3C'), grassB = C('#5DAE45'), grassC = C('#3F8433');
      g.add(lathe(gr, 64, (i, j) => { const h = (Math.sin(i * 12.9 + j * 78.2) * 43758.5) % 1; const t = Math.abs(h); return t < 0.33 ? grassA : t < 0.66 ? grassB : grassC; }), Xf().t(0, -0.02, 0));
      // plaza tiles
      const plaza = [];
      for (let r = 26.6; r > 9.0; r -= 1.6) plaza.push([r, 0]);
      plaza.push([9.0, 0]);
      const pA = C('#EEDFC0'), pB = C('#E2CDA2'), pC = C('#F4E8CF');
      g.add(lathe(plaza, 72, (i, j) => (i === 0 ? C('#B98A55') : ((i + j) % 2 ? pA : (i % 3 === 0 ? pC : pB)))), Xf().t(0, 0.0, 0));
      // decorative ring
      const ringC = [C('#6A35A8'), C('#FFC928'), C('#1FA37C'), C('#2E63B8'), C('#D62B2B'), C('#FFC928')];
      g.add(lathe([[9.0, 0], [8.2, 0], [7.5, 0]], 36, (i, j) => (i === 0 ? ringC[j % ringC.length] : C('#FFF4DA'))), Xf().t(0, 0.012, 0));
      // paths to rooms
      for (const rm of S.rooms) {
        const len = S.ROOM_DIST - S.D / 2 - S.T - 9.0;
        const col = mixc(C(S.ROOM_COL[rm.i]), C('#ffffff'), 0.55);
        const steps = 6;
        for (let k = 0; k < steps; k++) {
          const rr = 9.0 + len * (k + 0.5) / steps;
          g.add(box(3.4, 0.03, len / steps - 0.12, k % 2 ? col : mixc(col, C('#ffffff'), 0.35)), Xf().t(rm.dirX * rr, 0.02, rm.dirZ * rr).ry(rm.yaw));
        }
      }
      // fence (picket) around plaza
      const fenceR = 26.8, nPost = 150;
      for (let k = 0; k < nPost; k++) {
        const a = k / nPost * Math.PI * 2;
        g.add(box(0.13, 0.95, 0.07, k % 10 === 0 ? C('#FFC928') : C('#FBF7EF')), Xf().t(Math.sin(a) * fenceR, 0.48, Math.cos(a) * fenceR).ry(a));
      }
      g.add(torus(fenceR, 0.045, 120, 4, C('#FBF7EF')), Xf().t(0, 0.72, 0));
      g.add(torus(fenceR, 0.045, 120, 4, C('#FBF7EF')), Xf().t(0, 0.35, 0));
      // trees
      const treeSpots = [];
      for (let k = 0; k < 70; k++) {
        const a = rnd() * Math.PI * 2, r = 31 + rnd() * 42;
        const x = Math.sin(a) * r, z = Math.cos(a) * r;
        if (Math.hypot(x + 12, z + 64) < 22) continue; // ferris area
        if (Math.hypot(x - 44, z + 40) < 10 || Math.hypot(x + 50, z - 24) < 10) continue; // tents
        treeSpots.push([x, z, 0.8 + rnd() * 0.7, rnd()]);
      }
      const trunk = C('#7A4E2D'), leaf = [C('#2F7D32'), C('#3E9440'), C('#2A6B30'), C('#4FA74A')];
      for (const [x, z, s, t] of treeSpots) {
        g.add(cyl(0.22, 0.32, 2.4, 7, trunk), Xf().t(x, 1.2 * s, z).s(s));
        if (t < 0.35) {
          g.add(cyl(0, 1.9, 3.0, 8, leaf[0]), Xf().t(x, 3.4 * s, z).s(s));
          g.add(cyl(0, 1.5, 2.4, 8, leaf[1]), Xf().t(x, 4.7 * s, z).s(s));
        } else {
          g.add(sphere(1.7, 9, 6, leaf[(t * 10 | 0) % 4]), Xf().t(x, 3.6 * s, z).s(s));
          g.add(sphere(1.25, 8, 5, leaf[(t * 17 | 0) % 4]), Xf().t(x + 0.9 * s, 4.4 * s, z + 0.3 * s).s(s));
          g.add(sphere(1.15, 8, 5, leaf[(t * 23 | 0) % 4]), Xf().t(x - 0.8 * s, 4.2 * s, z - 0.4 * s).s(s));
        }
      }
      // hills
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * Math.PI * 2 + rnd() * 0.3, r = 120 + rnd() * 50;
        g.add(sphere(30 + rnd() * 25, 16, 8, k % 2 ? C('#4C8F3E') : C('#5AA048'), { phi0: Math.PI / 2 }), Xf().t(Math.sin(a) * r, -2, Math.cos(a) * r).s(1.4, 0.45 + rnd() * 0.25, 1));
      }
      // tents
      const tent = (x, z, s, c1, c2) => {
        g.add(cyl(4.2, 4.2, 3.2, 16, (i, j) => (j % 2 ? c1 : c2), { top: false, bottom: false }), Xf().t(x, 1.6 * s, z).s(s));
        g.add(lathe([[4.5, 0], [3.0, 1.2], [1.2, 2.6], [0, 3.2]], 16, (i, j) => (j % 2 ? c1 : c2)), Xf().t(x, 3.2 * s, z).s(s));
        g.add(sphere(0.3, 8, 5, GOLD), Xf().t(x, 6.5 * s, z).s(s));
      };
      tent(44, -40, 1.2, C('#D62B2B'), C('#FFF4DA'));
      tent(-50, 24, 1.0, C('#2E63B8'), C('#FFC928'));
      // lamp posts + string lights
      const lamps = [];
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * Math.PI * 2 + Math.PI / 12, r = 25.2;
        const x = Math.sin(a) * r, z = Math.cos(a) * r;
        // skip lamps colliding with rooms
        let ok = true; for (const rm of S.rooms) if (Math.hypot(x - rm.x, z - rm.z) < 6.5) ok = false;
        if (!ok) continue;
        lamps.push([x, z]);
        g.add(cyl(0.09, 0.13, 4.2, 8, NAVY), Xf().t(x, 2.1, z));
        g.add(box(0.42, 0.5, 0.42, C('#FFE7A0', 1)), Xf().t(x, 4.45, z));
        g.add(cyl(0.0, 0.38, 0.3, 4, NAVY), Xf().t(x, 4.85, z).ry(Math.PI / 4));
        this.lights.push([x, 4.45, z, 1.0, 0.85, 0.55, 0.9, 1.9, rnd()]);
      }
      const pal = [[1, 0.35, 0.35], [1, 0.85, 0.3], [0.35, 0.9, 0.6], [0.4, 0.65, 1], [0.85, 0.45, 1]];
      for (let k = 0; k < lamps.length; k++) {
        const [x1, z1] = lamps[k], [x2, z2] = lamps[(k + 1) % lamps.length];
        const n = 12;
        for (let j = 1; j < n; j++) {
          const t = j / n, sag = Math.sin(t * Math.PI) * 0.9;
          const c = pal[(k * n + j) % pal.length];
          this.lights.push([x1 + (x2 - x1) * t, 4.5 - sag, z1 + (z2 - z1) * t, c[0], c[1], c[2], 0.9, 0.75, j / n]);
        }
      }
      // ferris support
      const FX = -12, FZ = -66;
      for (const sz of [-1.4, 1.4]) {
        g.add(box(0.5, 17, 0.5, C('#E8E8F0')), Xf().t(FX - 4.2, 7.6, FZ + sz).rz(-0.27));
        g.add(box(0.5, 17, 0.5, C('#E8E8F0')), Xf().t(FX + 4.2, 7.6, FZ + sz).rz(0.27));
      }
      g.add(cyl(0.35, 0.35, 3.4, 10, C('#C0C4D0')), Xf().t(FX, 15.5, FZ).rx(Math.PI / 2));
      // clouds
      for (let k = 0; k < 16; k++) {
        const a = rnd() * Math.PI * 2, r = 110 + rnd() * 110, y = 45 + rnd() * 40;
        const x = Math.sin(a) * r, z = Math.cos(a) * r, s = 4 + rnd() * 5;
        for (let j = 0; j < 5; j++) g.add(sphere(s * (0.7 + rnd() * 0.5), 9, 6, C('#FFFFFF')), Xf().t(x + (j - 2) * s * 0.9, y + rnd() * s * 0.4, z + (rnd() - 0.5) * s).s(1, 0.6, 1));
      }
      this.env = this.R.mesh(g);
      this.lightPM = this.R.points(this.lights.length, this.lights.flat());
      this.vcount = g.count;
    }

    /* ======================================================== CAROUSEL */
    buildCarousel() {
      const g = new GB(), rail = new GB(), b = this.bulbs;
      const DY = S.DECK_Y;
      // base drum
      g.add(lathe([[7.45, 0], [7.45, 0.14], [7.45, 0.5], [7.45, DY]], 48, (i, j) => (i === 0 ? RED : i === 1 ? (j % 4 === 0 ? RED : CREAM) : GOLD), {}));
      for (let j = 0; j < 12; j++) { // panels
        const a = (j + 0.5) / 12 * Math.PI * 2;
        g.add(box(1.5, 0.24, 0.04, C('#9FD3C9')), Xf().t(Math.sin(a) * 7.47, 0.32, Math.cos(a) * 7.47).ry(a));
        g.add(box(1.7, 0.32, 0.03, GOLD), Xf().t(Math.sin(a) * 7.455, 0.32, Math.cos(a) * 7.455).ry(a));
      }
      // deck planks
      const w1 = C('#A06A3A'), w2 = C('#B97F48'), w3 = C('#8E5C30');
      g.add(lathe([[7.45, DY], [6.2, DY], [4.8, DY], [3.4, DY], [1.6, DY], [0, DY]], 48, (i, j) => ((i + j) % 2 ? w1 : (j % 3 ? w2 : w3))));
      g.add(torus(7.45, 0.07, 72, 6, GOLD), Xf().t(0, DY, 0));
      // steps
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + Math.PI / 4;
        g.add(box(2.6, 0.2, 0.55, CREAM), Xf().t(Math.sin(a) * 7.95, 0.1, Math.cos(a) * 7.95).ry(a));
        g.add(box(2.6, 0.06, 0.6, C('#9A6A3C')), Xf().t(Math.sin(a) * 7.95, 0.22, Math.cos(a) * 7.95).ry(a));
        g.add(box(2.6, 0.41, 0.5, CREAM), Xf().t(Math.sin(a) * 7.62, 0.2, Math.cos(a) * 7.62).ry(a));
      }
      // central column (octagon)
      const colTop = 5.7;
      g.add(lathe([[1.75, DY], [1.75, DY + 0.25], [1.55, DY + 0.3], [1.55, colTop - 0.4], [1.75, colTop - 0.3], [1.75, colTop]], 8, (i) => (i === 0 || i === 4 ? GOLD : i === 1 || i === 3 ? RED : CREAM), { facet: true, a0: Math.PI / 8, a1: Math.PI * 2 + Math.PI / 8 }));
      for (let k = 0; k < 8; k++) {
        const a = (k + 0.5) / 8 * Math.PI * 2 + Math.PI / 8;
        const rr = 1.55 * Math.cos(Math.PI / 8);
        g.add(box(0.95, 3.6, 0.05, RED), Xf().t(Math.sin(a) * (rr + 0.01), 3.15, Math.cos(a) * (rr + 0.01)).ry(a));
        g.add(box(0.8, 3.4, 0.05, CREAM), Xf().t(Math.sin(a) * (rr + 0.03), 3.15, Math.cos(a) * (rr + 0.03)).ry(a));
        g.add(sphere(0.32, 12, 8, GOLD), Xf().t(Math.sin(a) * (rr + 0.04), 3.3, Math.cos(a) * (rr + 0.04)).ry(a).s(1, 1.6, 0.15));
        g.add(sphere(0.25, 12, 8, C('#7FC9C2', 0.35)), Xf().t(Math.sin(a) * (rr + 0.07), 3.3, Math.cos(a) * (rr + 0.07)).ry(a).s(1, 1.6, 0.15));
        g.add(sphere(0.18, 10, 6, GOLD), Xf().t(Math.sin(a) * (rr + 0.06), 1.5, Math.cos(a) * (rr + 0.06)).ry(a).s(1.3, 1, 0.2));
        // edge bulbs
        const ea = k / 8 * Math.PI * 2 + Math.PI / 8;
        for (let y = 1.2; y < 5.2; y += 0.55) { const r2 = 1.6; addBulb(g, b, Math.sin(ea) * r2, y, Math.cos(ea) * r2, 0.055, y * 0.3); }
      }
      // poles (twisted look)
      const poleProf = []; for (let y = DY; y <= 5.62; y += 0.18) poleProf.push([0.075, y]);
      for (let k = 0; k < S.POLE_N; k++) {
        const a = k / S.POLE_N * Math.PI * 2, x = Math.sin(a) * S.POLE_R, z = Math.cos(a) * S.POLE_R;
        g.add(lathe(poleProf, 8, (i) => (i % 2 ? GOLD : GOLD2)), Xf().t(x, 0, z));
        g.add(sphere(0.13, 8, 6, GOLD), Xf().t(x, DY + 0.08, z));
        g.add(sphere(0.12, 8, 6, GOLD), Xf().t(x, 5.55, z));
      }
      const rf = new GB();
      // canopy valance
      const VR = 7.6, V0 = 5.55, V1 = 6.55;
      rf.add(lathe([[VR, V0], [VR, V1]], 60, RED, {}));
      rf.add(torus(VR + 0.02, 0.07, 72, 6, GOLD), Xf().t(0, V0, 0));
      rf.add(torus(VR + 0.02, 0.09, 72, 6, GOLD), Xf().t(0, V1, 0));
      rf.add(lathe([[VR - 0.02, V1], [VR - 0.02, V0]], 60, C('#8E1620')));
      for (let k = 0; k < 12; k++) {
        const a = (k + 0.5) / 12 * Math.PI * 2;
        const px = Math.sin(a) * (VR + 0.03), pz = Math.cos(a) * (VR + 0.03);
        rf.add(box(2.6, 0.72, 0.04, CREAM), Xf().t(px, 6.05, pz).ry(a));
        rf.add(sphere(0.6, 14, 8, GOLD), Xf().t(Math.sin(a) * (VR + 0.06), 6.05, Math.cos(a) * (VR + 0.06)).ry(a).s(1.6, 0.52, 0.06));
        rf.add(sphere(0.5, 14, 8, C('#86CFC6', 0.3)), Xf().t(Math.sin(a) * (VR + 0.09), 6.05, Math.cos(a) * (VR + 0.09)).ry(a).s(1.6, 0.52, 0.06));
        const a2 = k / 12 * Math.PI * 2; // gold scroll medallions between panels
        rf.add(sphere(0.3, 10, 8, GOLD), Xf().t(Math.sin(a2) * (VR + 0.06), 6.05, Math.cos(a2) * (VR + 0.06)).ry(a2).s(1, 1.4, 0.25));
        rf.add(sphere(0.14, 8, 6, C('#BFE8F0', 0.4)), Xf().t(Math.sin(a2) * (VR + 0.13), 6.05, Math.cos(a2) * (VR + 0.13)).ry(a2).s(1, 1.3, 0.3));
        // crest above valance
        const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([(t - 0.5) * 3.3, Math.sin(t * Math.PI) * 0.55 + Math.sin(t * Math.PI * 3) * 0.08]); }
        pts.push([1.65, 0], [-1.65, 0]);
        rf.add(poly([[0, 0]].concat(pts.slice(0, 11)), GOLD), Xf().t(Math.sin(a) * (VR - 0.05), V1 + 0.02, Math.cos(a) * (VR - 0.05)).ry(a).rx(-0.15));
      }
      // scallops below valance
      for (let k = 0; k < 48; k++) {
        const a = (k + 0.5) / 48 * Math.PI * 2;
        const pts = [[0, 0]]; for (let i = 0; i <= 8; i++) { const t = Math.PI + i / 8 * Math.PI; pts.push([Math.cos(t) * 0.48, Math.sin(t) * 0.3]); }
        rf.add(poly(pts, k % 2 ? CREAM : RED), Xf().t(Math.sin(a) * (VR + 0.01), V0, Math.cos(a) * (VR + 0.01)).ry(a));
      }
      for (let k = 0; k < 60; k++) {
        const a = k / 60 * Math.PI * 2;
        addBulb(rf, b, Math.sin(a) * (VR + 0.12), V0 + 0.14, Math.cos(a) * (VR + 0.12), 0.06, k / 60);
        addBulb(rf, b, Math.sin(a) * (VR + 0.12), V1 - 0.12, Math.cos(a) * (VR + 0.12), 0.06, k / 60 + 0.5);
      }
      // striped roof
      const roof = [[VR + 0.2, V1], [6.3, 7.25], [4.6, 8.1], [2.8, 8.9], [1.2, 9.55], [0, 9.75]];
      rf.add(lathe(roof, 48, (i, j) => ((j >> 1) % 2 ? CREAM : RED), { smooth: true }));
      rf.add(lathe(roof.map((p) => [p[0] - 0.05, p[1] - 0.06]).reverse(), 48, (i, j) => ((j >> 1) % 2 ? C('#E7D6B6') : C('#9C1823')), { smooth: true }));
      // roof crown
      rf.add(torus(1.05, 0.12, 24, 6, GOLD), Xf().t(0, 9.6, 0));
      rf.add(lathe([[1.0, 9.6], [1.0, 10.0], [0, 10.9]], 16, (i, j) => (i === 0 ? GOLD : (j % 2 ? RED : CREAM))));
      rf.add(sphere(0.24, 12, 8, GOLD), Xf().t(0, 11.1, 0));
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; addBulb(rf, b, Math.sin(a) * 1.12, 9.78, Math.cos(a) * 1.12, 0.06, k / 16); }
      // flags
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * Math.PI * 2 + Math.PI / 12, x = Math.sin(a) * (VR - 0.1), z = Math.cos(a) * (VR - 0.1);
        rf.add(cyl(0.025, 0.025, 1.6, 5, GOLD), Xf().t(x, V1 + 0.8, z));
        rf.add(poly([[0, 0], [0.75, -0.18], [0, -0.38]], k % 2 ? C('#F4EAD2') : RED), Xf().t(x, V1 + 1.58, z).ry(a + Math.PI / 2));
      }
      rf.add(cyl(0.03, 0.03, 1.0, 5, GOLD), Xf().t(0, 11.6, 0));
      rf.add(poly([[0, 0], [0.9, -0.2], [0, -0.42]], RED), Xf().t(0, 12.08, 0));
      // sleighs
      for (const sa of S.SLEIGHS) {
        const x = Math.sin(sa) * S.SLEIGH_R, z = Math.cos(sa) * S.SLEIGH_R, yaw = sa + Math.PI / 2;
        const T = Xf().t(x, DY, z).ry(yaw);
        g.add(box(0.85, 0.42, 1.25, CREAM), T.c().t(0, 0.21, 0));
        g.add(box(0.9, 0.06, 1.3, GOLD), T.c().t(0, 0.43, 0));
        g.add(box(0.8, 0.16, 0.95, C('#B3122A')), T.c().t(0, 0.52, 0.08));
        g.add(box(0.85, 0.75, 0.22, C('#B3122A')), T.c().t(0, 0.8, -0.52));
        g.add(cyl(0.11, 0.11, 0.85, 10, C('#B3122A')), T.c().t(0, 1.17, -0.52).rz(Math.PI / 2));
        g.add(box(0.92, 0.12, 0.3, GOLD), T.c().t(0, 0.12, 0.66));
        for (const s of [1, -1]) {
          g.add(box(0.06, 0.5, 1.2, GOLD), T.c().t(0.45 * s, 0.55, 0.05));
          g.add(sphere(0.12, 8, 6, GOLD), T.c().t(0.45 * s, 0.82, 0.62));
        }
        for (let i = 0; i < 3; i++) g.add(sphere(0.04, 6, 4, GOLD), T.c().t(-0.25 + i * 0.25, 0.9, -0.4));
      }
      // railing (separate mesh)
      rail.add(torus(S.RAIL_R, 0.05, 96, 6, GOLD), Xf().t(0, DY + 0.95, 0));
      rail.add(torus(S.RAIL_R, 0.035, 96, 6, GOLD), Xf().t(0, DY + 0.5, 0));
      rail.add(torus(S.RAIL_R, 0.035, 96, 6, GOLD), Xf().t(0, DY + 0.08, 0));
      const nb = 112;
      for (let k = 0; k < nb; k++) {
        const a = k / nb * Math.PI * 2;
        rail.add(cyl(0.022, 0.022, 0.92, 5, k % 7 === 0 ? GOLD2 : GOLD, { top: false, bottom: false }), Xf().t(Math.sin(a) * S.RAIL_R, DY + 0.5, Math.cos(a) * S.RAIL_R));
      }
      this.car = this.R.mesh(g); this.rail = this.R.mesh(rail); this.roof = this.R.mesh(rf);
      this.carBulbs = this.R.points(b.length, b.flat());
      this.vcount += g.count + rail.count + rf.count;
      function addBulb(gb, arr, x, y, z, r, ph) {
        gb.add(sphere(r, 6, 4, BULB), Xf().t(x, y, z));
        arr.push([x, y, z, 1.0, 0.82, 0.45, 0.85, 0.7, ph % 1]);
      }
    }

    /* ======================================================== ROOMS */
    buildRooms() {
      const g = new GB();
      const W = S.W, D = S.D, T = S.T, H = S.WALL_H, DR = S.DOOR;
      this.roomLamps = [];
      for (const rm of S.rooms) {
        const RT = Xf().t(rm.x, 0, rm.z).ry(rm.yaw);
        const base = C(S.ROOM_COL[rm.i]), inner = mixc(base, C('#ffffff'), 0.45), top = C('#FFF6E0');
        const floorA = mixc(base, C('#ffffff'), 0.62), floorB = C('#FFFDF6');
        // floor checker
        const nx = 8, nz = 7;
        for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) {
          const tw = W / nx, td = D / nz;
          g.add(box(tw, 0.05, td, (ix + iz) % 2 ? floorA : floorB), RT.c().t(-W / 2 + tw * (ix + 0.5), 0.03, -D / 2 + td * (iz + 0.5)));
        }
        // door mat
        g.add(box(DR, 0.06, 0.8, C('#3B2A20')), RT.c().t(0, 0.035, D / 2 + T / 2));
        // walls: [cx,cz,hx,hz, innerFace]
        S.WALLS.forEach((w, wi) => {
          const innerFace = wi === 0 ? 4 : wi === 1 ? 0 : wi === 2 ? 1 : 5;
          g.add(box(w[2] * 2, H, w[3] * 2, (f) => (f === innerFace ? inner : f === 2 ? top : base)), RT.c().t(w[0], H / 2, w[1]));
          g.add(box(w[2] * 2 + 0.06, 0.22, w[3] * 2 + 0.06, C('#2A1B3D')), RT.c().t(w[0], 0.11, w[1]));
          // striped cap
          const len = Math.max(w[2], w[3]) * 2, along = w[2] > w[3];
          const n = Math.max(1, Math.round(len / 0.62));
          for (let k = 0; k < n; k++) {
            const off = -len / 2 + len * (k + 0.5) / n;
            const cx = w[0] + (along ? off : 0), cz = w[1] + (along ? 0 : off);
            g.add(box(along ? len / n : w[2] * 2 + 0.1, 0.2, along ? w[3] * 2 + 0.1 : len / n, k % 2 ? C('#FFC928') : C('#FFFFFF')), RT.c().t(cx, H + 0.1, cz));
          }
        });
        // painted big letter dots on outer back wall (decor) — simple stars
        for (let k = 0; k < 5; k++) g.add(sphere(0.18, 8, 4, C('#FFE07A', 0.5)), RT.c().t(-2.4 + k * 1.2, 1.7 + (k % 2) * 0.3, -D / 2 - T - 0.02).s(1, 1, 0.2));
        // door posts
        for (const s of [1, -1]) {
          const px = s * (DR / 2 + 0.14), pz = D / 2 + T / 2;
          g.add(lathe([[0.17, 0], [0.17, 0.3], [0.13, 0.36], [0.13, 5.55], [0.17, 5.6]], 10, (i) => (i === 0 || i === 4 ? GOLD : C('#22305F'))), RT.c().t(px, 0, pz));
          for (let y = 0.9; y < 5.4; y += 0.9) g.add(torus(0.14, 0.03, 10, 4, GOLD), RT.c().t(px, y, pz));
          g.add(sphere(0.24, 12, 8, C('#FFFFFF', 0.6)), RT.c().t(px, 5.85, pz));
          const wp = S.toWorld(rm, px, pz);
          this.roomLamps.push([wp[0], 5.85, wp[1]]);
        }
        g.add(box(DR + 0.6, 0.16, 0.16, GOLD), RT.c().t(0, 5.62, D / 2 + T / 2));
        // sign backings
        g.add(cyl(1.02, 1.02, 0.08, 32, C('#1C1640')), RT.c().t(0, 4.68, D / 2 + T / 2 + 0.2).rx(Math.PI / 2));
        g.add(torus(1.02, 0.07, 40, 6, GOLD), RT.c().t(0, 4.68, D / 2 + T / 2 + 0.25).rx(Math.PI / 2));
        g.add(box(5.25, 1.5, 0.1, C('#1C1640')), RT.c().t(0, 3.22, D / 2 + T / 2 + 0.22));
        g.add(box(5.4, 0.08, 0.14, GOLD), RT.c().t(0, 3.22 + 0.76, D / 2 + T / 2 + 0.24));
        g.add(box(5.4, 0.08, 0.14, GOLD), RT.c().t(0, 3.22 - 0.76, D / 2 + T / 2 + 0.24));
      }
      this.rooms = this.R.mesh(g);
      this.vcount += g.count;
      this.lampPM = this.R.points(8);
    }

    /* ======================================================== FERRIS WHEEL */
    buildFerris() {
      const g = new GB(), lights = this.ferrisLights;
      const R0 = 13;
      for (const z of [-0.9, 0.9]) {
        g.add(torus(R0, 0.16, 64, 6, C('#F2F2F8')), Xf().t(0, 0, z).rx(Math.PI / 2));
        g.add(torus(R0 * 0.55, 0.1, 40, 5, C('#E64A6A')), Xf().t(0, 0, z).rx(Math.PI / 2));
      }
      for (let k = 0; k < 16; k++) {
        const a = k / 16 * Math.PI * 2;
        for (const z of [-0.9, 0.9]) g.add(box(0.12, R0, 0.12, C('#DADCE8')), Xf().t(Math.sin(a) * R0 / 2, Math.cos(a) * R0 / 2, z).rz(-a));
        for (let j = 0; j < 4; j++) {
          const rr = R0 * (0.3 + j * 0.23);
          const c = [[1, 0.4, 0.5], [1, 0.85, 0.3], [0.4, 0.8, 1], [0.6, 1, 0.6]][(k + j) % 4];
          lights.push([Math.sin(a) * rr, Math.cos(a) * rr, 1.0, c[0], c[1], c[2], 0.95, 0.9, (k / 16 + j * 0.25) % 1]);
        }
        lights.push([Math.sin(a + 0.1) * R0, Math.cos(a + 0.1) * R0, 1.0, 1, 0.9, 0.6, 0.95, 1.1, k / 16]);
      }
      this.ferris = this.R.mesh(g);
      this.ferrisPM = this.R.points(lights.length, lights.flat());
      const gg = new GB();
      const gc = [C('#D62B2B'), C('#FFC928'), C('#2E63B8'), C('#1FA37C'), C('#6A35A8'), C('#F29E1F')];
      gg.add(box(1.5, 1.2, 1.4, C('#FFFFFF')), Xf().t(0, -1.1, 0));
      gg.add(cyl(0.0, 1.0, 0.5, 4, C('#FFFFFF')), Xf().t(0, -0.3, 0).ry(Math.PI / 4));
      gg.add(cyl(0.04, 0.04, 0.6, 4, C('#999999')), Xf().t(0, -0.1, 0));
      this.gondola = this.R.mesh(gg); this.gondolaCols = gc;
      this.FX = -12; this.FY = 15.5; this.FZ = -66;
    }

    /* ======================================================== SIGNS / TEXTURES */
    buildSigns() {
      const R = this.R;
      this.letterTex = []; this.optTex = []; this.letterQuad = []; this.optQuad = [];
      const D = S.D, T = S.T;
      for (const rm of S.rooms) {
        const [lc] = E.canvas2d(256, 256), [oc] = E.canvas2d(1024, 256);
        this.letterTex.push({ cv: lc, tex: R.texture(lc) });
        this.optTex.push({ cv: oc, tex: R.texture(oc) });
        this.letterQuad.push(R.texMesh(new TB().quad(Xf().t(rm.x, 0, rm.z).ry(rm.yaw).t(0, 4.68, D / 2 + T / 2 + 0.3), 1.96, 1.96)));
        this.optQuad.push({ rm, z: D / 2 + T / 2 + 0.3 });
      }
      this.optUnit = R.texMesh(new TB().quad(null, 5.1, 1.3));
      // question board
      const [qc] = E.canvas2d(1024, 512); this.qTex = { cv: qc, tex: R.texture(qc) };
      const tb = new TB();
      for (let k = 0; k < 4; k++) tb.quad(Xf().ry(k * Math.PI / 2).t(0, 0, 3.08), 6.0, 3.0);
      this.qQuad = R.texMesh(tb);
      const fg = new GB();
      fg.add(box(6.0, 3.0, 6.0, C('#1C1640')));
      fg.add(box(6.3, 0.16, 6.3, GOLD), Xf().t(0, 1.55, 0)); fg.add(box(6.3, 0.16, 6.3, GOLD), Xf().t(0, -1.55, 0));
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; fg.add(cyl(0.1, 0.1, 3.2, 6, GOLD), Xf().t(Math.sin(a) * 4.3, 0, Math.cos(a) * 4.3)); }
      this.qFrame = R.mesh(fg);
      // shadow blob texture
      const [sc, sx] = E.canvas2d(64, 64);
      const gr = sx.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      sx.fillStyle = gr; sx.fillRect(0, 0, 64, 64);
      this.shadowTex = R.texture(sc);
      this.shadowQuad = R.texMesh(new TB().quad(Xf().rx(-Math.PI / 2), 1.1, 1.1));
      // ring (target) texture
      const [rc, rx] = E.canvas2d(128, 128);
      rx.strokeStyle = '#ff2a2a'; rx.lineWidth = 9; rx.beginPath(); rx.arc(64, 64, 50, 0, 7); rx.stroke();
      rx.lineWidth = 6; for (const [a, b2, c, d] of [[64, 4, 64, 34], [64, 94, 64, 124], [4, 64, 34, 64], [94, 64, 124, 64]]) { rx.beginPath(); rx.moveTo(a, b2); rx.lineTo(c, d); rx.stroke(); }
      this.ringTex = R.texture(rc);
      this.ringQuad = R.texMesh(new TB().quad(Xf().rx(-Math.PI / 2), 1.6, 1.6));
      // door barrier texture
      const [bc, bx] = E.canvas2d(128, 128);
      const bg = bx.createLinearGradient(0, 0, 0, 128); bg.addColorStop(0, 'rgba(60,140,255,0.15)'); bg.addColorStop(1, 'rgba(60,150,255,0.65)');
      bx.fillStyle = bg; bx.fillRect(0, 0, 128, 128);
      bx.strokeStyle = 'rgba(190,230,255,0.9)'; bx.lineWidth = 3;
      for (let y = 8; y < 128; y += 16) { bx.beginPath(); bx.moveTo(0, y); bx.lineTo(128, y); bx.stroke(); }
      this.barTex = R.texture(bc);
      this.barQuads = S.rooms.map((rm) => R.texMesh(new TB().quad(Xf().t(rm.x, 0, rm.z).ry(rm.yaw).t(0, 1.25, D / 2 + T / 2), S.DOOR, 2.5)));
      for (let i = 0; i < 4; i++) { this.drawLetter(i, 'normal', 0, 0, false); this.drawOption(i, null, 'normal'); }
      this.drawQuestion(-1, 0, '');
    }
    buildMisc() {
      const g = new GB();
      g.add(sphere(0.5, 12, 8, C('#FFFFFF')), Xf().s(1, 1.22, 1));
      g.add(cyl(0.0, 0.08, 0.12, 6, C('#FFFFFF')), Xf().t(0, -0.62, 0));
      g.add(cyl(0.01, 0.01, 1.6, 4, C('#EEEEEE')), Xf().t(0, -1.45, 0));
      this.balloon = this.R.mesh(g);
    }

    drawLetter(i, mode, count, cap, showCount) {
      const L = this.letterTex[i], ctx = L.cv.getContext('2d');
      ctx.clearRect(0, 0, 256, 256);
      const col = mode === 'correct' ? '#1DB954' : mode === 'wrong' ? '#E53935' : mode === 'full' ? '#1E6BFF' : S.ROOM_COL[i];
      const g = ctx.createRadialGradient(110, 100, 10, 128, 128, 126);
      g.addColorStop(0, shadeHex(col, 1.35)); g.addColorStop(1, col);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(128, 128, 124, 0, 7); ctx.fill();
      ctx.lineWidth = 8; ctx.strokeStyle = '#FFE58A'; ctx.beginPath(); ctx.arc(128, 128, 112, 0, 7); ctx.stroke();
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; ctx.fillStyle = '#FFF6D0'; ctx.beginPath(); ctx.arc(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112, 6, 0, 7); ctx.fill(); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const sym = mode === 'correct' ? '✓' : mode === 'wrong' ? '✕' : S.LETTERS[i];
      ctx.font = `900 ${mode === 'correct' || mode === 'wrong' ? 120 : 150}px 'Fira Sans', 'Archivo Black', sans-serif`;
      ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(30,12,60,0.85)'; ctx.lineJoin = 'round';
      const ly = showCount || mode === 'full' ? 112 : 132;
      ctx.strokeText(sym, 128, ly); ctx.fillStyle = '#FFFFFF'; ctx.fillText(sym, 128, ly);
      if (mode === 'correct' || mode === 'wrong') {
        ctx.font = "800 30px 'Fira Sans', sans-serif"; ctx.fillStyle = '#fff'; ctx.fillText(S.LETTERS[i], 128, 200);
      } else if (mode === 'full') {
        ctx.font = "900 34px 'Fira Sans', sans-serif"; ctx.fillStyle = '#FFFFFF'; ctx.fillText('PENUH', 128, 196);
      } else if (showCount) {
        ctx.font = "800 32px 'Fira Sans', sans-serif"; ctx.fillStyle = '#FFF6D0'; ctx.fillText(count + ' / ' + cap, 128, 198);
      }
      this.R.updateTexture(L.tex, L.cv);
    }
    drawOption(i, text, mode) {
      const O = this.optTex[i], ctx = O.cv.getContext('2d');
      ctx.clearRect(0, 0, 1024, 256);
      const col = mode === 'correct' ? '#1DB954' : mode === 'wrong' ? '#E53935' : S.ROOM_COL[i];
      E.roundRect(ctx, 6, 6, 1012, 244, 34); ctx.fillStyle = text ? '#FFFDF5' : '#2B2160'; ctx.fill();
      ctx.lineWidth = 12; ctx.strokeStyle = col; ctx.stroke();
      if (!text) {
        ctx.font = "900 110px 'Fira Sans', sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(255,214,90,0.9)'; ctx.fillText('? ? ?', 512, 136);
      } else {
        E.roundRect(ctx, 22, 22, 150, 212, 26); ctx.fillStyle = col; ctx.fill();
        ctx.font = "900 120px 'Fira Sans', sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
        ctx.fillText(S.LETTERS[i], 97, 134);
        E.fitText(ctx, text, 190, 18, 810, 220, { max: 96, min: 30, color: mode === 'correct' ? '#0E7A35' : mode === 'wrong' ? '#B71C1C' : '#22164A', weight: '800' });
      }
      this.R.updateTexture(O.tex, O.cv);
    }
    drawQuestion(qi, total, text) {
      const Q = this.qTex, ctx = Q.cv.getContext('2d');
      ctx.clearRect(0, 0, 1024, 512);
      const g = ctx.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#3B1F7A'); g.addColorStop(1, '#5B2D8E');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 512);
      ctx.strokeStyle = '#FFC928'; ctx.lineWidth = 14; ctx.strokeRect(10, 10, 1004, 492);
      for (let k = 0; k < 28; k++) { ctx.fillStyle = k % 2 ? '#FFF2B8' : '#FFC928'; const x = 24 + k * 35.5; ctx.beginPath(); ctx.arc(x, 24, 6, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x, 488, 6, 0, 7); ctx.fill(); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (qi < 0) {
        ctx.font = "400 86px 'Archivo Black', sans-serif"; ctx.fillStyle = '#FFC928'; ctx.lineWidth = 12; ctx.strokeStyle = '#C8202B'; ctx.lineJoin = 'round';
        ctx.strokeText('CAROUSEL', 512, 200); ctx.fillText('CAROUSEL', 512, 200);
        ctx.strokeText('PENGETAHUAN', 512, 310); ctx.fillText('PENGETAHUAN', 512, 310);
      } else {
        ctx.font = "900 54px 'Fira Sans', sans-serif"; ctx.fillStyle = '#FFC928'; ctx.fillText('SOAL ' + (qi + 1) + ' / ' + total, 512, 82);
        E.fitText(ctx, text, 60, 120, 904, 340, { max: 70, min: 28, color: '#FFFFFF', weight: '800' });
      }
      this.R.updateTexture(Q.tex, Q.cv);
    }

    /* ======================================================== state updates */
    setRoom(i, mode, count, cap, showCount) {
      const st = this.roomState[i], key = mode + '|' + count + '|' + cap + '|' + showCount;
      if (st.key === key) return; st.key = key; st.mode = mode;
      this.drawLetter(i, mode, count, cap, showCount);
    }
    setOption(i, text, mode) {
      const st = this.roomState[i], key = (text || '') + '|' + mode;
      if (st.okey === key) return;
      const wasShown = !!st.otext;
      st.okey = key; st.otext = text; st.omode = mode;
      if (!!text !== wasShown) { st.flip = 0; st.pendingOpt = [text, mode]; } else this.drawOption(i, text, mode);
    }
    setQuestion(qi, total, text) { const k = qi + '|' + text; if (this.qKey === k) return; this.qKey = k; this.drawQuestion(qi, total, text); }

    /* ======================================================== particles */
    emit(p) { if (this.parts.length < 2400) this.parts.push(p); }
    burst(x, y, z, n, o) {
      o = o || {};
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, sp = (o.speed || 4) * (0.4 + Math.random() * 0.6);
        const s = Math.sqrt(1 - u * u);
        const col = o.colors ? o.colors[(Math.random() * o.colors.length) | 0] : (o.color || [1, 1, 1]);
        this.emit({ x, y, z, vx: Math.cos(a) * s * sp, vy: u * sp + (o.up || 0), vz: Math.sin(a) * s * sp, life: 0, max: (o.life || 1) * (0.6 + Math.random() * 0.6), c: col, size: o.size || 0.3, g: o.grav === undefined ? 6 : o.grav, drag: o.drag || 1.2, glow: o.glow !== false, spin: Math.random() * 6 });
      }
    }
    confetti(x, y, z, n, spread) {
      const cols = [[1, 0.25, 0.3], [1, 0.82, 0.16], [0.2, 0.75, 0.55], [0.25, 0.5, 1], [0.6, 0.3, 0.85], [1, 0.55, 0.2]];
      for (let k = 0; k < n; k++) {
        this.emit({ x: x + (Math.random() - 0.5) * spread, y: y + Math.random() * 3, z: z + (Math.random() - 0.5) * spread, vx: (Math.random() - 0.5) * 2, vy: -1 - Math.random() * 1.5, vz: (Math.random() - 0.5) * 2, life: 0, max: 5 + Math.random() * 3, c: cols[k % cols.length], size: 0.16 + Math.random() * 0.1, g: 0.6, drag: 0.6, glow: false, flutter: Math.random() * 6 });
      }
    }
    firework(x, y, z) {
      const pal = [[1, 0.3, 0.35], [1, 0.85, 0.25], [0.35, 0.85, 1], [0.6, 1, 0.5], [0.95, 0.5, 1]];
      const c = pal[(Math.random() * pal.length) | 0], c2 = pal[(Math.random() * pal.length) | 0];
      this.burst(x, y, z, 70, { speed: 11, colors: [c, c2], life: 1.6, size: 0.7, grav: 3, drag: 1.4 });
    }
    addTransient(x, y, z, r, g, b, a, size) { this.transient.push(x, y, z, r, g, b, a, size, 0); }

    update(dt, st) {
      this.time += dt;
      // railing
      this.railTarget = st.railDown ? 1 : 0;
      this.railSink += (this.railTarget - this.railSink) * Math.min(1, dt * 3.2);
      // option flip
      for (let i = 0; i < 4; i++) {
        const rs = this.roomState[i];
        if (rs.flip < 1) {
          const before = rs.flip; rs.flip = Math.min(1, rs.flip + dt * 3);
          if (before < 0.5 && rs.flip >= 0.5 && rs.pendingOpt) { this.drawOption(i, rs.pendingOpt[0], rs.pendingOpt[1]); rs.pendingOpt = null; }
        }
      }
      // particles
      const P = this.parts; let gi = 0, si = 0;
      const gd = this.glowPM.data, sd = this.solidPM.data;
      for (let k = P.length - 1; k >= 0; k--) {
        const p = P[k]; p.life += dt;
        if (p.life >= p.max) { P[k] = P[P.length - 1]; P.pop(); continue; }
        const dk = Math.exp(-p.drag * dt);
        p.vx *= dk; p.vy = p.vy * dk - p.g * dt; p.vz *= dk;
        if (p.flutter !== undefined) { p.vx += Math.sin(this.time * 3 + p.flutter) * dt * 2; p.vz += Math.cos(this.time * 2.6 + p.flutter) * dt * 2; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < 0.05) { p.y = 0.05; p.vy = 0; p.vx *= 0.5; p.vz *= 0.5; }
        const f = 1 - p.life / p.max;
        if (p.glow) { if (gi < this.glowPM.cap) { const o = gi * 9; gd[o] = p.x; gd[o + 1] = p.y; gd[o + 2] = p.z; gd[o + 3] = p.c[0]; gd[o + 4] = p.c[1]; gd[o + 5] = p.c[2]; gd[o + 6] = Math.min(1, f * 1.6); gd[o + 7] = p.size; gd[o + 8] = 0; gi++; } }
        else if (si < this.solidPM.cap) { const o = si * 9; sd[o] = p.x; sd[o + 1] = p.y; sd[o + 2] = p.z; sd[o + 3] = p.c[0]; sd[o + 4] = p.c[1]; sd[o + 5] = p.c[2]; sd[o + 6] = Math.min(1, f * 3); sd[o + 7] = p.size * (0.6 + 0.4 * Math.abs(Math.sin(this.time * 5 + (p.flutter || 0)))); sd[o + 8] = 0; si++; }
      }
      const T = this.transient;
      for (let k = 0; k < T.length && gi < this.glowPM.cap; k += 9, gi++) for (let j = 0; j < 9; j++) gd[gi * 9 + j] = T[k + j];
      this.transient = [];
      this.R.updatePoints(this.glowPM, gi); this.R.updatePoints(this.solidPM, si);
      // room lamps
      const ld = this.lampPM.data;
      for (let i = 0; i < 4; i++) {
        const md = this.roomState[i].mode;
        let c = [1, 0.92, 0.7], a = 0.8, sz = 1.4;
        if (md === 'full') { const b = 0.5 + 0.5 * Math.sin(this.time * 10); c = [0.2, 0.5, 1]; a = 0.5 + 0.5 * b; sz = 2.6; }
        else if (md === 'correct') { c = [0.2, 1, 0.4]; a = 1; sz = 2.6; }
        else if (md === 'wrong') { c = [1, 0.15, 0.15]; a = 1; sz = 2.6; }
        for (let s = 0; s < 2; s++) { const o = (i * 2 + s) * 9, L = this.roomLamps[i * 2 + s]; ld[o] = L[0]; ld[o + 1] = L[1]; ld[o + 2] = L[2]; ld[o + 3] = c[0]; ld[o + 4] = c[1]; ld[o + 5] = c[2]; ld[o + 6] = a; ld[o + 7] = sz; ld[o + 8] = 0; }
      }
      this.R.updatePoints(this.lampPM, 8);
      // balloons
      for (const b of this.balloons) { b.y += b.vy * dt; b.x += Math.sin(this.time * 0.8 + b.ph) * dt * 0.5; }
      this.balloons = this.balloons.filter((b) => b.y < 60);
    }
    releaseBalloons(n) {
      const cols = [[1, 0.3, 0.35], [1, 0.82, 0.2], [0.3, 0.75, 0.55], [0.3, 0.5, 1], [0.65, 0.35, 0.9], [1, 0.55, 0.25]];
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 20;
        this.balloons.push({ x: Math.sin(a) * r, y: -2 - Math.random() * 14, z: Math.cos(a) * r, vy: 1.6 + Math.random() * 1.6, ph: Math.random() * 6, c: cols[k % cols.length].concat([1]) });
      }
    }

    /* ======================================================== draw */
    drawOpaque(st) {
      const R = this.R, t = this.time;
      R.drawLit(this.env);
      const ang = st.angle || 0;
      const carM = E.m4(); E.rotY(carM, ang);
      R.drawLit(this.car, carM, { glow: 1.35 });
      this._carM = carM;
      if (!st.fadeTop) R.drawLit(this.roof, carM, { glow: 1.35 });
      const railM = E.m4(); E.translate(railM, 0, -this.railSink * 1.0, 0); E.rotY(railM, ang);
      if (this.railSink < 0.98) R.drawLit(this.rail, railM);
      R.drawLit(this.rooms);
      // ferris
      const fa = t * 0.12;
      const fm = E.m4(); E.translate(fm, this.FX, this.FY, this.FZ); E.rotZ(fm, fa);
      R.drawLit(this.ferris, fm);
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2 + fa;
        const gm = E.m4(); E.translate(gm, this.FX + Math.sin(-a) * 13, this.FY + Math.cos(-a) * 13, this.FZ);
        const cc = this.gondolaCols[k % 6];
        R.drawLit(this.gondola, gm, { tint: [cc[0], cc[1], cc[2], 1] });
      }
      // question board
      const qm = E.m4(); E.translate(qm, 0, 14.4 + Math.sin(t * 1.2) * 0.25, 0); E.rotY(qm, ang * 0.6 + t * 0.15);
      if (!st.fadeTop) R.drawLit(this.qFrame, qm);
      this._qm = qm;
      for (const b of this.balloons) {
        const bm = E.m4(); E.translate(bm, b.x, b.y, b.z); E.rotZ(bm, Math.sin(t + b.ph) * 0.15);
        R.drawLit(this.balloon, bm, { tint: b.c });
      }
    }
    drawSigns(st) {
      const R = this.R;
      R.blend('alpha');
      for (let i = 0; i < 4; i++) R.drawTex(this.letterQuad[i], this.letterTex[i].tex);
      for (let i = 0; i < 4; i++) {
        const o = this.optQuad[i], rs = this.roomState[i];
        const sy = Math.abs(Math.cos(rs.flip * Math.PI)) || 0.001;
        const m = E.m4(); E.translate(m, o.rm.x, 0, o.rm.z); E.rotY(m, o.rm.yaw); E.translate(m, 0, 3.22, o.z); E.scale(m, 1, sy, 1);
        R.drawTex(this.optUnit, this.optTex[i].tex, m);
      }
      if (!st.fadeTop) R.drawTex(this.qQuad, this.qTex.tex, this._qm);
      R.blend('none');
    }
    drawTransparent(st) {
      const R = this.R, gl = R.gl;
      gl.depthMask(false); R.blend('alpha');
      if (st.fadeTop) {
        R.drawLit(this.roof, this._carM, { glow: 1.35, alpha: 0.28 });
        R.drawLit(this.qFrame, this._qm, { alpha: 0.25 });
        R.drawTex(this.qQuad, this.qTex.tex, this._qm, { tint: [1, 1, 1, 0.3] });
      }
      for (let i = 0; i < 4; i++) {
        if (this.roomState[i].mode === 'full') R.drawTex(this.barQuads[i], this.barTex, null, { tint: [1, 1, 1, 0.55 + 0.35 * Math.sin(this.time * 8)] });
      }
      gl.depthMask(true); R.blend('none');
    }
    drawShadow(x, y, z, s, a) {
      const m = E.m4(); E.translate(m, x, y + 0.035, z); E.scale(m, s, 1, s);
      this.R.drawTex(this.shadowQuad, this.shadowTex, m, { tint: [1, 1, 1, a === undefined ? 1 : a] });
    }
    drawRing(x, y, z, s, a) {
      const m = E.m4(); E.translate(m, x, y + 0.05, z); E.rotY(m, this.time * 3); E.scale(m, s, 1, s);
      this.R.drawTex(this.ringQuad, this.ringTex, m, { tint: [1, 1, 1, a] });
    }
    drawGlow(st) {
      const R = this.R, gl = R.gl, ang = st.angle || 0;
      gl.depthMask(false); R.blend('add');
      const carM = E.m4(); E.rotY(carM, ang);
      R.drawPts(this.carBulbs, carM, { blink: st.chase ? 2 : 1, tint: st.fest ? [1.25, 1.2, 1.2, 1] : [1, 1, 1, 1] });
      R.drawPts(this.lightPM, null, { blink: 1 });
      const fm = E.m4(); E.translate(fm, this.FX, this.FY, this.FZ); E.rotZ(fm, this.time * 0.12);
      R.drawPts(this.ferrisPM, fm, { blink: 2 });
      R.drawPts(this.lampPM, null, {});
      R.drawPts(this.glowPM, null, {});
      R.blend('alpha');
      R.drawPts(this.solidPM, null, { mode: 1 });
      gl.depthMask(true); R.blend('none');
    }
  }
  function shadeHex(h, k) {
    const c = hex(h); return 'rgb(' + c.slice(0, 3).map((v) => Math.min(255, Math.round(v * 255 * k))).join(',') + ')';
  }
  World.ENV = ENV; World.lerpEnv = lerpEnv;
  CP.World = World;
})();
