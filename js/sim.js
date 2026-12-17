/* Carousel Pengetahuan — konstanta arena & fisika bersama (host, bot, klien) */
(function () {
  'use strict';
  const CP = (window.CP = window.CP || {});

  const S = {
    DECK_R: 7.25, DECK_Y: 0.62, RAIL_R: 6.95, CONFINE_R: 6.45, COLUMN_R: 1.6,
    POLE_N: 12, POLE_R: 6.95, POLE_RAD: 0.13,
    PLAYER_R: 0.36, ARENA_R: 25.5,
    SPEED: 5.4, JUMP_V: 8.6, GRAV: 26,
    ROOM_DIST: 17.2, W: 7.6, D: 6.4, T: 0.32, DOOR: 2.9, WALL_H: 2.5,
    SLEIGHS: [0.35, 0.35 + Math.PI / 2, 0.35 + Math.PI, 0.35 + Math.PI * 1.5], SLEIGH_R: 4.85, SLEIGH_RAD: 0.62,
    LETTERS: ['A', 'B', 'C', 'D'],
    ROOM_COL: ['#6A35A8', '#1FA37C', '#F29E1F', '#2E63B8'],
    OMEGA: 0.42, OMEGA_FEST: 0.75
  };

  /* ---- rooms (A kiri-atas, B kanan-atas, C kiri-bawah, D kanan-bawah dari pandangan burung) */
  S.rooms = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([dx, dz], i) => {
    const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    const yaw = Math.atan2(-dx, -dz);
    return { i, letter: S.LETTERS[i], x: dx * S.ROOM_DIST, z: dz * S.ROOM_DIST, yaw, c: Math.cos(yaw), s: Math.sin(yaw), dirX: dx, dirZ: dz };
  });
  S.toLocal = (rm, x, z) => { const dx = x - rm.x, dz = z - rm.z; return [rm.c * dx - rm.s * dz, rm.s * dx + rm.c * dz]; };
  S.toWorld = (rm, lx, lz) => [rm.x + rm.c * lx + rm.s * lz, rm.z - rm.s * lx + rm.c * lz];
  S.insideRoom = (rm, x, z) => { const [lx, lz] = S.toLocal(rm, x, z); return Math.abs(lx) < S.W / 2 && lz > -S.D / 2 && lz < S.D / 2; };
  S.roomOf = (x, z) => { for (const rm of S.rooms) if (S.insideRoom(rm, x, z)) return rm.i; return -1; };
  S.doorOut = (i, k) => S.toWorld(S.rooms[i], 0, S.D / 2 + S.T + (k || 1.4));
  S.doorIn = (i, k) => S.toWorld(S.rooms[i], 0, S.D / 2 - (k || 0.9));
  S.randomInRoom = (i, rnd) => { rnd = rnd || Math.random; return S.toWorld(S.rooms[i], (rnd() - 0.5) * (S.W - 1.2), (rnd() - 0.5) * (S.D - 1.4) - 0.3); };

  const WALLS = (() => {
    const W = S.W, D = S.D, T = S.T, DR = S.DOOR;
    const fw = (W / 2 + T - DR / 2) / 2, fc = DR / 2 + fw;
    return [
      [0, -D / 2 - T / 2, W / 2 + T, T / 2],
      [-W / 2 - T / 2, 0, T / 2, D / 2 + T],
      [W / 2 + T / 2, 0, T / 2, D / 2 + T],
      [-fc, D / 2 + T / 2, fw, T / 2],
      [fc, D / 2 + T / 2, fw, T / 2]
    ];
  })();
  S.WALLS = WALLS;

  S.floorY = (x, z) => (x * x + z * z < S.DECK_R * S.DECK_R ? S.DECK_Y : 0);
  /* Kapasitas kamar = ratio (80%) x jumlah pemain yang masih bertahan.
     Berlaku untuk SEMUA soal, termasuk soal terakhir. Parameter isLast
     dipertahankan demi kompatibilitas pemanggilan lama.
     Pembulatan dapat diatur lewat capacityRound di js/config.js. */
  S.capacity = (alive, isLast, ratio) => {
    const C = window.CP_CONFIG || {};
    const r = ratio || C.capacityRatio || 0.8;
    const mode = C.capacityRound || 'floor';
    const raw = alive * r;
    const n = mode === 'ceil' ? Math.ceil(raw) : mode === 'round' ? Math.round(raw) : Math.floor(raw);
    return Math.max(1, Math.min(alive, n));
  };

  /* carousel angular velocity (rad/s) for a given phase */
  S.omega = (ph, el, dur) => {
    if (ph === 'question') {
      if (el < 1.2) return S.OMEGA * (el / 1.2);
      if (el > dur - 1.4) return S.OMEGA * Math.max(0, (dur - el) / 1.4);
      return S.OMEGA;
    }
    if (ph === 'victory') return S.OMEGA_FEST * Math.min(1, el / 2);
    if (ph === 'lobby') return 0.12;
    return 0;
  };

  function circlePush(e, cx, cz, rad) {
    const dx = e.x - cx, dz = e.z - cz, d = Math.hypot(dx, dz), m = rad + S.PLAYER_R;
    if (d < m) { if (d < 1e-4) { e.x += m; return; } e.x = cx + dx / d * m; e.z = cz + dz / d * m; return true; }
    return false;
  }
  function boxPushLocal(p, bx, bz, hx, hz, r) {
    const cx = Math.max(bx - hx, Math.min(p[0], bx + hx)), cz = Math.max(bz - hz, Math.min(p[1], bz + hz));
    let dx = p[0] - cx, dz = p[1] - cz; const d = Math.hypot(dx, dz);
    if (d >= r) return false;
    if (d > 1e-5) { p[0] = cx + dx / d * r; p[1] = cz + dz / d * r; return true; }
    // centre inside the box: push out along smallest axis
    const ox = hx - Math.abs(p[0] - bx), oz = hz - Math.abs(p[1] - bz);
    if (ox < oz) p[0] = bx + Math.sign(p[0] - bx || 1) * (hx + r); else p[1] = bz + Math.sign(p[1] - bz || 1) * (hz + r);
    return true;
  }

  /* ctx: {confined, angle, full:[bool x4], ghost(bool)} ; e: {x,z,room} */
  S.collide = (e, ctx) => {
    const r = S.PLAYER_R;
    let d = Math.hypot(e.x, e.z);
    if (d > S.ARENA_R - r) { const k = (S.ARENA_R - r) / d; e.x *= k; e.z *= k; d = S.ARENA_R - r; }
    if (d < S.COLUMN_R + r) { if (d < 1e-4) { e.x = S.COLUMN_R + r; e.z = 0; } else { const k = (S.COLUMN_R + r) / d; e.x *= k; e.z *= k; } d = S.COLUMN_R + r; }
    if (ctx.confined) {
      if (d > S.CONFINE_R) { const k = S.CONFINE_R / d; e.x *= k; e.z *= k; }
    } else if (d > S.POLE_R - 1 && d < S.POLE_R + 1) {
      for (let i = 0; i < S.POLE_N; i++) {
        const a = ctx.angle + i * Math.PI * 2 / S.POLE_N;
        circlePush(e, Math.sin(a) * S.POLE_R, Math.cos(a) * S.POLE_R, S.POLE_RAD);
      }
    }
    if (d < S.DECK_R) {
      for (const sa of S.SLEIGHS) { const a = sa + ctx.angle; circlePush(e, Math.sin(a) * S.SLEIGH_R, Math.cos(a) * S.SLEIGH_R, S.SLEIGH_RAD); }
    }
    if (d > 9) {
      for (const rm of S.rooms) {
        const dx = e.x - rm.x, dz = e.z - rm.z;
        if (dx * dx + dz * dz > 64) continue;
        const p = S.toLocal(rm, e.x, e.z);
        let hit = false;
        for (const w of WALLS) hit = boxPushLocal(p, w[0], w[1], w[2], w[3], r) || hit;
        if (ctx.full && ctx.full[rm.i] && e.room !== rm.i && !ctx.ghost) {
          if (Math.abs(p[0]) < S.DOOR / 2 + 0.05 && p[1] > S.D / 2 - 1.3 && p[1] < S.D / 2 + S.T + r) { p[1] = S.D / 2 + S.T + r; hit = true; e.blocked = rm.i; }
        }
        if (hit) { const w = S.toWorld(rm, p[0], p[1]); e.x = w[0]; e.z = w[1]; }
      }
    }
    e.room = S.roomOf(e.x, e.z);
  };

  /* rotate a point around Y (same convention as rendering Ry) */
  S.rotY = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c + z * s, -x * s + z * c]; };
  S.lerpAngle = (a, b, t) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; };

  /* integrate one entity. dir: [dx,dz] normalised or [0,0] */
  S.step = (e, dt, dir, speed, ctx) => {
    const mx = dir[0] * speed, mz = dir[1] * speed;
    e.x += (mx + (e.vx || 0)) * dt; e.z += (mz + (e.vz || 0)) * dt;
    const k = Math.exp(-3.6 * dt); e.vx = (e.vx || 0) * k; e.vz = (e.vz || 0) * k;
    if (Math.abs(e.vx) < 0.02) e.vx = 0; if (Math.abs(e.vz) < 0.02) e.vz = 0;
    if (dir[0] || dir[1]) e.rot = S.lerpAngle(e.rot || 0, Math.atan2(dir[0], dir[1]), 1 - Math.exp(-14 * dt));
    S.collide(e, ctx);
    const fy = S.floorY(e.x, e.z);
    e.vy = (e.vy || 0) - S.GRAV * dt; e.y = (e.y || 0) + e.vy * dt;
    if (e.y <= fy) { e.y = fy; e.vy = 0; e.air = false; } else if (e.y > fy + 0.05) e.air = true;
  };
  S.carry = (e, ang) => { if (!ang) return; if (e.x * e.x + e.z * e.z < S.DECK_R * S.DECK_R) { const p = S.rotY(e.x, e.z, ang); e.x = p[0]; e.z = p[1]; e.rot = (e.rot || 0) + ang; } };

  /* spawn positions on the deck (rejection sampling) */
  S.deckSpots = (n, rnd, angle) => {
    rnd = rnd || Math.random; const out = [];
    let guard = 0, minD = 1.05;
    while (out.length < n && guard++ < 6000) {
      if (guard % 1500 === 0) minD *= 0.85;
      const a = rnd() * Math.PI * 2, r = 2.3 + Math.sqrt(rnd()) * (S.CONFINE_R - 2.5);
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      let ok = true;
      for (const sa of S.SLEIGHS) { const b = sa + (angle || 0); if (Math.hypot(x - Math.sin(b) * S.SLEIGH_R, z - Math.cos(b) * S.SLEIGH_R) < S.SLEIGH_RAD + 0.55) { ok = false; break; } }
      if (ok) for (const p of out) if (Math.hypot(p[0] - x, p[1] - z) < minD) { ok = false; break; }
      if (ok) out.push([x, z, Math.atan2(-x, -z)]);
    }
    while (out.length < n) { const a = rnd() * 6.28; out.push([Math.sin(a) * 4, Math.cos(a) * 4, 0]); }
    return out;
  };

  /* waypoint route avoiding walls / central column */
  S.route = (x, z, tx, tz, targetRoom) => {
    const pts = [];
    const cur = S.roomOf(x, z);
    if (cur >= 0 && cur !== targetRoom) { pts.push(S.doorIn(cur, 0.6), S.doorOut(cur, 1.3)); x = pts[1][0]; z = pts[1][1]; }
    if (targetRoom >= 0 && cur !== targetRoom) {
      const o = S.doorOut(targetRoom, 1.5);
      detour(pts, x, z, o[0], o[1]); pts.push(o, S.doorIn(targetRoom, 0.9));
    } else detour(pts, x, z, tx, tz);
    pts.push([tx, tz]);
    return pts;
  };
  function detour(pts, x, z, tx, tz) {
    // if segment passes close to the column, add a side waypoint
    const vx = tx - x, vz = tz - z, L2 = vx * vx + vz * vz || 1;
    let t = -(x * vx + z * vz) / L2; t = Math.max(0, Math.min(1, t));
    const px = x + vx * t, pz = z + vz * t, d = Math.hypot(px, pz);
    if (d < S.COLUMN_R + 0.9 && t > 0.02 && t < 0.98) {
      let nx = -vz, nz = vx; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      if (px * nx + pz * nz < 0) { nx = -nx; nz = -nz; }
      pts.push([nx * (S.COLUMN_R + 1.4), nz * (S.COLUMN_R + 1.4)]);
    }
  }

  /* kick resolution: returns list of {id, dx, dz, downed} */
  S.kickHits = (att, list) => {
    const hits = [], fx = Math.sin(att.rot), fz = Math.cos(att.rot);
    for (const p of list) {
      if (p.id === att.id || p.elim || p.immune || p.auto) continue;
      const dx = p.x - att.x, dz = p.z - att.z, d = Math.hypot(dx, dz);
      if (d > 1.55 || d < 1e-3) continue;
      if ((dx * fx + dz * fz) / d < 0.34) continue;
      if (!p.down && (p.y || 0) - S.floorY(p.x, p.z) > 0.35) continue; // airborne dodges
      hits.push({ id: p.id, dx: dx / d, dz: dz / d, downed: !!p.down });
      if (hits.length >= 3) break;
    }
    return hits;
  };

  /* seeded rng */
  S.rng = (seed) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; };

  CP.S = S;
})();
