/* Carousel Pengetahuan — Master Game (host otoritatif) + lawan AI */
(function () {
  'use strict';
  const CP = (window.CP = window.CP || {});
  const S = CP.S;
  const BOT_NAMES = ['Budi', 'Sari', 'Rizky', 'Dewi', 'Andi', 'Putri', 'Fajar', 'Nisa', 'Bayu', 'Intan', 'Dimas', 'Ayu', 'Raka', 'Wulan', 'Yoga', 'Citra', 'Galih', 'Lestari', 'Tegar', 'Maya', 'Arif', 'Rina'];
  const F = { DOWN: 1, ELIM: 2, KICK: 4, IMM: 8, AUTO: 16, BOT: 32, GONE: 64, CHEER: 256 };

  /* ticker that keeps running in background tabs (worker timer) */
  function ticker(ms, fn) {
    try {
      const blob = new Blob([`setInterval(()=>postMessage(0),${ms});`], { type: 'text/javascript' });
      const url = URL.createObjectURL(blob), w = new Worker(url);
      w.onmessage = fn; return { stop() { w.terminate(); URL.revokeObjectURL(url); } };
    } catch (e) { const iv = setInterval(fn, ms); return { stop() { clearInterval(iv); } }; }
  }

  class Host {
    constructor(o) {
      const C = window.CP_CONFIG;
      this.o = o; this.mode = o.mode; this.outs = o.outs || [];
      this.Q = C.questions; this.T = Object.assign({}, C.timing);
      if (o.fast) for (const k in this.T) this.T[k] = Math.max(0.6, this.T[k] / o.fast);
      this.max = C.maxPlayers || 40; this.ratio = C.capacityRatio || 0.8;
      this.players = new Map(); this.byCid = new Map();
      this.ph = 'lobby'; this.el = 0; this.dur = 0; this.q = -1; this.angle = 0;
      this.rooms = [0, 1, 2, 3].map(() => ({ count: 0, cap: 999, full: false }));
      this.cap = 999; this.rosterDirty = true; this.rosterT = 0; this.now = 0;
      for (const out of this.outs) { out.snapT = 0; out.onMessage((m) => this.handle(m)); }
      this.diff = o.diff || null;
      if (this.diff) this.addBots(this.diff.bots);
      this.last = performance.now();
      this.tk = ticker(50, () => { const n = performance.now(); const dt = Math.min(0.2, (n - this.last) / 1000); this.last = n; this.tick(dt); });
    }
    destroy() { this.tk.stop(); for (const o of this.outs) o.close && o.close(); }

    /* ------------------------------------------------ players */
    newN() { for (let n = 1; n < 250; n++) if (!this.players.has(n)) return n; return 250; }
    addPlayer(cid, name, av, bot) {
      const n = this.newN();
      const P = { n, cid, name, av, bot: !!bot, x: 0, z: 0, y: S.DECK_Y, rot: 0, vx: 0, vz: 0, vy: 0, down: 0, immune: 0, elim: false, gone: false, auto: null, room: -1, enteredAt: 0, kickT: 0, kickAnim: 0, lastSeen: this.now, correct: 0, flags: 0, ai: {}, cheer: false };
      this.players.set(n, P); if (cid) this.byCid.set(cid, P); this.rosterDirty = true; return P;
    }
    addBots(k) {
      const names = BOT_NAMES.slice().sort(() => Math.random() - 0.5);
      for (let i = 0; i < k; i++) this.addPlayer(null, names[i % names.length], (Math.random() * CP.Avatars.PRESETS.length) | 0, true);
    }
    alive() { const a = []; for (const P of this.players.values()) if (!P.elim) a.push(P); return a; }

    /* ------------------------------------------------ messaging */
    send(msg) { for (const o of this.outs) o.broadcast(msg); }
    handle(m) {
      if (!m || !m.t) return;
      let P = m.cid ? this.byCid.get(m.cid) : null;
      if (!P && m.n) { P = this.players.get(m.n); if (P && m.cid && P.cid !== m.cid) P = null; }
      if (P && !P.bot) P.lastSeen = this.now;
      switch (m.t) {
        case 'ping': this.send({ t: 'pong', cid: m.cid, ph: this.ph, count: this.humanCount(), max: this.max }); break;
        case 'join': {
          const name = String(m.name || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 15);
          const ex = this.byCid.get(m.cid);
          if (ex) { ex.name = name || ex.name; ex.av = m.av | 0; this.rosterDirty = true; this.send({ t: 'jr', cid: m.cid, ok: true, n: ex.n, ph: this.ph }); break; }
          if (!name) { this.send({ t: 'jr', cid: m.cid, ok: false, why: 'name' }); break; }
          for (const Q of this.players.values()) if (!Q.gone && Q.name.toLowerCase() === name.toLowerCase()) { this.send({ t: 'jr', cid: m.cid, ok: false, why: 'name' }); return; }
          if (this.ph !== 'lobby') { this.send({ t: 'jr', cid: m.cid, ok: false, why: 'started' }); break; }
          if (this.humanCount() >= this.max) { this.send({ t: 'jr', cid: m.cid, ok: false, why: 'full' }); break; }
          const NP = this.addPlayer(m.cid, name, m.av | 0, false);
          this.send({ t: 'jr', cid: m.cid, ok: true, n: NP.n, ph: this.ph });
          break;
        }
        case 'hb': break;
        case 'rejoin':
          if (P && P.cid === m.cid) { if (P.gone) { P.gone = false; this.rosterDirty = true; } this.send({ t: 'jr', cid: m.cid, ok: true, n: P.n, ph: this.ph, re: 1 }); }
          else if (!P && this.ph === 'lobby' && m.name) this.handle({ t: 'join', cid: m.cid, name: m.name, av: m.av });
          break;
        case 'av': if (P) { P.av = m.av | 0; this.rosterDirty = true; } break;
        case 'p':
          if (P && !P.bot) {
            if (!(P.ejectUntil > this.now)) { P.x = m.x; P.z = m.z; }
            P.y = m.y; P.rot = m.r; P.flags = m.f | 0; P.down = (m.f & F.DOWN) ? 1 : 0; P.immune = (m.f & F.IMM) ? 1 : 0; P.auto = (m.f & F.AUTO) ? 1 : null;
          }
          break;
        case 'k': if (P && !P.elim) { P.x = m.x; P.z = m.z; P.rot = m.r; P.kickAnim = 0.35; this.kick(P); } break;
        case 'leave': case 'bye': {
          const L = m.cid ? this.byCid.get(m.cid) : P;
          if (!L) break;
          if (this.ph === 'lobby') { this.players.delete(L.n); if (L.cid) this.byCid.delete(L.cid); }
          else { L.gone = true; L.elim = true; }
          this.rosterDirty = true; break;
        }
        default: break;
      }
    }
    humanCount() { let k = 0; for (const P of this.players.values()) if (!P.bot && !P.gone) k++; return k; }
    roster() {
      const l = [];
      for (const P of this.players.values()) l.push([P.n, P.name, P.av, (P.bot ? 1 : 0) | (P.elim ? 2 : 0) | (P.gone ? 4 : 0), P.correct]);
      this.send({ t: 'ros', l, max: this.max, count: this.humanCount() });
    }

    /* ------------------------------------------------ phases */
    setPhase(ph, dur, extra) {
      this.ph = ph; this.el = 0; this.dur = dur || 0;
      this.send(Object.assign({ t: 'ph', ph, q: this.q, dur: this.dur, total: this.Q.length }, extra || {}));
      if (this.onPhase) this.onPhase(ph);
    }
    start() {
      if (this.ph !== 'lobby' && this.ph !== 'victory' && this.ph !== 'over' && this.ph !== 'ended') return false;
      if (this.players.size === 0) return false;
      for (const P of this.players.values()) { P.elim = !!P.gone; P.down = 0; P.correct = 0; P.auto = null; P.vx = P.vz = 0; }
      this.q = -1; this.rosterDirty = true;
      const spots = S.deckSpots(this.players.size, Math.random, this.angle), sp = [];
      let k = 0;
      for (const P of this.players.values()) { const s = spots[k++]; sp.push([P.n, +s[0].toFixed(2), +s[1].toFixed(2), +s[2].toFixed(2)]); if (P.bot) { P.x = s[0]; P.z = s[1]; P.rot = s[2]; P.y = S.DECK_Y; } }
      this.setPhase('intro', this.T.intro, { sp });
      return true;
    }
    end() { const w = this.alive().map((P) => P.n); this.setPhase('ended', 0, { win: w }); }
    toLobby() {
      for (const [n, P] of this.players) { if (P.gone) { this.players.delete(n); if (P.cid) this.byCid.delete(P.cid); } else { P.elim = false; P.down = 0; P.auto = null; P.correct = 0; } }
      this.q = -1; this.rosterDirty = true; this.setPhase('lobby', 0);
    }
    nextQuestion() {
      this.q++;
      for (const P of this.players.values()) { P.ai = {}; P.room = -1; }
      this.setPhase('question', this.T.question);
    }
    beginRun() {
      const alive = this.alive().length, isLast = this.q === this.Q.length - 1;
      this.cap = S.capacity(alive, isLast, this.ratio);
      this.setPhase('run', this.T.run, { cap: this.cap, last: isLast ? 1 : 0 });
    }
    reveal() {
      const ans = this.Q[this.q].answer, out = [], safe = [];
      for (const P of this.players.values()) {
        if (P.elim) continue;
        const r = S.roomOf(P.x, P.z);
        if (r === ans && !P.gone) safe.push(P); else out.push(P);
      }
      // Soal terakhir memakai aturan yang sama dengan soal lain: kapasitas kamar tetap
      // 80% dari pemain yang masih bertahan, dan SEMUA pemain yang berada di kamar
      // jawaban benar bertahan - bila lebih dari satu, semuanya menjadi juara.
      for (const P of safe) P.correct++;
      for (const P of out) { P.elim = true; P.elimAt = this.now; }
      this.rosterDirty = true;
      this.setPhase('reveal', this.T.reveal, { ans, out: out.map((P) => P.n), safe: safe.map((P) => P.n) });
    }
    pause() {
      const al = this.alive(), spots = S.deckSpots(al.length, Math.random, this.angle), sp = [];
      al.forEach((P, k) => {
        const s = spots[k]; sp.push([P.n, +s[0].toFixed(2), +s[1].toFixed(2), +s[2].toFixed(2)]);
        if (P.bot) { P.down = 0; P.vx = P.vz = 0; P.auto = S.route(P.x, P.z, s[0], s[1], -1); P.autoRot = s[2]; }
      });
      this.setPhase('pause', this.T.pause, { sp });
    }
    victory() {
      const al = this.alive(), spots = S.deckSpots(al.length, Math.random, this.angle), sp = [];
      al.forEach((P, k) => {
        const s = spots[k]; sp.push([P.n, +s[0].toFixed(2), +s[1].toFixed(2), +s[2].toFixed(2)]);
        if (P.bot) { P.down = 0; P.vx = P.vz = 0; P.auto = S.route(P.x, P.z, s[0], s[1], -1); P.autoRot = s[2]; }
      });
      this.setPhase('victory', 0, { win: al.map((P) => P.n), sp });
    }

    /* ------------------------------------------------ combat */
    kick(A) {
      const list = [];
      for (const P of this.players.values()) if (!P.elim && !P.gone) list.push({ id: P.n, x: P.x, z: P.z, y: P.y, down: P.down > 0, immune: P.immune > 0, auto: !!P.auto, elim: false });
      const hits = S.kickHits({ id: A.n, x: A.x, z: A.z, rot: A.rot }, list);
      for (const h of hits) {
        const V = this.players.get(h.id); if (!V) continue;
        const s = h.downed ? 8.6 : 5.6, dn = h.downed ? 0 : 3.0;
        if (V.bot) {
          V.vx = h.dx * s; V.vz = h.dz * s;
          V.down = h.downed ? Math.max(V.down, 1.4) : 3.0; V.ai.path = null;
        }
        this.send({ t: 'kd', v: V.n, by: A.n, dx: +h.dx.toFixed(3), dz: +h.dz.toFixed(3), s, dn });
      }
    }
    roomCounts() {
      for (const r of this.rooms) { r.count = 0; r.full = false; r.cap = this.ph === 'run' ? this.cap : 999; }
      const occ = [[], [], [], []];
      for (const P of this.players.values()) {
        if (P.elim) { P.room = -1; continue; }
        const r = (P.ejectUntil > this.now) ? -1 : S.roomOf(P.x, P.z);
        if (r !== P.room) { P.room = r; P.enteredAt = this.now; }
        if (r >= 0) occ[r].push(P);
      }
      occ.forEach((list, i) => {
        const R = this.rooms[i];
        if (this.ph === 'run' && list.length > R.cap) {
          list.sort((a, b) => b.enteredAt - a.enteredAt);
          const extra = list.splice(0, list.length - R.cap);
          for (const P of extra) {
            P.room = -1; P.ejectUntil = this.now + 1.0;
            const d = S.doorOut(i, 1.7);
            if (P.bot) { P.x = d[0]; P.z = d[1]; P.down = 0.6; P.ai.path = null; P.ai.target = -1; }
            this.send({ t: 'ej', v: P.n, rm: i });
          }
        }
        R.count = list.length; R.full = this.ph === 'run' && R.count >= R.cap;
      });
    }

    /* ------------------------------------------------ main loop */
    tick(dt) {
      this.now += dt; this.el += dt;
      const om = S.omega(this.ph, this.el, this.dur), da = om * dt;
      this.angle += da;
      const T = this.T;
      // bots
      for (const P of this.players.values()) if (P.bot && !P.elim) this.botStep(P, dt, da);
      if (this.ph === 'run' || this.ph === 'question' || this.ph === 'lock') this.roomCounts();
      // phase machine
      if (this.ph === 'intro' && this.el >= this.dur) this.nextQuestion();
      else if (this.ph === 'question' && this.el >= this.dur) this.beginRun();
      else if (this.ph === 'run' && this.el >= this.dur) this.setPhase('lock', T.lock);
      else if (this.ph === 'lock' && this.el >= this.dur) this.reveal();
      else if (this.ph === 'reveal' && this.el >= this.dur) {
        if (this.alive().length === 0) this.setPhase('over', 0);
        else if (this.q >= this.Q.length - 1) this.victory();
        else this.pause();
      } else if (this.ph === 'pause' && this.el >= this.dur) this.nextQuestion();
      // timeouts for remote players
      if (this.mode === 'multi') {
        for (const [n, P] of this.players) {
          if (P.bot || P.gone) continue;
          if (this.now - P.lastSeen > (this.ph === 'lobby' ? 40 : 30)) {
            if (this.ph === 'lobby') { this.players.delete(n); if (P.cid) this.byCid.delete(P.cid); } else { P.gone = true; P.elim = true; }
            this.rosterDirty = true;
          }
        }
      }
      // roster
      this.rosterT -= dt;
      if (this.rosterDirty || this.rosterT <= 0) { this.rosterDirty = false; this.rosterT = 3; this.roster(); }
      // snapshots (rate per output)
      for (const o of this.outs) {
        o.snapT -= dt;
        if (o.snapT <= 0) { o.snapT += 1 / (o.rate || 8); if (o.snapT < 0) o.snapT = 0; o.broadcast(this.snapshot()); }
      }
    }
    snapshot() {
      const p = [];
      for (const P of this.players.values()) {
        if (P.gone && P.elim && this.now - (P.elimAt || 0) > 4) continue;
        let f = 0;
        if (P.bot) f = (P.down > 0 ? F.DOWN : 0) | (P.kickAnim > 0 ? F.KICK : 0) | (P.immune > 0 ? F.IMM : 0) | (P.auto ? F.AUTO : 0) | F.BOT | (P.cheer ? F.CHEER : 0);
        else f = P.flags & ~(F.ELIM | F.GONE);
        if (P.elim) f |= F.ELIM; if (P.gone) f |= F.GONE;
        p.push([P.n, Math.round(P.x * 20), Math.round(P.z * 20), Math.round(P.y * 20), Math.round(P.rot * 100), f]);
      }
      const rem = this.dur > 0 ? Math.max(0, Math.round((this.dur - this.el) * 1000)) : -1;
      return { t: 's', ph: this.ph, q: this.q, rem, a: Math.round(this.angle * 1000), p, rm: this.rooms.map((r) => [r.count, r.cap, r.full ? 1 : 0]), al: this.alive().length };
    }

    /* ------------------------------------------------ AI */
    botStep(P, dt, da) {
      const D = this.diff || CP_CONFIG.difficulty.menengah, ai = P.ai, ph = this.ph;
      if (P.kickAnim > 0) P.kickAnim -= dt;
      if (P.kickT > 0) P.kickT -= dt;
      if (P.immune > 0) P.immune -= dt;
      S.carry(P, da);
      const ctx = { confined: ph === 'intro' || ph === 'question' || ph === 'lobby', angle: this.angle, full: this.rooms.map((r) => r.full) };
      if (P.down > 0) {
        P.down -= dt; if (P.down <= 0) { P.down = 0; P.immune = 1.2; }
        S.step(P, dt, [0, 0], 0, ctx); return;
      }
      if (P.auto) { // follow waypoints without collision
        const w = P.auto[0]; const dx = w[0] - P.x, dz = w[1] - P.z, d = Math.hypot(dx, dz), sp = 8.5 * dt;
        if (d <= sp) { P.x = w[0]; P.z = w[1]; P.auto.shift(); if (!P.auto.length) { P.auto = null; P.rot = P.autoRot || P.rot; } }
        else { P.x += dx / d * sp; P.z += dz / d * sp; P.rot = Math.atan2(dx, dz); }
        P.y = S.floorY(P.x, P.z); return;
      }
      let dir = [0, 0], speed = D.speed;
      if (ph === 'lock' || ph === 'reveal') { S.step(P, dt, [0, 0], 0, ctx); return; }
      if (ph === 'victory') { P.cheer = true; if (!P.air && Math.random() < dt * 0.8) P.vy = S.JUMP_V * 0.8; S.step(P, dt, [0, 0], 0, ctx); return; }
      P.cheer = false;
      if (ph === 'intro' || ph === 'question' || ph === 'pause') {
        ai.wt = (ai.wt || 0) - dt;
        if (!ai.goal || ai.wt <= 0) {
          const a = Math.random() * Math.PI * 2, r = 2.2 + Math.random() * 4;
          ai.goal = [Math.sin(a) * r, Math.cos(a) * r]; ai.wt = 1.5 + Math.random() * 3; ai.idle = Math.random() < 0.4;
        }
        if (!ai.idle) { const dx = ai.goal[0] - P.x, dz = ai.goal[1] - P.z, d = Math.hypot(dx, dz); if (d > 0.4) dir = [dx / d, dz / d]; speed *= 0.55; }
        if (!P.air && Math.random() < dt * 0.08) P.vy = S.JUMP_V;
        this.botAggro(P, dt, D, 0.35);
      } else if (ph === 'run') {
        if (ai.hunter === undefined) ai.hunter = Math.random() < D.chaseHuman;
        if (ai.react === undefined) ai.react = D.react[0] + Math.random() * (D.react[1] - D.react[0]);
        const ans = this.Q[this.q].answer;
        if (this.el > ai.react && (ai.target === undefined || ai.target < 0)) {
          ai.target = Math.random() < D.accuracy ? ans : [0, 1, 2, 3].filter((i) => i !== ans)[(Math.random() * 3) | 0];
          ai.path = null;
        }
        if (ai.target >= 0 && this.rooms[ai.target].full && P.room !== ai.target) {
          const open = [0, 1, 2, 3].filter((i) => !this.rooms[i].full);
          if (open.length) { ai.target = (open.includes(ans) && Math.random() < D.accuracy) ? ans : open[(Math.random() * open.length) | 0]; ai.path = null; }
        }
        // hunters chase a human until 6s before the end
        let chasing = false;
        if (ai.hunter && this.el < this.dur - 6) {
          let best = null, bd = 7;
          for (const Q of this.players.values()) if (!Q.bot && !Q.elim && !Q.gone) { const d = Math.hypot(Q.x - P.x, Q.z - P.z); if (d < bd) { bd = d; best = Q; } }
          if (best) {
            chasing = true; const dx = best.x - P.x, dz = best.z - P.z, d = Math.hypot(dx, dz) || 1;
            if (d > 0.9) dir = [dx / d, dz / d]; else P.rot = Math.atan2(dx, dz);
            if (d < 1.3 && P.kickT <= 0 && !(best.immune > 0)) { P.rot = Math.atan2(dx, dz); this.botKick(P); }
            ai.path = null;
          }
        }
        if (!chasing && ai.target >= 0) {
          if (!ai.path) { ai.spot = S.randomInRoom(ai.target); ai.path = S.route(P.x, P.z, ai.spot[0], ai.spot[1], ai.target); }
          const w = ai.path[0];
          if (w) {
            const dx = w[0] - P.x, dz = w[1] - P.z, d = Math.hypot(dx, dz);
            if (d < 0.45) ai.path.shift(); else dir = [dx / d, dz / d];
          }
          // pushing downed rivals out of my room
          if (P.room >= 0 && P.room === ai.target && Math.random() < D.pushOut) {
            for (const Q of this.players.values()) {
              if (Q === P || Q.elim || !(Q.down > 0) || S.roomOf(Q.x, Q.z) !== P.room) continue;
              const door = S.doorOut(P.room, 0); const ox = door[0] - Q.x, oz = door[1] - Q.z, ol = Math.hypot(ox, oz) || 1;
              const bx = Q.x - ox / ol * 0.8, bz = Q.z - oz / ol * 0.8;
              const dx = bx - P.x, dz = bz - P.z, d = Math.hypot(dx, dz);
              if (d < 4) { if (d > 0.25) dir = [dx / d, dz / d]; else { P.rot = Math.atan2(ox, oz); if (P.kickT <= 0) this.botKick(P); } }
              break;
            }
          }
          this.botAggro(P, dt, D, 1);
        }
        // stuck detection
        ai.chk = (ai.chk || 0) + dt;
        if (ai.chk > 1.0) {
          if (ai.lx !== undefined && Math.hypot(P.x - ai.lx, P.z - ai.lz) < 0.3 && (dir[0] || dir[1])) { ai.path = null; P.vx += (Math.random() - 0.5) * 6; P.vz += (Math.random() - 0.5) * 6; }
          ai.chk = 0; ai.lx = P.x; ai.lz = P.z;
        }
      }
      S.step(P, dt, dir, speed, ctx);
      // bots also avoid each other a bit
      for (const Q of this.players.values()) {
        if (Q === P || Q.elim || Q.down > 0 || Q.auto) continue;
        const dx = P.x - Q.x, dz = P.z - Q.z, d = Math.hypot(dx, dz);
        if (d < 0.7 && d > 1e-3) { const k = (0.7 - d) * 0.5; P.x += dx / d * k; P.z += dz / d * k; }
      }
    }
    botAggro(P, dt, D, mul) {
      if (P.kickT > 0 || Math.random() > D.kickRate * dt * mul) return;
      for (const Q of this.players.values()) {
        if (Q === P || Q.elim || Q.immune > 0 || Q.auto) continue;
        const dx = Q.x - P.x, dz = Q.z - P.z, d = Math.hypot(dx, dz);
        if (d < 1.3) { P.rot = Math.atan2(dx, dz); this.botKick(P); return; }
      }
    }
    botKick(P) { P.kickT = 0.9 + Math.random() * 0.6; P.kickAnim = 0.35; this.kick(P); }
  }
  Host.F = F;
  CP.Host = Host;
})();
