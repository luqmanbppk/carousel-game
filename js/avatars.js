/* Carousel Pengetahuan — avatar RPG chibi (10 pilihan) */
(function () {
  'use strict';
  const CP = (window.CP = window.CP || {});
  const E = CP.E, { GB, box, cyl, sphere, torus, Xf, hex } = E;

  const PRESETS = [
    { id: 'pelajar', name: 'Pelajar Putra', skin: '#F0C59C', shirt: '#FFFFFF', pants: '#6E737D', hair: '#1D1917', sleeve: 'short', tie: '#B71C2C', accent: '#FFC928' },
    { id: 'pelajarh', name: 'Pelajar Hijab', skin: '#F3CDA8', shirt: '#FFFFFF', pants: '#6E737D', skirt: true, hijab: '#F7F7F2', sleeve: 'long', accent: '#4FBF9B' },
    { id: 'pegawai', name: 'Pegawai Kemenkeu', skin: '#E7BB8F', shirt: '#1F2C5C', pants: '#CDB48A', hair: '#191919', glasses: true, sleeve: 'long', logo: true, accent: '#2E63B8' },
    { id: 'beacukai', name: 'Petugas Bea Cukai', skin: '#E0AE84', shirt: '#1A2346', pants: '#1A2346', hair: '#161616', cap: '#1A2346', epaulette: '#E8C14A', sleeve: 'long', belt: '#111', accent: '#E8C14A' },
    { id: 'pegawaih', name: 'Pegawai Hijab', skin: '#F2CBA5', shirt: '#FFFFFF', pants: '#26262B', hijab: '#8B8C97', sleeve: 'long', skirtShort: false, accent: '#B07CE8' },
    { id: 'pajak', name: 'Pegawai Pajak', skin: '#EAC199', shirt: '#FFFFFF', pants: '#2A2A2E', hair: '#222', lanyard: '#1F2C5C', sleeve: 'short', accent: '#52BF9E' },
    { id: 'pramuka', name: 'Pramuka', skin: '#DDA97E', shirt: '#A27C4C', pants: '#6B4E2E', hair: '#1B1B1B', scarf: true, beret: '#2B2B2B', sleeve: 'short', accent: '#D62B2B' },
    { id: 'batik', name: 'Batik Nusantara', skin: '#E5B58A', shirt: '#7A3B18', pants: '#2C2C2C', hair: '#141414', batik: true, sleeve: 'long', accent: '#F29E38' },
    { id: 'ksatria', name: 'Ksatria Rupiah', skin: '#EEC29A', shirt: '#E2AE2A', pants: '#B9861A', knight: true, sleeve: 'long', accent: '#FFD447' },
    { id: 'robot', name: 'Robot Koin', skin: '#C9D3DB', shirt: '#2FA89A', pants: '#1F6F67', robot: true, sleeve: 'long', accent: '#5CE1E6' }
  ];

  const PIV = { armL: [0.36, 1.1, 0], armR: [-0.36, 1.1, 0], legL: [0.13, 0.56, 0], legR: [-0.13, 0.56, 0] };

  function build(pr) {
    const C = (h, a) => hex(h, a);
    const skin = C(pr.skin), shirt = C(pr.shirt), pants = C(pr.pants);
    const dark = C('#2A2320'), white = C('#FFFFFF'), black = C('#151515'), pink = C('#F28E8E');
    const body = new GB(), armL = new GB(), armR = new GB(), legL = new GB(), legR = new GB();

    /* --- legs (pivot at hip) */
    for (const [g, s] of [[legL, 1], [legR, -1]]) {
      const legCol = pr.skirt ? C('#EDEDED') : pants;
      g.add(box(0.2, 0.46, 0.22, legCol), Xf().t(0, -0.25, 0));
      g.add(box(0.22, 0.11, 0.3, pr.robot ? C('#1C3D3A') : black), Xf().t(0, -0.5, 0.035));
    }
    /* --- hips / belt */
    body.add(box(0.5, 0.14, 0.3, pants), Xf().t(0, 0.6, 0));
    if (pr.belt) body.add(box(0.52, 0.05, 0.32, C(pr.belt)), Xf().t(0, 0.62, 0));
    if (pr.skirt) body.add(cyl(0.29, 0.37, 0.52, 14, pants, {}), Xf().t(0, 0.4, 0));
    /* --- torso */
    if (pr.robot) {
      body.add(box(0.56, 0.54, 0.36, shirt), Xf().t(0, 0.87, 0));
      body.add(cyl(0.13, 0.13, 0.04, 16, C('#F3C340'), {}), Xf().t(0, 0.9, 0.19).rx(Math.PI / 2));
      body.add(cyl(0.08, 0.08, 0.05, 12, C('#FFE27A', 0.7), {}), Xf().t(0, 0.9, 0.2).rx(Math.PI / 2));
    } else {
      body.add(box(0.54, 0.54, 0.32, shirt), Xf().t(0, 0.87, 0));
    }
    if (pr.knight) {
      body.add(box(0.58, 0.3, 0.36, C('#F2C744')), Xf().t(0, 0.98, 0));
      body.add(box(0.5, 0.62, 0.04, C('#C62828')), Xf().t(0, 0.76, -0.2).rx(-0.12)); // cape
      body.add(sphere(0.09, 10, 6, C('#D62B2B')), Xf().t(0, 0.98, 0.19).s(1, 1, 0.4));
    }
    if (pr.tie) body.add(box(0.07, 0.36, 0.02, C(pr.tie)), Xf().t(0, 0.92, 0.17));
    if (pr.logo) body.add(box(0.09, 0.09, 0.02, C('#F2C744')), Xf().t(0.15, 1.0, 0.17));
    if (pr.lanyard) {
      const ly = C(pr.lanyard);
      body.add(box(0.035, 0.34, 0.02, ly), Xf().t(0.08, 0.99, 0.17).rz(0.32));
      body.add(box(0.035, 0.34, 0.02, ly), Xf().t(-0.08, 0.99, 0.17).rz(-0.32));
      body.add(box(0.13, 0.16, 0.02, white), Xf().t(0, 0.8, 0.18));
      body.add(box(0.09, 0.04, 0.025, C('#2E63B8')), Xf().t(0, 0.84, 0.18));
    }
    if (pr.epaulette) {
      for (const s of [1, -1]) body.add(box(0.16, 0.04, 0.2, C(pr.epaulette)), Xf().t(0.2 * s, 1.15, 0));
      body.add(box(0.1, 0.07, 0.02, C(pr.epaulette)), Xf().t(-0.14, 1.0, 0.17));
    }
    if (pr.batik) {
      const pc = [C('#F2B04A'), C('#E3742F'), C('#F6D27A')];
      let k = 0;
      for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 3; xx++) {
        const px = -0.16 + xx * 0.16 + (yy % 2) * 0.05, py = 0.68 + yy * 0.13;
        for (const zz of [0.165, -0.165]) body.add(box(0.07, 0.07, 0.01, pc[(k++) % 3]), Xf().t(px, py, zz).rz(0.785));
      }
    }
    if (pr.scarf) {
      body.add(torus(0.15, 0.045, 14, 6, C('#D62B2B')), Xf().t(0, 1.14, 0.02));
      body.add(box(0.12, 0.2, 0.02, C('#F5F5F5')), Xf().t(0.03, 1.0, 0.17).rz(0.3));
      body.add(box(0.12, 0.2, 0.02, C('#D62B2B')), Xf().t(-0.03, 1.0, 0.175).rz(-0.3));
    }
    /* collar */
    if (!pr.hijab && !pr.robot && !pr.knight) {
      const col = pr.shirt === '#FFFFFF' ? C('#F1F1F1') : E.shade(shirt, 1.25);
      body.add(box(0.12, 0.06, 0.04, col), Xf().t(0.07, 1.13, 0.15).rz(-0.5));
      body.add(box(0.12, 0.06, 0.04, col), Xf().t(-0.07, 1.13, 0.15).rz(0.5));
    }
    /* --- neck + head */
    body.add(cyl(0.09, 0.1, 0.12, 10, skin, {}), Xf().t(0, 1.17, 0));
    const HY = 1.47;
    if (pr.robot) {
      body.add(box(0.6, 0.5, 0.52, C('#D7DEE4')), Xf().t(0, HY, 0));
      body.add(box(0.46, 0.17, 0.04, C('#38E1F0', 0.85)), Xf().t(0, HY + 0.03, 0.26));
      body.add(cyl(0.02, 0.02, 0.26, 6, C('#9AA5AE'), {}), Xf().t(0, HY + 0.37, 0));
      body.add(sphere(0.06, 10, 6, C('#FF4A4A', 0.9)), Xf().t(0, HY + 0.52, 0));
      for (const s of [1, -1]) body.add(cyl(0.07, 0.07, 0.06, 12, C('#9AA5AE'), {}), Xf().t(0.31 * s, HY, 0).rz(Math.PI / 2));
    } else {
      body.add(sphere(0.34, 18, 12, skin), Xf().t(0, HY, 0).s(1, 0.96, 0.98));
      // face
      for (const s of [1, -1]) {
        body.add(sphere(0.045, 8, 6, black), Xf().t(0.115 * s, HY + 0.02, 0.305).s(1, 1.25, 0.6));
        body.add(sphere(0.016, 6, 4, white, {}), Xf().t(0.105 * s, HY + 0.045, 0.33));
        body.add(sphere(0.05, 8, 6, pink), Xf().t(0.2 * s, HY - 0.07, 0.27).s(1, 0.6, 0.4));
      }
      body.add(box(0.1, 0.022, 0.02, C('#7A2E2E')), Xf().t(0, HY - 0.12, 0.318));
      if (pr.glasses) {
        for (const s of [1, -1]) body.add(torus(0.075, 0.013, 14, 4, black), Xf().t(0.115 * s, HY + 0.02, 0.33).rx(Math.PI / 2));
        body.add(box(0.08, 0.015, 0.015, black), Xf().t(0, HY + 0.03, 0.34));
      }
      if (pr.hijab) {
        const hj = C(pr.hijab);
        body.add(sphere(0.375, 18, 12, hj, { phi1: Math.PI * 0.72 }), Xf().t(0, HY + 0.01, -0.01).rx(Math.PI / 2));
        body.add(cyl(0.24, 0.45, 0.42, 16, hj, {}), Xf().t(0, 1.07, 0));
      } else if (pr.knight) {
        body.add(sphere(0.38, 16, 10, C('#E7B52F'), { phi0: Math.PI * 0.45 }), Xf().t(0, HY + 0.02, -0.02));
        body.add(box(0.06, 0.2, 0.42, C('#D62B2B')), Xf().t(0, HY + 0.36, -0.03));
        body.add(box(0.62, 0.06, 0.08, C('#E7B52F')), Xf().t(0, HY + 0.17, 0.3));
      } else {
        const hc = C(pr.hair || '#1d1917');
        body.add(sphere(0.36, 18, 10, hc, { phi0: Math.PI * 0.6 }), Xf().t(0, HY + 0.03, -0.01));
        body.add(sphere(0.355, 16, 8, hc, { phi0: Math.PI * 0.2, phi1: Math.PI * 0.65, a0: Math.PI * 0.42, a1: Math.PI * 1.58 }), Xf().t(0, HY + 0.02, -0.02));
        body.add(box(0.5, 0.09, 0.12, hc), Xf().t(0, HY + 0.22, 0.25).rx(0.45));
      }
      if (pr.cap) {
        const cc = C(pr.cap);
        body.add(box(0.36, 0.14, 0.52, cc), Xf().t(0, HY + 0.33, -0.02).rz(0.0));
        body.add(box(0.06, 0.06, 0.53, E.shade(cc, 0.7)), Xf().t(0, HY + 0.41, -0.02));
        body.add(box(0.08, 0.08, 0.02, C('#E8C14A')), Xf().t(0.1, HY + 0.33, 0.25));
      }
      if (pr.beret) body.add(sphere(0.33, 14, 6, C(pr.beret)), Xf().t(0.04, HY + 0.3, -0.02).rz(-0.15).s(1, 0.32, 1));
    }
    /* --- arms (pivot at shoulder) */
    for (const [g, s] of [[armL, 1], [armR, -1]]) {
      if (pr.sleeve === 'short') {
        g.add(box(0.16, 0.2, 0.18, shirt), Xf().t(0, -0.09, 0));
        g.add(box(0.13, 0.24, 0.14, skin), Xf().t(0, -0.3, 0));
      } else {
        g.add(box(0.16, 0.42, 0.18, pr.knight ? C('#D9A223') : shirt), Xf().t(0, -0.2, 0));
      }
      g.add(sphere(0.085, 10, 6, pr.robot ? C('#9AA5AE') : skin), Xf().t(0, -0.46, 0));
    }
    return { body, armL, armR, legL, legR };
  }

  const cache = new Map();
  function geo(i) { if (!cache.has(i)) cache.set(i, build(PRESETS[i])); return cache.get(i); }

  /* GPU meshes per renderer */
  function meshes(R, i) {
    R._av = R._av || new Map();
    if (!R._av.has(i)) {
      const g = geo(i);
      R._av.set(i, { body: R.mesh(g.body), armL: R.mesh(g.armL), armR: R.mesh(g.armR), legL: R.mesh(g.legL), legR: R.mesh(g.legR) });
    }
    return R._av.get(i);
  }

  const tmp = E.m4(), tmpL = E.m4();
  /* pose: {walk (phase), walkAmt, kick (0..1), fall (0..1), jump (bool), cheer (bool)} */
  function draw(R, i, x, y, z, rot, pose, o) {
    const M = meshes(R, i);
    pose = pose || {};
    const m = tmp; m.set(E.m4());
    E.translate(m, x, y, z); E.rotY(m, rot);
    const fall = pose.fall || 0;
    if (fall > 0) { E.translate(m, 0, 0.18 * fall, 0); E.rotX(m, -Math.PI / 2 * fall); }
    const sc = pose.scale || 1; if (sc !== 1) E.scale(m, sc, sc, sc);
    R.drawLit(M.body, m, o);
    const w = pose.walk || 0, wa = pose.walkAmt || 0;
    const sw = Math.sin(w) * 0.75 * wa;
    let aL = -sw * 0.8, aR = sw * 0.8, lL = sw, lR = -sw, azL = 0, azR = 0;
    if (pose.jump) { lL = -0.35; lR = 0.25; aL = -2.4; aR = -2.4; azL = 0.25; azR = -0.25; }
    if (pose.cheer) { aL = -2.9 + Math.sin(pose.t * 9) * 0.25; aR = -2.9 - Math.sin(pose.t * 9) * 0.25; azL = 0.3; azR = -0.3; }
    if (pose.kick > 0) { const k = Math.sin(Math.min(1, pose.kick) * Math.PI); lR = -1.5 * k; lL = 0.25 * k; aL = -0.9 * k; aR = 0.6 * k; }
    if (fall > 0.5) { aL = -2.6; aR = -2.6; azL = 0.6; azR = -0.6; lL = 0.2; lR = -0.2; }
    const part = (mesh, p, ax, az) => {
      tmpL.set(m); E.translate(tmpL, p[0], p[1], p[2]); if (az) E.rotZ(tmpL, az); E.rotX(tmpL, ax);
      R.drawLit(mesh, tmpL, o);
    };
    part(M.armL, PIV.armL, aL, azL); part(M.armR, PIV.armR, aR, azR);
    part(M.legL, PIV.legL, lL, 0); part(M.legR, PIV.legR, lR, 0);
  }

  /* thumbnails (data URLs) rendered once with a small offscreen renderer */
  let thumbs = null;
  function thumbnails() {
    if (thumbs) return thumbs;
    thumbs = [];
    try {
      const cv = document.createElement('canvas'); cv.width = 160; cv.height = 160;
      const R = new E.Renderer(cv, { preserve: true, alpha: true });
      R.resize(160, 160, 1);
      const env = CP.World ? CP.World.ENV.day : null;
      PRESETS.forEach((p, i) => {
        R.setView([0.9, 1.55, 3.0], [0, 1.05, 0], 0.62, 0.1, 50);
        R.begin(env || defaultEnv(), 0);
        const gl = R.gl; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        draw(R, i, 0, 0, 0, 0.35, { walk: 0, walkAmt: 0 });
        thumbs.push(cv.toDataURL('image/png'));
      });
      const ext = R.gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
    } catch (e) { console.warn(e); }
    return thumbs;
  }
  function defaultEnv() {
    return { top: [0.3, 0.6, 1], hor: [0.8, 0.9, 1], bot: [0.3, 0.3, 0.3], fog: [500, 900], fogCol: [1, 1, 1], sunDir: [0.4, 0.8, 0.45], sunCol: [0.95, 0.92, 0.85], skyCol: [0.62, 0.66, 0.78], gndCol: [0.38, 0.33, 0.3], stars: 0 };
  }

  CP.Avatars = { PRESETS, PIV, build, draw, meshes, thumbnails, defaultEnv };
})();
