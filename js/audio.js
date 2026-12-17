/* Carousel Pengetahuan — musik chiptune retro 90-an (orisinal) & efek suara, disintesis WebAudio */
(function () {
  'use strict';
  const CP = (window.CP = window.CP || {});

  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function midi(n) {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(n); if (!m) return null;
    return 12 * (parseInt(m[3], 10) + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  }
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /* "C5 - E5 . G5" → events; '-' extends, '.' rest */
  function line(str, inst, vol, opt) {
    const tk = str.trim().split(/\s+/), ev = []; let last = null;
    tk.forEach((t, i) => {
      if (t === '-') { if (last) last.d += 1; return; }
      if (t === '.') { last = null; return; }
      const notes = t.split('+').map(midi).filter((x) => x !== null);
      last = { s: i, n: notes, d: 1, i: inst, v: vol, o: opt || {} }; ev.push(last);
    });
    return { ev, len: tk.length };
  }
  const CH = {
    C: ['C', 'E', 'G'], Am: ['A', 'C', 'E'], F: ['F', 'A', 'C'], G: ['G', 'B', 'D'], Dm: ['D', 'F', 'A'], Bb: ['Bb', 'D', 'F'],
    C7: ['C', 'E', 'Bb'], Gm: ['G', 'Bb', 'D'], E: ['E', 'G#', 'B'], Em: ['E', 'G', 'B'], D7: ['D', 'F#', 'C'], G7: ['G', 'B', 'F']
  };
  function chordNotes(c, oct) { return CH[c].map((n) => n + oct).join('+'); }

  /* ---------------------------------------------------------- tracks */
  function buildTracks() {
    const T = {};
    // HOME — C mayor ceria
    {
      const chords = ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'C'];
      const mel =
        'C5 E5 G5 E5 C6 - G5 - A5 - G5 E5 C5 - E5 - F5 A5 C6 A5 F5 - A5 - G5 - F5 E5 D5 - G4 - ' +
        'C5 E5 G5 E5 C6 - E6 - D6 - C6 A5 G5 - E5 - F5 - A5 - G5 - B5 - C6 - - - G5 E5 C5 - ' +
        'E5 - E5 G5 - E5 D5 C5 A4 - C5 - E5 - A5 - F5 - F5 A5 - F5 E5 D5 G5 - - - B4 - D5 - ' +
        'E5 G5 C6 - B5 A5 G5 - A5 - C6 - E6 - D6 C6 A5 - C6 - A5 - F5 - G5 - - - C5 - . .';
      let bass = '', stab = '', drum = [];
      chords.forEach((c) => { const r = CH[c][0]; bass += `${r}3 . ${r}4 . ${r}3 . ${CH[c][2]}3 . `; stab += `. ${chordNotes(c, 4)} . ${chordNotes(c, 4)} . ${chordNotes(c, 4)} . ${chordNotes(c, 4)} `; });
      T.home = { bpm: 132, spb: 2, parts: [line(mel, 'lead', 0.13), line(bass, 'bass', 0.2), line(stab, 'stab', 0.045)], drums: drumPat(chords.length, 8, 'pop') };
    }
    // LOBBY — santai
    {
      const chords = ['F', 'Dm', 'Bb', 'C', 'F', 'Dm', 'Bb', 'C'];
      const mel = 'A4 - C5 - F5 - - - . . D5 - F5 - A5 - G5 - F5 - D5 - - - C5 - D5 - E5 - G5 - ' +
        'A4 - C5 - F5 - - - A5 - G5 - F5 - D5 - F5 - - - Bb4 - D5 - C5 - - - - - . .';
      let bass = '', arp = '';
      chords.forEach((c) => { const n = CH[c]; bass += `${n[0]}2 - - - ${n[0]}3 - - - `; arp += `${n[0]}4 ${n[1]}4 ${n[2]}4 ${n[1]}4 ${n[0]}5 ${n[2]}4 ${n[1]}4 ${n[2]}4 `; });
      T.lobby = { bpm: 104, spb: 2, parts: [line(mel, 'lead', 0.1), line(bass, 'bass', 0.2), line(arp, 'arp', 0.04)], drums: drumPat(chords.length, 8, 'soft') };
    }
    // CAROUSEL — waltz 3/4 gaya komidi putar
    {
      const chords = ['F', 'F', 'C7', 'C7', 'C7', 'C7', 'F', 'F', 'Bb', 'Bb', 'F', 'F', 'Gm', 'C7', 'C7', 'F'];
      const mel =
        'C5 - F5 - A5 - C6 - D6 C6 A5 - G5 - Bb5 - G5 - E5 - - - C5 - ' +
        'Bb4 - E5 - G5 - C6 - D6 C6 Bb5 - A5 - G5 - F5 - F5 - - - . . ' +
        'D5 - F5 - Bb5 - D6 - Eb6 D6 Bb5 - C6 - A5 - F5 - C5 - - - F5 - ' +
        'G5 - A5 - Bb5 - C6 - Bb5 - G5 - E5 - G5 - Bb5 - A5 - F5 - - -';
      let bass = '', glock = '';
      chords.forEach((c, i) => {
        const n = CH[c];
        bass += `${n[0]}3 - ${chordNotes(c, 4)} . ${chordNotes(c, 4)} . `;
        glock += (i % 2 === 0 ? `${n[0]}6 . . . . . ` : `. . ${n[2]}6 . . . `);
      });
      T.carousel = {
        bpm: 168, spb: 2,
        parts: [line(mel, 'lead', 0.13), line(mel.replace(/([A-G][b#]?)(\d)/g, (m, a, o) => a + (o - 1)), 'organ', 0.05), line(bass, 'bassw', 0.16), line(glock, 'bell', 0.05)],
        drums: waltzDrums(chords.length)
      };
    }
    // RUN — tegang, cepat
    {
      const chords = ['Am', 'F', 'G', 'E', 'Am', 'F', 'G', 'E'];
      const mel =
        'E5 . E5 . D5 E5 . C5 F5 . F5 . E5 F5 . A5 G5 . G5 . F5 G5 . B5 G#5 . B5 . E6 . D6 B5 ' +
        'A5 . C6 . B5 A5 . E5 F5 . A5 . G5 F5 . C5 D5 . G5 . F5 D5 . B4 E5 - - - B4 - G#4 -';
      let bass = '';
      chords.forEach((c) => { const r = CH[c][0]; bass += `${r}2 ${r}2 ${r}3 ${r}2 ${r}2 ${r}2 ${r}3 ${r}2 `; });
      T.run = { bpm: 176, spb: 2, parts: [line(mel, 'lead2', 0.1), line(bass, 'bass', 0.22)], drums: drumPat(chords.length, 8, 'drive') };
    }
    // CELEBRATE
    {
      const chords = ['C', 'F', 'G', 'C', 'Am', 'F', 'G', 'C'];
      const mel = 'G5 E5 G5 C6 - B5 C6 - A5 F5 A5 C6 - A5 F5 - B5 G5 B5 D6 - C6 B5 - C6 - G5 - E5 - C5 - ' +
        'E5 - A5 - C6 - E6 - F6 - E6 - C6 - A5 - D6 - - B5 - G5 - B5 C6 - - - E6 - G6 -';
      let bass = '', stab = '';
      chords.forEach((c) => { const n = CH[c]; bass += `${n[0]}3 . ${n[0]}4 . ${n[0]}3 . ${n[2]}3 ${n[0]}4 `; stab += `. ${chordNotes(c, 4)} . ${chordNotes(c, 4)} . ${chordNotes(c, 4)} . ${chordNotes(c, 4)} `; });
      T.celebrate = { bpm: 140, spb: 2, parts: [line(mel, 'lead', 0.13), line(bass, 'bass', 0.2), line(stab, 'stab', 0.05)], drums: drumPat(chords.length, 8, 'pop') };
    }
    for (const k in T) T[k].len = Math.max(...T[k].parts.map((p) => p.len));
    return T;
  }
  function drumPat(bars, per, style) {
    const ev = [];
    for (let b = 0; b < bars; b++) for (let k = 0; k < per; k++) {
      const s = b * per + k;
      if (style === 'drive') {
        if (k === 0 || k === 3 || k === 4) ev.push([s, 'kick', 0.5]);
        if (k === 2 || k === 6) ev.push([s, 'snare', 0.28]);
        ev.push([s, 'hat', k % 2 ? 0.05 : 0.09]);
      } else if (style === 'soft') {
        if (k === 0) ev.push([s, 'kick', 0.3]);
        if (k === 4) ev.push([s, 'snare', 0.1]);
        if (k % 2 === 1) ev.push([s, 'hat', 0.04]);
      } else {
        if (k === 0 || k === 4) ev.push([s, 'kick', 0.42]);
        if (k === 2 || k === 6) ev.push([s, 'snare', 0.22]);
        if (k % 2 === 1) ev.push([s, 'hat', 0.06]);
      }
    }
    return ev;
  }
  function waltzDrums(bars) {
    const ev = [];
    for (let b = 0; b < bars; b++) { ev.push([b * 6, 'kick', 0.3]); ev.push([b * 6 + 2, 'hat', 0.07]); ev.push([b * 6 + 4, 'hat', 0.07]); if (b % 4 === 3) ev.push([b * 6 + 5, 'snare', 0.1]); }
    return ev;
  }

  const FILES = { carousel: 'assets/audio/bgm-carousel.mp3' };

  /* ---------------------------------------------------------- engine */
  class Sound {
    constructor() {
      this.ctx = null; this.muteMusic = false; this.muteSfx = false; this.track = null; this.want = null;
      this.tracks = buildTracks(); this.timer = null; this.waves = {}; this.buffers = {}; this.elems = {}; this.loading = {};
      try { const st = JSON.parse(localStorage.getItem('cp_audio') || '{}'); this.muteMusic = !!st.m; this.muteSfx = !!st.s; } catch (e) { /* ignore */ }
    }
    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        this.ctx = new AC();
        const c = this.ctx;
        this.master = c.createGain(); this.master.gain.value = 0.9;
        const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
        this.master.connect(comp); comp.connect(c.destination);
        this.mus = c.createGain(); this.mus.gain.value = this.muteMusic ? 0 : 0.55; this.mus.connect(this.master);
        this.fx = c.createGain(); this.fx.gain.value = this.muteSfx ? 0 : 0.85; this.fx.connect(this.master);
        const len = c.sampleRate * 1.0, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        this.noiseBuf = buf;
        for (const duty of [0.125, 0.25, 0.5]) {
          const N = 32, re = new Float32Array(N), im = new Float32Array(N);
          for (let k = 1; k < N; k++) { re[k] = 0; im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty); }
          this.waves[duty] = c.createPeriodicWave(re, im);
        }
        this.timer = setInterval(() => this.tick(), 30);
        this.loadFiles();
        if (this.want) this.music(this.want);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    }
    save() { try { localStorage.setItem('cp_audio', JSON.stringify({ m: this.muteMusic, s: this.muteSfx })); } catch (e) { /* ignore */ } }
    setMusicMuted(v) { this.muteMusic = v; for (const k in this.elems) this.elems[k].muted = v; if (this.mus) this.mus.gain.setTargetAtTime(v ? 0 : 0.55, this.ctx.currentTime, 0.05); this.save(); }
    setSfxMuted(v) { this.muteSfx = v; if (this.fx) this.fx.gain.setTargetAtTime(v ? 0 : 0.85, this.ctx.currentTime, 0.05); this.save(); }

    loadFiles() { // musik dari file (bgm-carousel.mp3) — dimuat sekali
      const c = this.ctx;
      for (const name in FILES) {
        if (this.buffers[name] || this.loading[name]) continue;
        this.loading[name] = true;
        fetch(FILES[name]).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
          .then((ab) => new Promise((res, rej) => c.decodeAudioData(ab, res, rej)))
          .then((buf) => { this.buffers[name] = buf; if (this.track && this.track.name === name && !this.track.file) { const t = this.track; this.track = null; this.stopTrack(t); this.music(name); } })
          .catch(() => { // cadangan: elemen <audio> (mis. dibuka langsung dari file://)
            try { const el = new Audio(FILES[name]); el.preload = 'auto'; this.elems[name] = el; } catch (e) { /* */ }
          });
      }
    }
    stopTrack(tr) {
      const c = this.ctx;
      if (tr.el) { const el = tr.el; let v = el.volume; const iv = setInterval(() => { v -= 0.1; if (v <= 0) { clearInterval(iv); el.pause(); } else el.volume = v; }, 40); return; }
      const g = tr.gain; g.gain.setTargetAtTime(0, c.currentTime, 0.08);
      if (tr.src) { try { tr.src.stop(c.currentTime + 0.5); } catch (e) { /* */ } }
      setTimeout(() => g.disconnect(), 600);
    }
    music(name) {
      this.want = name;
      if (!this.ctx) return;
      if (this.track && this.track.name === name) return;
      const c = this.ctx;
      if (this.track) this.stopTrack(this.track);
      this.track = null;
      if (!name) return;
      if (FILES[name] && (this.buffers[name] || this.elems[name])) {
        if (this.buffers[name]) {
          const gain = c.createGain(); gain.gain.value = 1; gain.connect(this.mus);
          const src = c.createBufferSource(); src.buffer = this.buffers[name]; src.loop = true; src.connect(gain); src.start(c.currentTime + 0.02);
          this.track = { name, gain, src, file: true };
        } else {
          const el = this.elems[name]; el.loop = true; el.volume = 0.6; el.muted = this.muteMusic;
          try { el.currentTime = 0; } catch (e) { /* */ }
          const p = el.play(); if (p && p.catch) p.catch(() => {});
          this.track = { name, el, file: true };
        }
        return;
      }
      if (!this.tracks[name]) return;
      const gain = c.createGain(); gain.gain.value = 0; gain.connect(this.mus);
      gain.gain.setTargetAtTime(1, c.currentTime + 0.05, 0.06);
      const def = this.tracks[name], map = new Map();
      for (const p of def.parts) for (const e of p.ev) { if (!map.has(e.s)) map.set(e.s, []); map.get(e.s).push(e); }
      for (const [s, inst, v] of def.drums || []) { if (!map.has(s)) map.set(s, []); map.get(s).push({ s, drum: inst, v }); }
      this.track = { name, def, map, step: 0, next: c.currentTime + 0.08, gain, rate: 1 };
    }
    slowStop(sec) { // musik melambat lalu berhenti (komidi putar berhenti)
      if (!this.track || !this.ctx) return;
      const tr = this.track, c = this.ctx;
      if (tr.src) {
        const t = c.currentTime; tr.src.playbackRate.setValueAtTime(1, t); tr.src.playbackRate.linearRampToValueAtTime(0.35, t + sec);
        tr.gain.gain.setValueAtTime(1, t); tr.gain.gain.linearRampToValueAtTime(0.0001, t + sec);
        try { tr.src.stop(t + sec + 0.05); } catch (e) { /* */ }
        this.track = null; return;
      }
      if (tr.el) {
        const el = tr.el, steps = Math.max(1, Math.round(sec / 0.05)); let k = 0;
        const iv = setInterval(() => { k++; try { el.playbackRate = Math.max(0.5, 1 - k / steps * 0.5); } catch (e) { /* */ } el.volume = Math.max(0, 0.6 * (1 - k / steps)); if (k >= steps) { clearInterval(iv); el.pause(); el.playbackRate = 1; } }, 50);
        this.track = null; return;
      }
      tr.slowing = { t0: c.currentTime, dur: sec };
    }
    tick() {
      const c = this.ctx, tr = this.track; if (!c || !tr || tr.file) return;
      const ahead = c.currentTime + 0.16;
      while (tr.next < ahead) {
        let rate = 1;
        if (tr.slowing) {
          const k = (tr.next - tr.slowing.t0) / tr.slowing.dur;
          if (k >= 1) { tr.gain.gain.setTargetAtTime(0, c.currentTime, 0.05); this.track = null; return; }
          rate = Math.max(0.25, 1 - k * 0.8);
        }
        const stepDur = 60 / tr.def.bpm / tr.def.spb / rate;
        const evs = tr.map.get(tr.step % tr.def.len);
        if (evs) for (const e of evs) {
          if (e.drum) this.drum(e.drum, tr.next, e.v, tr.gain);
          else for (const n of e.n) this.voice(e.i, hz(n) * (rate < 1 ? (0.6 + 0.4 * rate) : 1), tr.next, e.d * stepDur, e.v / Math.sqrt(e.n.length), tr.gain);
        }
        tr.step++; tr.next += stepDur;
      }
    }
    osc(type, f, t, out) {
      const o = this.ctx.createOscillator();
      if (typeof type === 'number') o.setPeriodicWave(this.waves[type]); else o.type = type;
      o.frequency.setValueAtTime(f, t); o.connect(out); return o;
    }
    env(t, dur, vol, a, r, out) {
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + (a || 0.006));
      g.gain.setValueAtTime(vol, t + Math.max(a || 0.006, dur - (r || 0.04)));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + (r || 0.04));
      g.connect(out); return g;
    }
    voice(inst, f, t, dur, vol, out) {
      const c = this.ctx;
      let g, o, type = 0.25, a = 0.005, r = 0.05, d = dur * 0.92;
      if (inst === 'lead') { type = 0.25; }
      else if (inst === 'lead2') { type = 0.125; d = Math.min(dur * 0.7, 0.16); }
      else if (inst === 'organ') { type = 'triangle'; a = 0.01; }
      else if (inst === 'bass') { type = 'triangle'; d = dur * 0.8; }
      else if (inst === 'bassw') { type = 'triangle'; d = Math.min(dur, 0.32); }
      else if (inst === 'stab') { type = 0.125; d = Math.min(dur * 0.5, 0.09); }
      else if (inst === 'arp') { type = 0.5; d = Math.min(dur * 0.6, 0.1); }
      else if (inst === 'bell') { type = 'sine'; d = 0.05; r = 0.5; }
      g = this.env(t, d, vol, a, r, out);
      o = this.osc(type, f, t, g);
      if (inst === 'lead' && dur > 0.3) { // vibrato
        const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.5; lg.gain.value = 9;
        l.connect(lg); lg.connect(o.detune); l.start(t + 0.12); l.stop(t + d + r + 0.05);
      }
      if (inst === 'bell') { const o2 = this.osc('sine', f * 2.01, t, g); o2.start(t); o2.stop(t + d + r + 0.1); }
      o.start(t); o.stop(t + d + r + 0.05);
    }
    noise(t, dur, vol, ftype, freq, q, out) {
      const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseBuf;
      const f = c.createBiquadFilter(); f.type = ftype || 'highpass'; f.frequency.value = freq || 6000; f.Q.value = q || 0.7;
      const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(out || this.fx);
      s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02); return { f, g };
    }
    drum(kind, t, v, out) {
      const c = this.ctx;
      if (kind === 'kick') {
        const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); g.connect(out);
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
        o.connect(g); o.start(t); o.stop(t + 0.18);
      } else if (kind === 'snare') this.noise(t, 0.12, v, 'bandpass', 2200, 0.8, out);
      else this.noise(t, 0.035, v, 'highpass', 8000, 0.7, out);
    }

    /* ---------------------------------------------------------- SFX */
    sfx(name) {
      const c = this.ctx; if (!c || this.muteSfx) return;
      const t = c.currentTime + 0.01, out = this.fx;
      const tone = (type, f0, f1, t0, dur, vol, a) => {
        const g = this.env(t0, dur, vol, a || 0.004, 0.04, out); const o = this.osc(type, f0, t0, g);
        if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); o.start(t0); o.stop(t0 + dur + 0.08); return o;
      };
      switch (name) {
        case 'click': tone(0.25, 880, 1320, t, 0.06, 0.18); break;
        case 'hover': tone(0.5, 1500, null, t, 0.025, 0.05); break;
        case 'join': [523, 659, 784, 1047].forEach((f, i) => tone(0.25, f, null, t + i * 0.07, 0.09, 0.16)); break;
        case 'error': tone(0.5, 220, null, t, 0.12, 0.2); tone(0.5, 180, null, t + 0.15, 0.18, 0.2); break;
        case 'beep': tone(0.5, 660, null, t, 0.12, 0.2); break;
        case 'go': tone(0.5, 1320, null, t, 0.35, 0.22); tone(0.25, 660, null, t, 0.35, 0.12); break;
        case 'whistle': { const o = tone('sine', 1900, 2500, t, 0.22, 0.25); void o; const o2 = tone('sine', 2500, 1700, t + 0.26, 0.4, 0.25); void o2; break; }
        case 'stop': tone('sawtooth', 520, 90, t, 1.1, 0.08); tone(0.25, 260, 60, t, 1.1, 0.07); break;
        case 'jump': tone(0.25, 320, 760, t, 0.13, 0.13); break;
        case 'kick': this.noise(t, 0.14, 0.35, 'bandpass', 1400, 1.2); tone('sine', 180, 60, t, 0.1, 0.3); break;
        case 'hit': this.noise(t, 0.18, 0.4, 'lowpass', 1800, 0.9); tone(0.5, 420, 70, t, 0.25, 0.22); break;
        case 'stars': [1568, 2093, 2637, 2093].forEach((f, i) => tone('sine', f, null, t + i * 0.06, 0.05, 0.07)); break;
        case 'full': tone(0.5, 196, null, t, 0.14, 0.18); tone(0.5, 196, null, t + 0.2, 0.14, 0.18); break;
        case 'correct': [1047, 1319, 1568, 2093].forEach((f, i) => { tone('sine', f, null, t + i * 0.06, 0.5, 0.12); tone('triangle', f / 2, null, t + i * 0.06, 0.3, 0.06); }); break;
        case 'wrong': tone('sawtooth', 160, 120, t, 0.5, 0.12); tone(0.5, 155, 110, t, 0.5, 0.1); break;
        case 'shot': {
          this.noise(t, 0.09, 0.9, 'highpass', 2500, 0.7);
          this.noise(t, 0.45, 0.7, 'lowpass', 900, 0.8);
          tone('sine', 160, 38, t, 0.35, 0.55); break;
        }
        case 'aim': tone('sine', 2400, null, t, 0.05, 0.05); tone('sine', 2400, null, t + 0.12, 0.05, 0.05); break;
        case 'out': [392, 370, 349, 311].forEach((f, i) => tone('sawtooth', f, f * 0.97, t + i * 0.32, i === 3 ? 0.7 : 0.26, 0.07)); break;
        case 'safe': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(0.25, f, null, t + i * 0.06, 0.12, 0.14)); break;
        case 'tick': tone('sine', 1250, null, t, 0.03, 0.18); this.noise(t, 0.02, 0.15, 'highpass', 5000); break;
        case 'tock': tone('sine', 900, null, t, 0.03, 0.18); break;
        case 'pop': this.noise(t, 0.06, 0.25, 'bandpass', 3000, 1.4); break;
        case 'firework': { tone('sine', 600, 1800, t, 0.5, 0.05); this.noise(t + 0.5, 0.9, 0.5, 'lowpass', 1200, 0.6); this.noise(t + 0.55, 0.6, 0.15, 'highpass', 5000); break; }
        case 'ready': tone(0.25, 784, null, t, 0.12, 0.15); tone(0.25, 1047, null, t + 0.14, 0.2, 0.15); break;
        case 'door': tone(0.125, 300, 600, t, 0.12, 0.1); break;
        case 'fanfare': {
          const seq = [['G4', 0, 0.12], ['C5', 0.13, 0.12], ['E5', 0.26, 0.12], ['G5', 0.39, 0.35], ['E5', 0.78, 0.12], ['G5', 0.91, 0.12], ['C6', 1.04, 0.9]];
          seq.forEach(([n, o, d]) => { tone(0.25, hz(midi(n)), null, t + o, d, 0.16); tone('triangle', hz(midi(n)) / 2, null, t + o, d, 0.12); });
          ['C5', 'E5', 'G5'].forEach((n) => tone(0.125, hz(midi(n)), null, t + 1.04, 0.9, 0.06));
          break;
        }
        case 'over': [['C5', 0], ['B4', 0.3], ['Bb4', 0.6], ['A4', 0.9]].forEach(([n, o], i) => tone('triangle', hz(midi(n)), null, t + o, i === 3 ? 1.0 : 0.26, 0.2)); break;
        default: break;
      }
    }
  }
  CP.Sound = Sound;
})();
