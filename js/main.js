/* Carousel Pengetahuan — bootstrap aplikasi & loop utama */
(function () {
  'use strict';
  const CP = window.CP;
  const $ = (id) => document.getElementById(id);
  const Q = new URLSearchParams(location.search);
  const FAST = parseFloat(Q.get('fast')) || 0;

  const app = {
    R: null, world: null, snd: new CP.Sound(), ui: CP.UI, game: null, host: null, net: null, code: null,
    scale: 1, frames: [], last: performance.now(),
    cid: (() => { try { let c = sessionStorage.getItem('cp_cid'); if (!c) { c = CP.Net.rid(12); sessionStorage.setItem('cp_cid', c); } return c; } catch (e) { return CP.Net.rid(12); } })(),

    async boot() {
      CP.SCORM.init();
      const msg = $('splashMsg');
      try {
        const fonts = ["800 20px 'Fira Sans'", "900 20px 'Fira Sans'", "20px 'Archivo Black'", "400 20px 'Poppins'", "700 20px 'Poppins'"];
        await Promise.race([Promise.all(fonts.map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 3000))]);
      } catch (e) { /* */ }
      try {
        this.R = new CP.E.Renderer($('gl'));
        this.world = new CP.World(this.R);
      } catch (e) {
        msg.textContent = 'Perangkat/browser ini tidak mendukung WebGL. Coba gunakan Chrome atau Edge terbaru.';
        console.error(e); return;
      }
      CP.Input.init();
      this.ui.init(this);
      this.resize();
      addEventListener('resize', () => this.resize());
      addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
      const unlock = () => this.snd.unlock();
      addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
      msg.textContent = 'Siap bermain!';
      const tap = $('btnTap'); tap.classList.remove('hidden');
      tap.onclick = () => { this.snd.unlock(); this.snd.sfx('join'); this.ui.show('scrHome'); };
      this.ui.fitAll();
      requestAnimationFrame((t) => this.loop(t));
      if (Q.get('auto') === 'solo') { this.ui.show('scrHome'); this.startSolo(Q.get('name') || 'Tester', 0, Q.get('diff') || 'mudah'); }
    },
    isTouch() { return (window.matchMedia && matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints || 0) > 0 || Q.get('touch') === '1'; },
    resize() {
      const touch = this.isTouch();
      document.body.classList.toggle('touch', touch);
      document.body.classList.toggle('portrait', touch && innerHeight > innerWidth);
      const dpr = Math.min(window.devicePixelRatio || 1, touch ? 1.6 : 2) * this.scale;
      if (this.R) this.R.resize(innerWidth, innerHeight, dpr);
      if (this.ui && this.ui.fitAll) this.ui.fitAll();
    },
    fullscreen() {
      const d = document, el = d.documentElement;
      if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) {
        try {
          const p = req.call(el);
          const lock = () => { try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* */ } };
          if (p && p.then) p.then(lock).catch(() => {}); else lock();
        } catch (e) { /* */ }
      }
    },
    loop(t) {
      const dt = Math.min(0.1, (t - this.last) / 1000); this.last = t;
      const g = this.game;
      if (g) {
        g.update(dt);
        if (document.body.classList.contains('ingame')) { g.render(); this.perf(dt); }
      }
      this.ui.renderPreview(dt);
      requestAnimationFrame((tt) => this.loop(tt));
    },
    perf(dt) { // resolusi dinamis agar tetap lancar di HP
      const f = this.frames; f.push(dt); if (f.length < 90) return;
      const avg = f.reduce((a, b) => a + b, 0) / f.length; this.frames = [];
      if (avg > 0.03 && this.scale > 0.55) { this.scale *= 0.85; this.resize(); }
      else if (avg < 0.018 && this.scale < 1) { this.scale = Math.min(1, this.scale * 1.1); this.resize(); }
    },

    /* ------------------------------------------------ modes */
    cleanup() {
      if (this.game && this.game.me && this.game.answers.length) this.report(this.game);
      if (this.game) { if (this.game.me && this.net) { try { this.net.send({ t: 'bye', n: this.game.me.n, cid: this.cid }); } catch (e) { /* */ } } this.game.destroy(); }
      this.game = null;
      if (this.host) this.host.destroy(); this.host = null;
      if (this.net) { const n = this.net; setTimeout(() => n.close(), 200); } this.net = null;
      this.world.balloons = []; this.world.parts = [];
      document.body.classList.remove('ingame', 'watch', 'spec');
      $('result').classList.remove('show'); $('banner').innerHTML = '';
    },
    leave() { this.cleanup(); this.code = null; this.ui.show('scrHome'); },
    startSolo(name, av, diffKey) {
      this.cleanup();
      const link = new CP.Net.LocalLink();
      const diff = CP_CONFIG.difficulty[diffKey] || CP_CONFIG.difficulty.mudah;
      this.host = new CP.Host({ mode: 'solo', outs: [link.hostSide()], diff, fast: FAST });
      const P = this.host.addPlayer(this.cid, name, av, false);
      this.game = new CP.Game(this, { mode: 'solo', link: link.clientSide(), myN: P.n, name, av });
      this.lastSolo = { name, av, diffKey };
      this.host.start();
    },
    restartSolo() { const s = this.lastSolo; if (s) this.startSolo(s.name, s.av, s.diffKey); },
    async startPengawas() {
      this.cleanup();
      this.ui.show('scrHost');
      document.getElementById('hostCode').textContent = '-----';
      const net = new CP.Net.NetHost();
      let code;
      try { code = await net.start((s) => this.ui.hostStatus(s)); }
      catch (e) {
        this.ui.hostStatus('Gagal terhubung ke server realtime. Periksa koneksi internet / izin jaringan, lalu coba lagi.', true);
        this.ui.modal({ title: 'Gagal membuat room', html: '<div class="center">Server realtime tidak dapat dihubungi dari jaringan ini.</div>', buttons: [{ label: 'Coba Lagi', cls: 'btn-y', fn: () => this.startPengawas() }, { label: 'Menu Utama', cls: 'btn-ghost', fn: () => this.leave() }] });
        return;
      }
      this.code = code;
      const link = new CP.Net.LocalLink();
      this.host = new CP.Host({ mode: 'multi', outs: [net, link.hostSide()], fast: FAST });
      net.onstate = (s) => this.ui.hostStatus(s === 'down' ? 'Koneksi server terputus, mencoba menyambung ulang…' : 'Tersambung kembali.', s === 'down');
      this.game = new CP.Game(this, { mode: 'watch', link: link.clientSide() });
      this.ui.hostReady(code);
    },
    async connect(code) {
      this.cleanup();
      const cli = new CP.Net.NetClient(code, this.cid);
      try { await cli.start(); } catch (e) { throw new Error('Gagal terhubung ke server permainan. Periksa koneksi internet.'); }
      const pong = await CP.Net.probe(cli, this.cid, 6000);
      if (!pong) { cli.close(); throw new Error('Kode game tidak ditemukan atau Pengawas belum membuka room.'); }
      if (pong.ph !== 'lobby') { cli.close(); throw new Error('Permainan sudah dimulai. Tunggu ronde berikutnya.'); }
      if (pong.count >= pong.max) { cli.close(); throw new Error('Room sudah penuh (' + pong.max + ' pemain).'); }
      this.net = cli; this.code = code;
      cli.onstate = (s) => { if (s === 'up' && this.game && this.game.me) cli.send({ t: 'rejoin', cid: this.cid, n: this.game.me.n, name: this.game.me.name, av: this.game.me.av }); };
      return pong;
    },
    joinRoom(name, av) {
      const cli = this.net;
      if (!cli) { this.ui.joinFail('Koneksi hilang. Masukkan kode lagi.'); this.ui.show('scrJoin'); return; }
      document.getElementById('btnSetupGo').disabled = true;
      let done = false;
      const handler = (m) => {
        if (done || m.t !== 'jr' || m.cid !== this.cid) return;
        done = true;
        if (m.ok) {
          if (this.game) { this.game.me.name = name; this.game.me.av = av; this.ui.lobby(this.game); return; }
          this.game = new CP.Game(this, { mode: 'multi', link: cli, myN: m.n, name, av });
          this.ui.lobby(this.game);
        } else if (m.why === 'name') this.ui.nameTaken(name);
        else if (m.why === 'started') this.ui.joinFail('Permainan sudah dimulai. Tunggu ronde berikutnya.');
        else if (m.why === 'full') this.ui.joinFail('Room sudah penuh.');
        else this.ui.joinFail('Tidak bisa bergabung.');
      };
      cli.onMessage(handler);
      cli.send({ t: 'join', cid: this.cid, name, av });
      setTimeout(() => { if (!done) { done = true; this.ui.joinFail('Tidak ada respons dari Pengawas. Coba lagi.'); } }, 8000);
    },
    changeAv(i) { const g = this.game; if (g && g.me && this.net) { g.me.av = i; this.net.send({ t: 'av', n: g.me.n, av: i }); } },
    report(game) {
      if (!game.me || this.reported === game) return; this.reported = game;
      const champ = game.ph === 'victory' && !game.me.elim && !game.me.shotAt;
      CP.SCORM.report(game.score, CP_CONFIG.questions.length, champ);
    }
  };
  window.CPApp = app;
  app.boot();
})();
