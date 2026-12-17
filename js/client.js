/* Carousel Pengetahuan — klien permainan: pemain lokal, kamera, interpolasi, efek, HUD */
(function () {
  'use strict';
  const CP = (window.CP = window.CP || {});
  const S = CP.S, E = CP.E;
  const F = { DOWN: 1, ELIM: 2, KICK: 4, IMM: 8, AUTO: 16, BOT: 32, GONE: 64, CHEER: 256 };
  const $ = (id) => document.getElementById(id);

  /* ======================================================= INPUT */
  const Input = {
    keys: new Set(), jump: false, kick: false, joy: [0, 0], drag: [0, 0], zoom: 1, camToggle: false, enabled: true,
    init() {
      const typing = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA'); };
      addEventListener('keydown', (e) => {
        if (typing()) return;
        const k = e.key;
        if (k.startsWith('Arrow')) { this.keys.add(k); e.preventDefault(); }
        else if (k === 'a' || k === 'A') { if (!e.repeat) this.jump = true; }
        else if (k === 'd' || k === 'D') { if (!e.repeat) this.kick = true; }
        else if (k === 'c' || k === 'C') { if (!e.repeat) this.camToggle = true; }
        else if (k === 'q' || k === 'Q' || k === 'e' || k === 'E') this.keys.add(k.toLowerCase());
        else if (k === '+' || k === '=') this.zoom *= 0.88;
        else if (k === '-' || k === '_') this.zoom *= 1.14;
      });
      addEventListener('keyup', (e) => { const k = e.key; this.keys.delete(k); this.keys.delete(k.toLowerCase()); });
      addEventListener('blur', () => this.keys.clear());
      // camera drag on canvas
      const cv = $('gl');
      let drag = null; const pts = new Map(); let pinch = 0;
      cv.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) drag = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* */ } });
      cv.addEventListener('pointermove', (e) => {
        if (!pts.has(e.pointerId)) return;
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 2) {
          const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (pinch) this.zoom *= pinch / d; pinch = d; return;
        }
        if (drag) { this.drag[0] += e.clientX - drag[0]; this.drag[1] += e.clientY - drag[1]; drag = [e.clientX, e.clientY]; }
      });
      const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; if (pts.size === 0) drag = null; else { const v = [...pts.values()][0]; drag = [v[0], v[1]]; } };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      cv.addEventListener('wheel', (e) => { this.zoom *= Math.exp(e.deltaY * 0.0012); e.preventDefault(); }, { passive: false });
      // joystick
      const jz = $('joy'), knob = $('joyKnob');
      let jid = null, jc = [0, 0], jr = 50;
      const jmove = (x, y) => {
        let dx = x - jc[0], dy = y - jc[1]; const d = Math.hypot(dx, dy);
        if (d > jr) { dx *= jr / d; dy *= jr / d; }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        if (d < jr * 0.28) { this.joy = [0, 0]; return; }
        const a = Math.round(Math.atan2(-dy, dx) / (Math.PI / 4)) * (Math.PI / 4); // 8 arah
        this.joy = [Math.round(Math.cos(a) * 1000) / 1000, Math.round(Math.sin(a) * 1000) / 1000];
      };
      jz.addEventListener('pointerdown', (e) => { jid = e.pointerId; const r = jz.getBoundingClientRect(); jc = [r.left + r.width / 2, r.top + r.height / 2]; jr = r.width * 0.36; jz.setPointerCapture(e.pointerId); jmove(e.clientX, e.clientY); e.preventDefault(); });
      jz.addEventListener('pointermove', (e) => { if (e.pointerId === jid) jmove(e.clientX, e.clientY); });
      const jend = (e) => { if (e.pointerId !== jid) return; jid = null; this.joy = [0, 0]; knob.style.transform = ''; };
      jz.addEventListener('pointerup', jend); jz.addEventListener('pointercancel', jend);
      const btn = (id, f) => { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); f(); b.classList.add('on'); }); const off = () => b.classList.remove('on'); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); };
      btn('btnJump', () => { this.jump = true; });
      btn('btnKick', () => { this.kick = true; });
    },
    move() {
      if (!this.enabled) return [0, 0];
      let x = 0, y = 0;
      if (this.keys.has('ArrowLeft')) x -= 1; if (this.keys.has('ArrowRight')) x += 1;
      if (this.keys.has('ArrowUp')) y += 1; if (this.keys.has('ArrowDown')) y -= 1;
      if (!x && !y) { x = this.joy[0]; y = this.joy[1]; }
      const l = Math.hypot(x, y); return l ? [x / l, y / l] : [0, 0];
    },
    take(k) { const v = this[k]; this[k] = false; return v; }
  };
  CP.Input = Input;

  /* ======================================================= GAME */
  class Game {
    constructor(app, o) {
      this.app = app; this.R = app.R; this.W = app.world; this.snd = app.snd; this.o = o;
      this.mode = o.mode; this.link = o.link; this.host = o.host || null;
      this.link.onMessage((m) => this.onMsg(m));
      this.ents = new Map(); this.roster = new Map();
      this.ph = o.ph || 'lobby'; this.q = -1; this.dur = 0; this.remAt = 0; this.rem = 0; this.total = CP_CONFIG.questions.length;
      this.angle = 0; this.aHost = 0; this.aT = 0; this.rm = [[0, 999, 0], [0, 999, 0], [0, 999, 0], [0, 999, 0]];
      this.envT = 0; this.alive = 0; this.score = 0; this.answers = [];
      this.snapDelay = this.link.local ? 0.07 : 0.22;
      this.me = o.myN ? { n: o.myN, name: o.name, av: o.av, x: 0, z: 0, y: S.DECK_Y, vy: 0, vx: 0, vz: 0, rot: 0, down: 0, immune: 0, kickT: 0, kickAnim: 0, auto: null, elim: false, room: -1, air: false, walk: 0, fall: 0, sendT: 0, lastSent: null, cheer: false } : null;
      this.cam = { mode: this.me ? 'eye' : 'free', yaw: 0.6, pitch: 0.32, dist: 6.2, eye: [0, 20, 40], tgt: [0, 1, 0], shake: 0, follow: null, orbit: !this.me };
      if (!this.me) { this.cam.pitch = 0.62; this.cam.dist = 40; }
      this.labels = []; this.labelBox = $('labels'); this.labelBox.innerHTML = '';
      this.fx = []; this.blockT = 0; this.tickSec = -1; this.lastPh = null; this.victoryT = 0; this.spectator = !this.me;
      this.time = 0; this.destroyed = false;
      this.hudInit();
    }
    destroy() { this.destroyed = true; this.labelBox.innerHTML = ''; try { this.link.close(); } catch (e) { /* */ } }

    /* ------------------------------------------------ network in */
    onMsg(m) {
      if (this.destroyed) return;
      const now = performance.now() / 1000;
      switch (m.t) {
        case 's': {
          this.aHost = m.a / 1000; this.aT = now; this.alive = m.al; this.rm = m.rm;
          if (m.ph !== this.ph && m.ph !== 'lobby') this.enterPhase(m.ph, { q: m.q, dur: (m.rem > 0 ? m.rem / 1000 : 0) }, true);
          this.q = m.q; if (m.rem >= 0) { this.rem = m.rem / 1000; this.remAt = now; }
          const seen = new Set();
          for (const p of m.p) {
            const n = p[0]; seen.add(n);
            if (this.me && n === this.me.n) { if ((p[5] & F.ELIM) && !this.me.elim && !this.me.shotAt) this.meOut(now + 0.2); continue; }
            let e = this.ents.get(n);
            if (!e) { e = { n, buf: [], x: p[1] / 20, z: p[2] / 20, y: p[3] / 20, rot: p[4] / 100, f: p[5], walk: 0, walkAmt: 0, fall: 0, kickT: 0, gray: 0, alpha: 1, last: now }; this.ents.set(n, e); if (p[5] & F.ELIM) e.hidden = true; }
            e.buf.push({ t: now, x: p[1] / 20, z: p[2] / 20, y: p[3] / 20, r: p[4] / 100, f: p[5] });
            if (e.buf.length > 10) e.buf.shift();
            e.last = now;
            if ((p[5] & F.ELIM) && !e.elim) { e.elim = true; if (!e.shotAt) e.shotAt = now + 0.3; }
            if (!(p[5] & F.ELIM) && e.elim) { e.elim = false; e.hidden = false; e.shotAt = 0; e.gray = 0; e.alpha = 1; e.shotDone = false; }
          }
          for (const [n, e] of this.ents) if (!seen.has(n) && now - e.last > 2) this.ents.delete(n);
          break;
        }
        case 'ph': this.enterPhase(m.ph, m, false); break;
        case 'ros': {
          this.roster.clear();
          for (const r of m.l) this.roster.set(r[0], { name: r[1], av: r[2], bot: !!(r[3] & 1), elim: !!(r[3] & 2), gone: !!(r[3] & 4), correct: r[4] });
          if (this.app.ui.onRoster) this.app.ui.onRoster(this.roster, m);
          this.hudPlayers();
          break;
        }
        case 'kd': {
          const isMe = this.me && m.v === this.me.n;
          const pos = isMe ? this.me : this.ents.get(m.v);
          if (pos) { this.W.burst(pos.x, (pos.y || 0) + 1.2, pos.z, 14, { colors: [[1, 0.9, 0.3], [1, 1, 1]], speed: 4, life: 0.5, size: 0.35 }); }
          if (isMe) {
            const me = this.me;
            me.vx = m.dx * m.s; me.vz = m.dz * m.s;
            me.down = m.dn ? Math.max(me.down, m.dn) : Math.max(me.down, 1.4);
            me.auto = null; this.cam.shake = 0.45; this.snd.sfx('hit'); setTimeout(() => this.snd.sfx('stars'), 250);
            this.banner('TERJATUH!', 'warn', 1100);
          } else if (pos && this.near(pos, 14)) this.snd.sfx('hit');
          break;
        }
        case 'ej': if (this.me && m.v === this.me.n) { const d = S.doorOut(m.rm, 1.7); this.me.x = d[0]; this.me.z = d[1]; this.me.down = 0.7; this.me.vx = this.me.vz = 0; this.snd.sfx('full'); this.banner('KAMAR PENUH! KAMU TERDORONG KELUAR', 'warn', 1500); } break;
        case 'hostgone': if (this.mode !== 'watch' && this.ph !== 'victory' && this.ph !== 'over' && this.ph !== 'ended') this.app.ui.hostLost(); break;
        default: break;
      }
    }
    near(p, d) { const c = this.me || { x: this.cam.tgt[0], z: this.cam.tgt[2] }; return Math.hypot(p.x - c.x, p.z - c.z) < d; }

    /* ------------------------------------------------ phases */
    enterPhase(ph, m, fromSnap) {
      if (ph === this.lastPh) return;
      const prev = this.lastPh; this.lastPh = ph; this.ph = ph;
      const now = performance.now() / 1000;
      if (m.q !== undefined) this.q = m.q;
      if (m.dur !== undefined) { this.dur = m.dur; this.rem = m.dur; this.remAt = now; }
      const Q = CP_CONFIG.questions[this.q];
      const me = this.me, ui = this.app.ui;
      this.hud.reveal.classList.remove('show');
      ui.inGame(this);
      switch (ph) {
        case 'lobby': ui.backToLobby(this); break;
        case 'intro':
          this.envT = 0; this.W.balloons = [];
          if (me && m.sp) { const s = m.sp.find((x) => x[0] === me.n); if (s) { me.x = s[1]; me.z = s[2]; me.rot = s[3]; me.y = S.DECK_Y; me.elim = false; me.shotAt = 0; me.shotDone = false; me.auto = null; me.down = 0; me.vx = me.vz = 0; me.fall = 0; me.gray = 0; me.alpha = 1; this.spectator = false; this.cam.mode = 'eye'; this.cam.dist = 6.2; this.cam.yaw = Math.atan2(me.x, me.z); this.cam.pitch = 0.36; } }
          this.snd.music(null);
          this.countdown(this.dur);
          this.hudQuestion(null);
          break;
        case 'question':
          this.snd.music('carousel'); this.snd.sfx('ready');
          this.banner('SOAL ' + (this.q + 1), 'q', 1300);
          this.hudQuestion(Q, false);
          this.W.setQuestion(this.q, this.total, Q.q);
          this.stopCued = false;
          break;
        case 'run':
          this.snd.music('run'); this.snd.sfx('whistle');
          this.banner('SEGERA LARI MENUJU KAMAR JAWABAN ANDA!', 'run', 2600);
          this.hudQuestion(Q, true); this.lastCap = m.cap; this.isLast = !!m.last;
          if (this.isLast) setTimeout(() => this.banner('SOAL TERAKHIR: SEMUA YANG BENAR JADI JUARA!', 'info', 2400), 2700);
          break;
        case 'lock':
          this.snd.music(null); this.snd.sfx('go'); this.banner('WAKTU HABIS!', 'warn', 1200);
          break;
        case 'reveal': {
          const ans = m.ans !== undefined ? m.ans : (Q ? Q.answer : 0);
          this.ans = ans;
          this.snd.sfx('correct');
          setTimeout(() => this.snd.sfx('wrong'), 350);
          this.hudRevealPanel(Q, ans);
          if (m.out) {
            const k = m.out.length, gap = Math.min(0.16, 2.6 / Math.max(1, k));
            m.out.forEach((n, i) => {
              const at = now + 1.0 + i * gap;
              if (me && n === me.n) this.meOut(at);
              else { const e = this.ents.get(n); if (e) { e.shotAt = at; e.elim = true; } }
            });
          }
          if (me && m.safe && m.safe.includes(me.n)) {
            this.score++; this.answers.push(1);
            setTimeout(() => { this.snd.sfx('safe'); this.banner('KAMU SELAMAT!', 'good', 1600); }, 900);
          } else if (me && !me.elim && !(m.out && m.out.includes(me.n))) { /* spectator already */ }
          break;
        }
        case 'pause':
          this.snd.music('lobby'); this.snd.sfx('ready');
          this.banner('BERSIAP-SIAP! SOAL BERIKUTNYA', 'info', 2200);
          this.hudQuestion(null);
          if (me && !me.elim && m.sp) { const s = m.sp.find((x) => x[0] === me.n); if (s) { me.down = 0; me.vx = me.vz = 0; me.auto = S.route(me.x, me.z, s[1], s[2], -1); me.autoRot = s[3]; } }
          break;
        case 'victory':
          this.victoryT = 0; this.hudQuestion(null);
          this.snd.music(null); this.snd.sfx('fanfare'); setTimeout(() => { if (this.ph === 'victory') this.snd.music('celebrate'); }, 2100);
          this.W.releaseBalloons(46);
          if (me && !me.elim && m.sp) { const s = m.sp.find((x) => x[0] === me.n); if (s) { me.down = 0; me.auto = S.route(me.x, me.z, s[1], s[2], -1); me.autoRot = s[3]; } }
          setTimeout(() => ui.showResult(this, 'victory', m.win || []), 1700);
          this.app.report(this);
          break;
        case 'over':
          this.hudQuestion(null);
          this.snd.music(null); this.snd.sfx('over');
          setTimeout(() => ui.showResult(this, 'over', []), 1200);
          this.app.report(this);
          break;
        case 'ended':
          this.hudQuestion(null); this.hud.reveal.classList.remove('show');
          this.snd.music(null); this.snd.sfx('ready');
          ui.showResult(this, 'ended', m.win || []);
          this.app.report(this);
          break;
        default: break;
      }
      void prev; void fromSnap;
    }
    meOut(at) {
      const me = this.me; if (!me || me.shotAt) return;
      me.shotAt = at; this.answers.push(0);
    }
    countdown(d) {
      const steps = ['3', '2', '1'];
      const start = Math.max(0, d - 3.2);
      this.banner('BERSIAP!', 'info', Math.max(800, start * 1000));
      steps.forEach((s, i) => setTimeout(() => { if (this.ph === 'intro') { this.banner(s, 'count', 800); this.snd.sfx('beep'); } }, (start + i) * 1000));
      setTimeout(() => { if (this.ph === 'intro' || this.ph === 'question') { this.banner('MULAI!', 'count', 700); this.snd.sfx('go'); } }, (start + 3) * 1000);
    }

    /* ------------------------------------------------ per-frame */
    update(dt) {
      if (this.destroyed) return;
      this.time += dt;
      const now = performance.now() / 1000;
      const remNow = Math.max(0, this.rem - (now - this.remAt));
      const el = this.dur - remNow;
      // carousel angle (follow host)
      const om = S.omega(this.ph, el, this.dur);
      const target = this.aHost + om * (now - this.aT);
      const prevA = this.angle;
      const diff = target - this.angle;
      this.angle = Math.abs(diff) > 1 ? target : this.angle + diff * Math.min(1, dt * 6);
      const da = this.angle - prevA;
      // cue: carousel slowing
      if (this.ph === 'question' && remNow < 1.4 && !this.stopCued) { this.stopCued = true; this.snd.slowStop(1.3); this.snd.sfx('stop'); }
      // ticking last 5 s
      if (this.ph === 'run') { const s = Math.ceil(remNow); if (s !== this.tickSec && s <= 5 && s > 0) { this.tickSec = s; this.snd.sfx(s % 2 ? 'tick' : 'tock'); } }
      else this.tickSec = -1;
      this.updateMe(dt, da);
      this.updateEnts(dt, now);
      this.updateRooms();
      // victory fx
      if (this.ph === 'victory') {
        this.victoryT += dt;
        if (Math.random() < dt * 1.4) { const a = Math.random() * 6.28, r = 10 + Math.random() * 18; this.W.firework(Math.sin(a) * r, 16 + Math.random() * 10, Math.cos(a) * r); if (Math.random() < 0.5) this.snd.sfx('firework'); }
        if (Math.random() < dt * 3) this.W.confetti((Math.random() - 0.5) * 20, 12, (Math.random() - 0.5) * 20, 22, 6);
        if (this.victoryT < 0.1) this.W.confetti(0, 14, 0, 300, 18);
      }
      const envTarget = this.ph === 'victory' ? 1 : 0;
      this.envT += (envTarget - this.envT) * Math.min(1, dt * 0.8);
      this.W.update(dt, { railDown: !(this.ph === 'intro' || this.ph === 'question' || this.ph === 'lobby' || this.ph === 'victory') });
      this.updateCamera(dt);
      this.hudTick(remNow);
    }
    moveAllowed() { return ['intro', 'question', 'run', 'victory', 'pause'].includes(this.ph); }
    updateMe(dt, da) {
      const me = this.me; if (!me) return;
      const now = performance.now() / 1000;
      // detak jantung agar Pengawas tahu pemain masih tersambung (juga saat spectator)
      this.hbT = (this.hbT || 0) - dt;
      if (this.hbT <= 0) { this.hbT = 2; this.link.send({ t: 'hb', n: me.n }); }
      if (me.shotAt && !me.elim && now >= me.shotAt) this.shoot(me, true);
      if (me.elim) { me.fall = Math.min(1, me.fall + dt * 4); return; }
      if (me.shotAt) { Input.take('jump'); Input.take('kick'); return; }
      if (me.kickAnim > 0) me.kickAnim -= dt;
      if (me.kickT > 0) me.kickT -= dt;
      if (me.immune > 0) me.immune -= dt;
      S.carry(me, da);
      if (da && me.x * me.x + me.z * me.z < S.DECK_R * S.DECK_R && this.cam.mode === 'eye') this.cam.yaw += da;
      const canAct = this.moveAllowed() && !me.auto && me.down <= 0 && !(this.ph === 'pause');
      let dir = [0, 0];
      const mv = Input.move();
      if (canAct && (mv[0] || mv[1])) {
        const cy = this.cam.yaw, fx = -Math.sin(cy), fz = -Math.cos(cy), rx = Math.cos(cy), rz = -Math.sin(cy);
        dir = [fx * mv[1] + rx * mv[0], fz * mv[1] + rz * mv[0]];
        const l = Math.hypot(dir[0], dir[1]) || 1; dir = [dir[0] / l, dir[1] / l];
        if (this.cam.mode === 'eye' && mv[1] > 0.5 && Math.abs(mv[0]) < 0.1) this.cam.yaw = S.lerpAngle(this.cam.yaw, me.rot + Math.PI, Math.min(1, dt * 0.9));
      }
      const jumpPressed = Input.take('jump'), kickPressed = Input.take('kick');
      if (canAct && jumpPressed && !me.air) { me.vy = S.JUMP_V; me.air = true; this.snd.sfx('jump'); }
      if (canAct && kickPressed && me.kickT <= 0) {
        me.kickT = 0.75; me.kickAnim = 0.35; this.snd.sfx('kick');
        this.link.send({ t: 'k', n: me.n, x: +me.x.toFixed(2), z: +me.z.toFixed(2), r: +me.rot.toFixed(2) });
      }
      if (me.down > 0) { me.down -= dt; if (me.down <= 0) { me.down = 0; me.immune = 1.2; } }
      if (me.auto) {
        const w = me.auto[0], dx = w[0] - me.x, dz = w[1] - me.z, d = Math.hypot(dx, dz), sp = 8.5 * dt;
        if (d <= sp) { me.x = w[0]; me.z = w[1]; me.auto.shift(); if (!me.auto.length) { me.auto = null; if (me.autoRot !== undefined) me.rot = me.autoRot; } }
        else { me.x += dx / d * sp; me.z += dz / d * sp; me.rot = Math.atan2(dx, dz); me.walk += dt * 13; }
        me.y = S.floorY(me.x, me.z);
      } else {
        const full = this.rm.map((r) => !!r[2]);
        me.blocked = -1;
        S.step(me, dt, dir, S.SPEED, { confined: this.ph === 'intro' || this.ph === 'question', angle: this.angle, full });
        // soft collision with standing players
        for (const e of this.ents.values()) {
          if (e.elim || e.hidden || (e.f & (F.DOWN | F.AUTO))) continue;
          const dx = me.x - e.x, dz = me.z - e.z, d = Math.hypot(dx, dz);
          if (d < 0.7 && d > 1e-3) { const k = 0.7 - d; me.x += dx / d * k; me.z += dz / d * k; }
        }
        if (me.blocked >= 0) { this.blockT -= dt; if (this.blockT <= 0) { this.blockT = 1.4; this.snd.sfx('full'); this.banner('KAMAR ' + S.LETTERS[me.blocked] + ' PENUH!', 'full', 1000); } }
        if (dir[0] || dir[1]) me.walk += dt * 11;
      }
      me.cheer = this.ph === 'victory';
      if (me.cheer && !me.air && !me.auto && Math.random() < dt * 0.6) me.vy = S.JUMP_V * 0.7;
      me.moving = !!(dir[0] || dir[1] || me.auto);
      me.fall += ((me.down > 0 ? 1 : 0) - me.fall) * Math.min(1, dt * 10);
      // send
      me.sendT -= dt;
      if (me.sendT <= 0) {
        me.sendT = this.link.local ? 1 / 30 : 1 / 7;
        const f = (me.down > 0 ? F.DOWN : 0) | (me.kickAnim > 0 ? F.KICK : 0) | (me.immune > 0 ? F.IMM : 0) | (me.auto ? F.AUTO : 0) | (me.cheer ? F.CHEER : 0);
        const pkt = { t: 'p', n: me.n, x: +me.x.toFixed(2), z: +me.z.toFixed(2), y: +me.y.toFixed(2), r: +me.rot.toFixed(2), f };
        const L = me.lastSent, changed = !L || Math.abs(L.x - pkt.x) > 0.02 || Math.abs(L.z - pkt.z) > 0.02 || Math.abs(L.y - pkt.y) > 0.02 || Math.abs(L.r - pkt.r) > 0.05 || L.f !== f;
        if (changed || now - (me.lastSendAt || 0) > 1.0) { this.link.send(pkt); me.lastSent = pkt; me.lastSendAt = now; }
      }
    }
    shoot(p, isMe) {
      p.elim = true; p.shotDone = true; p.elimAt = performance.now() / 1000;
      this.W.burst(p.x, (p.y || 0) + 1.0, p.z, 26, { colors: [[1, 0.35, 0.2], [1, 0.8, 0.3], [1, 1, 0.9]], speed: 6, life: 0.6, size: 0.45 });
      this.W.burst(p.x, (p.y || 0) + 0.8, p.z, 14, { color: [0.55, 0.55, 0.6], speed: 1.5, life: 1.4, size: 0.9, grav: -1.2, drag: 1.5 });
      if (isMe || this.near(p, 22) || this.shotsPlayed < 8) { this.snd.sfx('shot'); this.shotsPlayed = (this.shotsPlayed || 0) + 1; }
      if (isMe) {
        this.cam.shake = 0.8; this.app.ui.flash();
        setTimeout(() => this.snd.sfx('out'), 400);
        this.banner('KAMU TERELIMINASI!', 'out', 2400);
        setTimeout(() => { if (this.destroyed) return; this.spectator = true; this.cam.mode = 'bird'; this.cam.dist = 30; this.cam.pitch = 1.0; this.app.ui.spectatorOn(this); }, 2600);
      }
    }
    updateEnts(dt, now) {
      const rt = now - this.snapDelay;
      for (const e of this.ents.values()) {
        const b = e.buf; if (!b.length) continue;
        let a = b[0], c = b[b.length - 1];
        for (let i = 0; i < b.length - 1; i++) if (b[i].t <= rt && b[i + 1].t >= rt) { a = b[i]; c = b[i + 1]; break; }
        let k = c.t > a.t ? (rt - a.t) / (c.t - a.t) : 1; k = Math.max(0, Math.min(1, k));
        if (rt > c.t) { a = c; k = 1; }
        const px = e.x, pz = e.z;
        e.x = a.x + (c.x - a.x) * k; e.z = a.z + (c.z - a.z) * k; e.y = a.y + (c.y - a.y) * k;
        e.rot = S.lerpAngle(a.r, c.r, k); e.f = c.f;
        const sp = Math.hypot(e.x - px, e.z - pz) / Math.max(dt, 1e-3);
        e.walkAmt += ((sp > 0.6 ? 1 : 0) - e.walkAmt) * Math.min(1, dt * 10); e.walk += dt * Math.min(13, sp * 2.3);
        if ((e.f & F.KICK) && e.kickT <= 0 && !e.kickFlag) { e.kickT = 0.35; e.kickFlag = true; if (this.near(e, 10)) this.snd.sfx('kick'); }
        if (!(e.f & F.KICK)) e.kickFlag = false;
        if (e.kickT > 0) e.kickT -= dt;
        if (e.elim && e.shotAt && !e.shotDone && now >= e.shotAt) this.shoot(e, false);
        const down = (e.f & F.DOWN) || e.shotDone;
        e.fall += ((down ? 1 : 0) - e.fall) * Math.min(1, dt * 10);
        if (e.shotDone) { e.gray = Math.min(1, e.gray + dt * 2); const age = now - e.elimAt; if (age > 2.6) e.alpha = Math.max(0, 1 - (age - 2.6) / 1.2); if (e.alpha <= 0) e.hidden = true; }
        else if (e.elim && !e.shotAt) e.hidden = true;
      }
    }
    updateRooms() {
      const ph = this.ph, W = this.W, Q = CP_CONFIG.questions[this.q];
      for (let i = 0; i < 4; i++) {
        const r = this.rm[i] || [0, 999, 0];
        if (ph === 'run' || ph === 'lock') {
          W.setRoom(i, r[2] ? 'full' : 'normal', r[0], r[1], r[1] < 999);
          W.setOption(i, Q ? Q.options[i] : null, 'normal');
        } else if (ph === 'reveal') {
          const md = i === this.ans ? 'correct' : 'wrong';
          W.setRoom(i, md, 0, 0, false); W.setOption(i, Q ? Q.options[i] : null, md);
        } else if (ph === 'victory') { W.setRoom(i, 'correct', 0, 0, false); W.setOption(i, 'SELAMAT, JUARA!', 'correct'); }
        else { W.setRoom(i, 'normal', 0, 0, false); W.setOption(i, null, 'normal'); }
      }
    }

    /* ------------------------------------------------ camera */
    updateCamera(dt) {
      const c = this.cam, me = this.me;
      if (Input.take('camToggle')) this.toggleCam();
      const drag = Input.drag; Input.drag = [0, 0];
      c.yaw -= drag[0] * 0.006; c.pitch += drag[1] * 0.004;
      if (Input.keys.has('q')) c.yaw += dt * 1.8;
      if (Input.keys.has('e')) c.yaw -= dt * 1.8;
      if (Input.zoom !== 1) { c.dist *= Input.zoom; Input.zoom = 1; }
      if (this.camRot) c.yaw += this.camRot * dt * 1.8;
      if (this.camZoom) c.dist *= Math.exp(this.camZoom * dt * 1.4);
      const lim = c.mode === 'eye' ? [2.8, 11, 0.04, 0.85] : c.mode === 'bird' ? [12, 46, 0.55, 1.45] : [10, 80, 0.12, 1.5];
      c.dist = Math.max(lim[0], Math.min(lim[1], c.dist)); c.pitch = Math.max(lim[2], Math.min(lim[3], c.pitch));
      let tgt;
      const follow = c.follow ? (this.ents.get(c.follow) || null) : null;
      if (me && !this.spectator) tgt = [me.x, (me.y || 0) + 1.25, me.z];
      else if (follow && !follow.hidden) tgt = [follow.x, follow.y + 1.2, follow.z];
      else { tgt = [0, 1.5, 0]; if (c.orbit) c.yaw += dt * 0.12; }
      if (this.ph === 'victory' && this.spectator) c.yaw += dt * 0.08;
      const k = Math.min(1, dt * 8);
      for (let i = 0; i < 3; i++) c.tgt[i] += (tgt[i] - c.tgt[i]) * k;
      // hindari dinding kamar / tiang tengah: naikkan sudut kamera bila pandangan terhalang
      const eyeAt = (pitch, dist) => { const cp = Math.cos(pitch); return [c.tgt[0] + Math.sin(c.yaw) * cp * dist, c.tgt[1] + Math.sin(pitch) * dist, c.tgt[2] + Math.cos(c.yaw) * cp * dist]; };
      let addP = 0, dmul = 1;
      if (c.mode === 'eye') {
        const o = this.occlusion(c.tgt, eyeAt(c.pitch, c.dist));
        if (o.t < 1 && o.kind === 'col') dmul = Math.max(0.22, o.t * 0.85); // tiang tengah: kamera mendekat
        else if (o.t < 1) { // dinding kamar: kamera naik
          let ok = false;
          for (let k = 1; k <= 10; k++) { const pp = Math.min(1.35, c.pitch + k * 0.1); if (this.occlusion(c.tgt, eyeAt(pp, c.dist)).t >= 1) { addP = pp - c.pitch; ok = true; break; } }
          if (!ok) { addP = Math.min(1.35, c.pitch + 0.6) - c.pitch; dmul = 0.6; }
        }
      }
      c.pk = c.pk === undefined ? addP : c.pk + (addP - c.pk) * Math.min(1, dt * (addP > c.pk ? 8 : 2.5));
      c.dk = c.dk === undefined ? dmul : c.dk + (dmul - c.dk) * Math.min(1, dt * (dmul < c.dk ? 12 : 3));
      const e2 = eyeAt(c.pitch + c.pk, c.dist * c.dk);
      c.eye = [e2[0], Math.max(0.6, e2[1]), e2[2]];
      if (c.shake > 0) { c.shake -= dt; const s = c.shake * 0.25; c.eye[0] += (Math.random() - 0.5) * s; c.eye[1] += (Math.random() - 0.5) * s; }
    }
    occlusion(a, b) {
      const N = 18, H = S.WALL_H + 0.2;
      for (let i = 2; i <= N; i++) {
        const t = i / N, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
        if (y < 5.9 && x * x + z * z < (S.COLUMN_R + 0.3) * (S.COLUMN_R + 0.3)) return { t, kind: 'col' };
        if (y > H) continue;
        for (const rm of S.rooms) {
          const dx = x - rm.x, dz = z - rm.z; if (dx * dx + dz * dz > 49) continue;
          const p = S.toLocal(rm, x, z);
          for (const w of S.WALLS) if (Math.abs(p[0] - w[0]) < w[2] + 0.3 && Math.abs(p[1] - w[1]) < w[3] + 0.3) return { t, kind: 'wall' };
        }
      }
      return { t: 1 };
    }
    toggleCam() {
      const c = this.cam;
      if (c.mode === 'eye') { c.mode = 'bird'; c.dist = 24; c.pitch = 1.0; }
      else if (c.mode === 'bird' && this.me && !this.spectator) { c.mode = 'eye'; c.dist = 6.2; c.pitch = 0.36; }
      else if (c.mode === 'bird') { c.mode = 'free'; c.dist = 40; c.pitch = 0.62; }
      else { c.mode = 'bird'; c.dist = 30; c.pitch = 1.05; }
      this.app.ui.camLabel(c.mode);
    }
    setCamMode(m) {
      const c = this.cam;
      if (m === 'eye' && this.me && !this.spectator) { c.mode = 'eye'; c.dist = 6.2; c.pitch = 0.36; }
      else if (m === 'bird') { c.mode = 'bird'; c.dist = 26; c.pitch = 1.0; }
      else if (m === 'free') { c.mode = 'free'; c.dist = 40; c.pitch = 0.62; }
      this.app.ui.camLabel(c.mode);
    }

    /* ------------------------------------------------ render */
    render() {
      if (this.destroyed) return;
      const R = this.R, W = this.W, c = this.cam;
      const env = CP.World.lerpEnv(CP.World.ENV.dusk, CP.World.ENV.day, this.envT);
      const fov = c.mode === 'eye' ? 1.05 : 0.86;
      R.setView(c.eye, c.tgt, fov, 0.1, 900);
      R.begin(env, this.time);
      R.drawSky(env);
      const st = { angle: this.angle, chase: this.ph === 'question' || this.ph === 'victory' || this.ph === 'intro', fest: this.ph === 'victory', fadeTop: c.mode !== 'eye' && this.ph !== 'victory' && c.pitch + (c.pk || 0) > 0.7 };
      W.drawOpaque(st);
      const now = performance.now() / 1000;
      const shadows = [], rings = [], trans = [];
      const drawP = (p, avi, isMe) => {
        const pose = { walk: p.walk, walkAmt: isMe ? (p.moving ? 1 : 0) : p.walkAmt, kick: (isMe ? p.kickAnim : p.kickT) > 0 ? 1 - (isMe ? p.kickAnim : p.kickT) / 0.35 : 0, fall: p.fall, jump: (p.y || 0) - S.floorY(p.x, p.z) > 0.25, cheer: isMe ? p.cheer : !!(p.f & F.CHEER), t: this.time };
        const imm = isMe ? p.immune > 0 : !!(p.f & F.IMM);
        const o = { gray: p.gray || (p.shotDone ? 1 : 0), flash: imm ? (Math.sin(this.time * 30) > 0 ? 0.35 : 0) : 0, alpha: p.alpha === undefined ? 1 : p.alpha };
        if (o.alpha < 1) { trans.push([p, avi, pose, o]); return; }
        CP.Avatars.draw(R, avi, p.x, p.y || 0, p.z, p.rot || 0, pose, o);
        shadows.push([p.x, S.floorY(p.x, p.z), p.z, 1]);
        if (p.shotAt && !p.shotDone && now > p.shotAt - 0.75) rings.push([p.x, S.floorY(p.x, p.z), p.z]);
        if ((isMe ? p.down > 0 : (p.f & F.DOWN)) && !p.shotDone) for (let s = 0; s < 3; s++) { const a = this.time * 5 + s * 2.09; W.addTransient(p.x + Math.cos(a) * 0.45, (p.y || 0) + 0.75, p.z + Math.sin(a) * 0.45, 1, 0.9, 0.3, 1, 0.42); }
      };
      for (const e of this.ents.values()) {
        if (e.hidden) continue;
        const rr = this.roster.get(e.n); const avi = rr ? rr.av : 0;
        drawP(e, avi % CP.Avatars.PRESETS.length, false);
      }
      const me = this.me;
      if (me && !(me.elim && now - me.elimAt > 3.5)) {
        if (me.elim) { me.gray = Math.min(1, (me.gray || 0) + 0.03); me.alpha = Math.max(0, 1 - Math.max(0, now - me.elimAt - 2.4) / 1.0); }
        drawP(me, me.av % CP.Avatars.PRESETS.length, true);
      }
      W.drawSigns(st);
      // shadows & rings
      R.gl.depthMask(false); R.blend('alpha');
      for (const s of shadows) W.drawShadow(s[0], s[1], s[2], s[3], 0.9);
      for (const r of rings) W.drawRing(r[0], r[1], r[2], 1, 0.9);
      for (const [p, avi, pose, o] of trans) CP.Avatars.draw(R, avi, p.x, p.y || 0, p.z, p.rot || 0, pose, o);
      R.gl.depthMask(true); R.blend('none');
      W.drawTransparent(st);
      if (me && !me.elim && (this.ph === 'run') && me.room < 0) { /* hint ring under me */ }
      W.drawGlow(st);
      this.drawLabels();
    }
    drawLabels() {
      const R = this.R, box = this.labelBox, cw = box.clientWidth, ch = box.clientHeight;
      const list = [];
      for (const e of this.ents.values()) if (!e.hidden && !e.shotDone) list.push([e, false]);
      if (this.me && !this.me.elim) list.push([this.me, true]);
      while (this.labels.length < list.length) { const d = document.createElement('div'); d.className = 'nm'; box.appendChild(d); this.labels.push({ el: d, txt: '' }); }
      const small = this.cam.mode !== 'eye';
      list.forEach(([p, isMe], i) => {
        const L = this.labels[i];
        const pr = R.project(p.x, (p.y || 0) + (p.fall > 0.5 ? 0.9 : 2.15), p.z, cw, ch);
        if (!pr || pr[2] > (small ? 90 : 34)) { L.el.style.display = 'none'; return; }
        const rr = isMe ? null : this.roster.get(p.n);
        const txt = isMe ? (this.me.name + ' (Kamu)') : (rr ? rr.name : '?');
        if (L.txt !== txt) { L.txt = txt; L.el.textContent = txt; L.el.className = 'nm' + (isMe ? ' me' : '') + (rr && rr.bot ? ' bot' : ''); }
        const sc = Math.max(0.55, Math.min(1.1, 14 / pr[2])) * (small ? 0.9 : 1);
        L.el.style.display = 'block';
        L.el.style.transform = `translate(${pr[0].toFixed(1)}px, ${pr[1].toFixed(1)}px) translate(-50%, -100%) scale(${sc.toFixed(2)})`;
      });
      for (let i = list.length; i < this.labels.length; i++) this.labels[i].el.style.display = 'none';
    }

    /* ------------------------------------------------ HUD */
    hudInit() {
      this.hud = { q: $('hudQ'), qNum: $('hudQNum'), qLvl: $('hudQLvl'), qText: $('hudQText'), timer: $('hudTimer'), tNum: $('hudTNum'), tRing: $('hudTRing'), alive: $('hudAlive'), phase: $('hudPhase'), opts: $('hudOpts'), reveal: $('hudReveal'), banner: $('banner'), room: $('hudRoom') };
      this.hud.opts.innerHTML = '';
      this.optEls = S.LETTERS.map((L, i) => { const d = document.createElement('div'); d.className = 'opt o' + i; d.innerHTML = `<b>${L}</b><span></span><i></i>`; this.hud.opts.appendChild(d); return d; });
      this.hud.q.classList.remove('show'); this.hud.opts.classList.remove('show');
      this.lastTimerTxt = '';
    }
    hudQuestion(Q, withOptions) {
      const h = this.hud;
      if (!Q) { h.q.classList.remove('show'); h.opts.classList.remove('show'); return; }
      h.qNum.textContent = 'SOAL ' + (this.q + 1) + '/' + this.total; h.qLvl.textContent = Q.level || '';
      h.qText.textContent = Q.q; h.q.classList.add('show'); h.q.classList.toggle('compact', !!withOptions);
      if (withOptions) {
        this.optEls.forEach((el, i) => { el.querySelector('span').textContent = Q.options[i]; el.className = 'opt o' + i; });
        h.opts.classList.add('show');
      } else h.opts.classList.remove('show');
    }
    hudRevealPanel(Q, ans) {
      const h = this.hud; if (!Q) return;
      h.reveal.innerHTML = `<div class="rk">KUNCI JAWABAN: <b>${S.LETTERS[ans]}</b> – ${esc(Q.options[ans])}</div><div class="rp"><b>Pembahasan:</b> ${esc(Q.explain || '')}</div>`;
      h.reveal.classList.add('show');
      this.optEls.forEach((el, i) => { el.className = 'opt o' + i + (i === ans ? ' ok' : ' no'); });
      h.opts.classList.add('show');
      setTimeout(() => h.reveal.classList.remove('show'), (this.dur || 5) * 1000 + 3000);
    }
    hudTick(rem) {
      const h = this.hud, ph = this.ph;
      const showT = ph === 'question' || ph === 'run' || ph === 'pause' || ph === 'intro';
      h.timer.classList.toggle('show', showT);
      if (showT) {
        const s = Math.ceil(rem), txt = String(s);
        if (txt !== this.lastTimerTxt) { this.lastTimerTxt = txt; h.tNum.textContent = txt; h.timer.classList.toggle('hot', ph === 'run' && s <= 5); }
        const frac = this.dur > 0 ? rem / this.dur : 0;
        h.tRing.style.strokeDashoffset = String(276.5 * (1 - frac));
        h.timer.dataset.ph = ph;
      }
      const lbl = { intro: 'Bersiap', question: 'Baca Soal', run: 'Lari ke Kamar!', lock: 'Waktu Habis', reveal: 'Kunci Jawaban', pause: 'Jeda', victory: 'Kemenangan', over: 'Selesai', ended: 'Selesai', lobby: 'Lobby' }[ph] || '';
      const atxt = 'Bertahan: ' + this.alive;
      if (h.alive.textContent !== atxt) h.alive.textContent = atxt;
      if (h.phase.textContent !== lbl) h.phase.textContent = lbl;
      // options: count / cap & which room I'm in
      if (ph === 'run' || ph === 'lock') {
        this.optEls.forEach((el, i) => {
          const r = this.rm[i] || [0, 999, 0];
          const t = r[1] < 999 ? r[0] + '/' + r[1] : String(r[0]);
          const iel = el.querySelector('i'); if (iel.textContent !== t) iel.textContent = t;
          el.classList.toggle('full', !!r[2]);
          el.classList.toggle('mine', !!(this.me && !this.me.elim && this.me.room === i));
        });
      }
      const rtxt = this.me && !this.me.elim && this.me.room >= 0 && (ph === 'run' || ph === 'lock' || ph === 'reveal') ? 'Kamu di Kamar ' + S.LETTERS[this.me.room] : '';
      if (h.room.textContent !== rtxt) { h.room.textContent = rtxt; h.room.classList.toggle('show', !!rtxt); }
    }
    hudPlayers() { if (this.app.ui.updatePlayerList) this.app.ui.updatePlayerList(this); }
    banner(text, cls, ms) { this.app.ui.banner(text, cls, ms); }
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  Game.F = F;
  CP.Game = Game;
  CP.esc = esc;
})();
