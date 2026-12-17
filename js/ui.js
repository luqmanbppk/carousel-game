/* Carousel Pengetahuan — layar menu, lobby, pengawas, HUD bantu, hasil */
(function () {
  'use strict';
  const CP = (window.CP = window.CP || {});
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CROWN = '<svg class="cr" viewBox="0 0 24 24" width="1.1em" height="1.1em"><path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4z" fill="#D62B2B" stroke="#8E1620" stroke-width="1.2" stroke-linejoin="round"/></svg>';
  function hash(str, seed) { let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed; for (let i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507); h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507); h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); }

  const UI = {
    cur: 'scrSplash', setupMode: 'solo', av: 0, diff: 'mudah', thumbs: [], pvT: 0,
    init(app) {
      this.app = app; this.thumbs = CP.Avatars.thumbnails();
      const snd = app.snd;
      try { this.av = Math.min(CP.Avatars.PRESETS.length - 1, parseInt(localStorage.getItem('cp_av') || '0', 10) || 0); } catch (e) { /* */ }
      document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => { snd.sfx('click'); app.leave(); }));
      $('btnSolo').onclick = () => { snd.sfx('click'); this.setup('solo'); };
      $('btnMulti').onclick = () => { snd.sfx('click'); this.show('scrJoin'); $('joinStatus').textContent = ''; setTimeout(() => $('inCode').focus(), 100); };
      $('btnHow').onclick = () => { snd.sfx('click'); this.howTo(); };
      $('btnPengawas').onclick = () => { snd.sfx('click'); this.pengawasLogin(); };
      document.querySelectorAll('.btn, .diff, .arrow, .back').forEach((b) => b.addEventListener('pointerenter', () => snd.sfx('hover')));
      // setup
      const inName = $('inName');
      inName.addEventListener('input', () => { const v = inName.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 15); if (v !== inName.value) inName.value = v; $('nameCount').textContent = v.length + '/15'; $('setupErr').textContent = ''; });
      inName.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('btnSetupGo').click(); });
      $('avPrev').onclick = () => { snd.sfx('click'); this.setAv((this.av + CP.Avatars.PRESETS.length - 1) % CP.Avatars.PRESETS.length); };
      $('avNext').onclick = () => { snd.sfx('click'); this.setAv((this.av + 1) % CP.Avatars.PRESETS.length); };
      document.querySelectorAll('.diff').forEach((b) => b.onclick = () => { snd.sfx('click'); this.diff = b.dataset.diff; document.querySelectorAll('.diff').forEach((x) => x.classList.toggle('on', x === b)); });
      $('btnSetupGo').onclick = () => {
        const name = inName.value.trim();
        if (!name) { $('setupErr').textContent = 'Nama tidak boleh kosong.'; snd.sfx('error'); inName.focus(); return; }
        try { localStorage.setItem('cp_name', name); localStorage.setItem('cp_av', String(this.av)); } catch (e) { /* */ }
        snd.sfx('join');
        if (this.setupMode === 'solo') app.startSolo(name, this.av, this.diff);
        else app.joinRoom(name, this.av);
      };
      this.buildAvGrid($('avGrid'), (i) => this.setAv(i));
      // join
      const inCode = $('inCode');
      inCode.addEventListener('input', () => { const v = inCode.value.replace(/\D/g, '').slice(0, 5); if (v !== inCode.value) inCode.value = v; });
      inCode.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('btnJoin').click(); });
      $('btnJoin').onclick = async () => {
        const code = inCode.value;
        if (!/^\d{5}$/.test(code)) { this.status('joinStatus', 'Kode harus 5 angka.', true); snd.sfx('error'); return; }
        snd.sfx('click'); $('btnJoin').disabled = true;
        this.status('joinStatus', 'Menghubungkan ke server permainan…');
        try { await app.connect(code); this.status('joinStatus', ''); this.setup('multi'); }
        catch (e) { this.status('joinStatus', e.message || 'Gagal terhubung.', true); snd.sfx('error'); }
        $('btnJoin').disabled = false;
      };
      // lobby
      $('btnLobbyLeave').onclick = () => { snd.sfx('click'); app.leave(); };
      this.buildAvGrid($('lobbyAvGrid'), (i) => { this.av = i; app.changeAv(i); this.markAv($('lobbyAvGrid'), i); $('lobbyAv').src = this.thumbs[i] || ''; });
      // host
      $('btnHostStart').onclick = () => { snd.sfx('go'); if (app.host && !app.host.start()) { snd.sfx('error'); } };
      $('btnHostClose').onclick = () => this.confirm('Tutup Room?', 'Semua siswa akan keluar dari permainan.', () => app.leave());
      // hud controls
      document.querySelectorAll('#camPanel [data-cam]').forEach((b) => b.onclick = () => { snd.sfx('click'); if (app.game) app.game.setCamMode(b.dataset.cam); });
      const hold = (sel, key, sign) => document.querySelectorAll(sel).forEach((b) => {
        const v = parseFloat(b.dataset[key]);
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (app.game) app.game[sign] = v; });
        const off = () => { if (app.game) app.game[sign] = 0; };
        b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
      });
      hold('#camPanel [data-rot]', 'rot', 'camRot'); hold('#camPanel [data-zoom]', 'zoom', 'camZoom');
      $('btnSpecLeave').onclick = () => this.confirm('Keluar ke Menu Utama?', 'Kamu akan meninggalkan permainan ini.', () => app.leave());
      $('btnPgEnd').onclick = () => this.confirm('Akhiri permainan?', 'Permainan akan dihentikan untuk semua siswa sekarang.', () => { if (app.host) app.host.end(); });
      $('btnPgOrbit').onclick = () => { const g = app.game; if (!g) return; g.cam.follow = null; g.cam.orbit = !g.cam.orbit; g.setCamMode('free'); $('btnPgOrbit').textContent = g.cam.orbit ? 'Orbit: ON' : 'Orbit: OFF'; document.querySelectorAll('.pg-row').forEach((r) => r.classList.remove('sel')); };
      // topbar
      const upd = () => { $('btnMusic').classList.toggle('off', snd.muteMusic); $('btnSfx').classList.toggle('off', snd.muteSfx); };
      $('btnMusic').onclick = () => { snd.unlock(); snd.setMusicMuted(!snd.muteMusic); upd(); };
      $('btnSfx').onclick = () => { snd.unlock(); snd.setSfxMuted(!snd.muteSfx); upd(); snd.sfx('click'); };
      $('btnFull').onclick = () => app.fullscreen();
      upd();
      addEventListener('resize', () => setTimeout(() => this.fitAll(), 60));
      this.initPreview();
    },

    /* ------------------------------------------------ navigation */
    show(id) {
      document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('show', s.id === id));
      this.cur = id;
      const b = document.body;
      b.classList.toggle('home', id === 'scrHome');
      b.classList.remove('ingame', 'watch', 'spec');
      $('result').classList.remove('show');
      const music = { scrHome: 'home', scrSetup: 'home', scrJoin: 'home', scrLobby: 'lobby', scrHost: 'lobby' }[id];
      if (music) this.app.snd.music(music);
      requestAnimationFrame(() => this.fitAll());
    },
    status(id, txt, bad) { const el = $(id); el.textContent = txt; el.classList.toggle('bad', !!bad); },
    fit(el) {
      el.style.fontSize = '';
      if (!el.offsetParent && el.offsetWidth === 0) return;
      if (el.scrollWidth <= el.clientWidth + 1) return;
      let hi = parseFloat(getComputedStyle(el).fontSize), lo = 6;
      for (let i = 0; i < 10; i++) { const mid = (lo + hi) / 2; el.style.fontSize = mid + 'px'; if (el.scrollWidth <= el.clientWidth + 1) lo = mid; else hi = mid; }
      el.style.fontSize = Math.floor(lo) + 'px';
    },
    fitAll() { document.querySelectorAll('.fit1').forEach((el) => this.fit(el)); document.querySelectorAll('#banner .bn').forEach((el) => this.fit(el)); },

    /* ------------------------------------------------ setup / avatar */
    buildAvGrid(box, onPick) {
      box.innerHTML = '';
      CP.Avatars.PRESETS.forEach((p, i) => {
        const b = document.createElement('button'); b.title = p.name; b.setAttribute('aria-label', p.name);
        b.innerHTML = `<img alt="" src="${this.thumbs[i] || ''}">`;
        b.onclick = () => { this.app.snd.sfx('click'); onPick(i); };
        box.appendChild(b);
      });
      this.markAv(box, this.av);
    },
    markAv(box, i) { [...box.children].forEach((b, k) => b.classList.toggle('on', k === i)); },
    setAv(i) { this.av = i; this.markAv($('avGrid'), i); $('avName').textContent = CP.Avatars.PRESETS[i].name; this.fit($('avName')); this.pvSpin = 0.8; },
    setup(mode) {
      this.setupMode = mode;
      $('setupTitle').textContent = mode === 'solo' ? 'Main Sendiri' : 'Siapkan Karaktermu';
      $('diffBox').classList.toggle('hidden', mode !== 'solo');
      $('setupCode').classList.toggle('hidden', mode === 'solo');
      $('setupCodeVal').textContent = this.app.code || '';
      $('btnSetupGo').querySelector('span').textContent = mode === 'solo' ? 'Mulai Bermain' : 'Masuk ke Lobby';
      $('btnSetupGo').disabled = false;
      $('setupErr').textContent = '';
      const inName = $('inName');
      if (!inName.value) { let n = ''; try { n = localStorage.getItem('cp_name') || ''; } catch (e) { /* */ } inName.value = (n || CP.SCORM.studentName() || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 15); }
      $('nameCount').textContent = inName.value.length + '/15';
      this.setAv(this.av);
      this.show('scrSetup');
    },
    initPreview() {
      try {
        const R = new CP.E.Renderer($('pv'), { alpha: true });
        const g = new CP.E.GB();
        g.add(CP.E.cyl(1.05, 1.15, 0.18, 40, (i) => (i === 1 ? CP.E.hex('#6A35A8') : CP.E.hex('#FFC928'))), CP.E.Xf().t(0, 0.07, 0));
        g.add(CP.E.torus(1.1, 0.05, 48, 6, CP.E.hex('#FFE58A', 0.6)), CP.E.Xf().t(0, 0.16, 0));
        this.pv = { R, pod: R.mesh(g) };
      } catch (e) { this.pv = null; }
    },
    renderPreview(dt) {
      if (!this.pv || this.cur !== 'scrSetup') return;
      const cv = $('pv'), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
      const R = this.pv.R; R.resize(w, h, Math.min(2, devicePixelRatio || 1));
      this.pvT += dt; const t = this.pvT;
      R.setView([0, 1.55, 4.2], [0, 1.0, 0], 0.58, 0.1, 50);
      const env = CP.World.ENV.day; R.begin(env, t);
      const gl = R.gl; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      R.drawLit(this.pv.pod);
      const cheer = (t % 7) < 1.3;
      CP.Avatars.draw(R, this.av, 0, 0.16 + (cheer ? Math.abs(Math.sin(t * 9)) * 0.12 : 0), 0, Math.sin(t * 0.6) * 0.7, { walk: t * 7, walkAmt: 0, cheer, t });
    },

    /* ------------------------------------------------ multiplayer student */
    lobby(game) {
      this.show('scrLobby');
      $('lobbyName').textContent = game.me.name; $('lobbyCode').textContent = this.app.code;
      $('lobbyAv').src = this.thumbs[game.me.av] || '';
      this.markAv($('lobbyAvGrid'), game.me.av);
      this.fitAll();
    },
    nameTaken(name) {
      this.app.snd.sfx('error');
      this.modal({
        title: 'Nama sudah digunakan', html: `<div class="center">Nama <b>${esc(name)}</b> sudah dipakai pemain lain di game ini.</div>`,
        buttons: [{ label: 'Masukkan nama lainnya!', cls: 'btn-y', fn: () => { this.setup('multi'); const i = $('inName'); i.select(); setTimeout(() => i.focus(), 80); } }]
      });
    },
    joinFail(msg) { this.app.snd.sfx('error'); $('setupErr').textContent = msg; $('btnSetupGo').disabled = false; },
    onRoster(roster, m) {
      const list = [...roster.entries()];
      if (this.cur === 'scrLobby') {
        $('lobbyCount').textContent = m.count;
        const myN = this.app.game && this.app.game.me ? this.app.game.me.n : -1;
        $('lobbyChips').innerHTML = list.filter(([, r]) => !r.gone).map(([n, r]) => `<span class="chip${n === myN ? ' me' : ''}"><img alt="" src="${this.thumbs[r.av] || ''}">${esc(r.name)}</span>`).join('');
      }
      if (this.cur === 'scrHost') {
        $('hostCount').textContent = m.count; $('hostMax').textContent = m.max;
        const box = $('hostList');
        const live = list.filter(([, r]) => !r.gone);
        box.innerHTML = live.length ? live.map(([, r]) => `<div class="pcard"><img alt="" src="${this.thumbs[r.av] || ''}"><div>${esc(r.name)}</div></div>`).join('') : '<div class="empty">Belum ada pemain. Bagikan kode game kepada siswa.</div>';
        $('btnHostStart').disabled = live.length === 0;
      }
    },
    hostStatus(txt, bad) { this.status('hostStatus', txt, bad); },
    hostReady(code) {
      $('hostCode').textContent = code; $('pgCode').textContent = 'Kode ' + code;
      this.hostStatus('Room siap. Menunggu siswa bergabung…');
      $('btnHostStart').disabled = true;
    },
    backToLobby(game) {
      $('result').classList.remove('show'); this.app.snd.music('lobby');
      if (game.mode === 'watch') { this.show('scrHost'); this.hostStatus('Room siap. Tekan MULAI untuk ronde berikutnya.'); }
      else if (game.me) this.lobby(game);
    },
    hostLost() {
      this.modal({ title: 'Koneksi terputus', html: '<div class="center">Pengawas menutup room atau koneksi ke Pengawas terputus.</div>', buttons: [{ label: 'Menu Utama', cls: 'btn-y', fn: () => this.app.leave() }] });
    },

    /* ------------------------------------------------ in game */
    inGame(game) {
      if (game.ph === 'lobby') return;
      if (!document.body.classList.contains('ingame')) {
        document.querySelectorAll('.screen').forEach((s) => s.classList.remove('show'));
        this.cur = 'hud';
        document.body.classList.remove('home');
        document.body.classList.add('ingame');
        this.app.resize();
      }
      document.body.classList.toggle('watch', game.mode === 'watch');
      document.body.classList.toggle('spec', !!(game.me && game.spectator));
      if (!['victory', 'over', 'ended'].includes(game.ph)) $('result').classList.remove('show');
      this.camLabel(game.cam.mode);
      if (game.mode === 'watch') this.updatePlayerList(game);
    },
    spectatorOn(game) { document.body.classList.add('spec'); this.camLabel(game.cam.mode); },
    camLabel(mode) { document.querySelectorAll('#camPanel [data-cam]').forEach((b) => b.classList.toggle('on', b.dataset.cam === mode)); },
    banner(text, cls, ms) {
      const box = $('banner');
      box.innerHTML = '';
      const el = document.createElement('span'); el.className = 'bn ' + (cls || ''); el.textContent = text;
      box.appendChild(el); this.fit(el);
      clearTimeout(this.bnT);
      this.bnT = setTimeout(() => { el.classList.add('out-anim'); setTimeout(() => el.remove(), 360); }, ms || 1500);
    },
    flash() { const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); },
    updatePlayerList(game) {
      if (game.mode !== 'watch') return;
      const box = $('pgList'); const rows = [...game.roster.entries()].filter(([, r]) => !r.gone || !r.elim);
      rows.sort((a, b) => (a[1].elim - b[1].elim) || a[1].name.localeCompare(b[1].name));
      box.innerHTML = rows.map(([n, r]) => `<div class="pg-row${r.elim ? ' out' : ''}${game.cam.follow === n ? ' sel' : ''}" data-n="${n}"><img alt="" src="${this.thumbs[r.av] || ''}"><span class="nmx">${esc(r.name)}</span><span class="st">${r.elim ? 'Keluar' : 'Bertahan'}</span></div>`).join('');
      box.querySelectorAll('.pg-row').forEach((row) => row.onclick = () => {
        const n = parseInt(row.dataset.n, 10);
        game.cam.follow = game.cam.follow === n ? null : n; game.cam.orbit = false;
        if (game.cam.mode === 'free') { game.cam.dist = 14; game.cam.pitch = 0.5; }
        this.updatePlayerList(game);
      });
    },
    showResult(game, kind, winners) {
      if (game.destroyed) return;
      const R = $('result'); R.className = kind;
      const me = game.me, total = CP_CONFIG.questions.length;
      const champ = kind === 'victory' && !!(me && winners.includes(me.n));
      if (kind === 'victory') { $('resKicker').textContent = 'SELAMAT!'; $('resTitle').textContent = 'TERIMA KASIH, CHAMPIONS!'; $('resSub').textContent = 'Para juara yang bertahan sampai soal terakhir (' + winners.length + ' orang)'; }
      else if (kind === 'over') { $('resKicker').textContent = 'PERMAINAN SELESAI'; $('resTitle').textContent = 'SEMUA TERELIMINASI!'; $('resSub').textContent = 'Tidak ada yang bertahan sampai soal terakhir. Ayo coba lagi!'; }
      else { $('resKicker').textContent = 'PERMAINAN DIAKHIRI PENGAWAS'; $('resTitle').textContent = 'TERIMA KASIH SUDAH BERMAIN!'; $('resSub').textContent = winners.length ? 'Pemain yang masih bertahan' : 'Sampai jumpa di ronde berikutnya'; }
      $('resWin').innerHTML = winners.map((n) => {
        const r = game.roster.get(n) || (me && me.n === n ? { name: me.name, av: me.av } : null); if (!r) return '';
        return `<span class="wchip${me && me.n === n ? ' me' : ''}">${CROWN}<img alt="" src="${this.thumbs[r.av] || ''}">${esc(r.name)}${r.bot ? ' <small>(AI)</small>' : ''}</span>`;
      }).join('');
      $('resScore').innerHTML = me ? (champ ? '<b>Kamu CHAMPION!</b> ' : '') + 'Jawaban benar: <b>' + game.score + ' dari ' + total + '</b> soal' : '';
      const btns = $('resBtns'); btns.innerHTML = '';
      const add = (label, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label; b.onclick = () => { this.app.snd.sfx('click'); fn(); }; btns.appendChild(b); };
      if (game.mode === 'solo') { add('Main Lagi', 'btn-y', () => this.app.restartSolo()); add('Menu Utama', 'btn-ghost', () => this.app.leave()); }
      else if (game.mode === 'watch') { add('Kembali ke Lobby', 'btn-y', () => this.app.host && this.app.host.toLobby()); add('Tutup Room', 'btn-ghost', () => this.app.leave()); }
      else { add('Menu Utama', 'btn-ghost', () => this.app.leave()); }
      R.classList.add('show');
      requestAnimationFrame(() => { this.fit($('resKicker')); this.fit($('resTitle')); this.fit($('resSub')); });
    },

    /* ------------------------------------------------ modals */
    modal(o) {
      const M = $('modal');
      $('mTitle').textContent = o.title || '';
      $('mText').innerHTML = o.html || ''; $('mText').classList.toggle('center', !!o.center);
      const inp = $('mInput'); inp.value = ''; inp.classList.toggle('show', !!o.input);
      const box = $('mBtns'); box.innerHTML = '';
      const close = () => M.classList.remove('show');
      (o.buttons || [{ label: 'OK', cls: 'btn-y' }]).forEach((bd) => {
        const b = document.createElement('button'); b.className = 'btn ' + (bd.cls || 'btn-y'); b.textContent = bd.label;
        b.onclick = () => { this.app.snd.sfx('click'); if (bd.keep) { bd.fn && bd.fn(inp.value); return; } close(); bd.fn && bd.fn(inp.value); };
        box.appendChild(b);
      });
      inp.onkeydown = (e) => { if (e.key === 'Enter') box.firstChild.click(); };
      M.classList.add('show');
      if (o.input) setTimeout(() => inp.focus(), 120);
      this.closeModal = close;
    },
    confirm(title, text, fn) { this.modal({ title, html: `<div class="center">${esc(text)}</div>`, buttons: [{ label: 'Ya', cls: 'btn-r', fn }, { label: 'Batal', cls: 'btn-ghost' }] }); },
    howTo() {
      this.modal({
        title: 'Cara Bermain',
        html: `<ol>
<li>Semua pemain berkumpul di <b>carousel</b>. Soal tampil di atas carousel selama <b>18 detik</b> diiringi musik komidi putar.</li>
<li>Saat carousel berhenti, <b>segera lari</b> menuju kamar <b>A, B, C, atau D</b> sesuai jawabanmu. Waktumu <b>20 detik</b>. Pilihan jawaban baru muncul di bawah label kamar.</li>
<li>Kapasitas tiap kamar hanya <b>80% dari pemain yang masih bertahan</b> &mdash; berlaku untuk <b>semua soal, termasuk soal terakhir</b>. Lampu <b>biru</b> berarti kamar penuh dan pintunya tertutup; yang <b>paling cepat masuk</b> yang dapat tempat, pendatang terakhir terdorong keluar.</li>
<li>Pemain di kamar yang salah atau masih di arena akan <b>tereliminasi</b> dan menjadi <b>spectator</b>.</li>
<li><b>Soal terakhir boleh menghasilkan lebih dari satu juara.</b> Semua pemain yang bertahan di kamar jawaban benar saat kunci jawaban dibuka akan <b>menjadi CHAMPION bersama-sama</b>. Kapasitas kamar tetap berlaku, jadi tetap masuk lebih awal &mdash; dan bila kamu sempat masuk lalu ditendang keluar, waktu masukmu yang pertama tidak dihitung, yang dihitung adalah saat kamu masuk lagi dan bertahan di dalam.</li>
<li>Bertahan sampai akhir untuk menjadi <b>CHAMPION</b>!</li></ol>
<ul><li><kbd>&larr;</kbd><kbd>&uarr;</kbd><kbd>&rarr;</kbd><kbd>&darr;</kbd> / joystick: gerak 8 arah</li>
<li><kbd>A</kbd> lompat (menghindari tendangan) &bull; <kbd>D</kbd> tendang: lawan jatuh 3 detik. Tendang lagi saat ia terjatuh untuk mendorongnya keluar kamar.</li>
<li>Kamera: tombol <b>Standar</b> / <b>Lebar</b>, seret layar untuk memutar, scroll atau cubit untuk zoom (<kbd>C</kbd>, <kbd>Q</kbd>/<kbd>E</kbd>).</li></ul>`,
        buttons: [{ label: 'Siap!', cls: 'btn-y' }]
      });
    },
    pengawasLogin() {
      this.modal({
        title: 'Login Pengawas', html: '<div class="center">Masukkan password untuk menjadi <b>Master Game</b>.</div><div class="err" id="pwErr"></div>', input: true,
        buttons: [
          { label: 'Masuk', cls: 'btn-y', keep: true, fn: (v) => {
            if (hash(v, 7) === CP_CONFIG.pengawasHash) { this.closeModal(); this.app.snd.sfx('join'); this.app.startPengawas(); }
            else { const e = $('pwErr'); if (e) e.textContent = 'Password salah.'; this.app.snd.sfx('error'); $('mInput').select(); }
          } },
          { label: 'Batal', cls: 'btn-ghost' }
        ]
      });
    }
  };
  CP.UI = UI;
})();
