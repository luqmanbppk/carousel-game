/* Carousel Pengetahuan — jaringan: klien MQTT 3.1.1 over WebSocket (tanpa library) + link lokal */
(function () {
  'use strict';
  const CP = (window.CP = window.CP || {});
  const te = new TextEncoder(), td = new TextDecoder();

  function str(s) { const b = te.encode(s); const o = new Uint8Array(2 + b.length); o[0] = b.length >> 8; o[1] = b.length & 255; o.set(b, 2); return o; }
  function cat(list) {
    let n = 0; for (const a of list) n += a.length;
    const o = new Uint8Array(n); let k = 0; for (const a of list) { o.set(a, k); k += a.length; } return o;
  }
  function remLen(n) { const out = []; do { let b = n % 128; n = Math.floor(n / 128); if (n > 0) b |= 128; out.push(b); } while (n > 0); return Uint8Array.from(out); }
  function packet(type, flags, body) { return cat([Uint8Array.of((type << 4) | flags), remLen(body.length), body]); }

  class MQTT {
    constructor(url, o) {
      this.url = url; this.o = o || {}; this.subs = new Set(); this.buf = new Uint8Array(0);
      this.connected = false; this.closedByUser = false; this.retry = 0; this.pid = 1;
      this.onmessage = null; this.onstate = null; this.queue = [];
    }
    connect() { return new Promise((res, rej) => this._open(res, rej)); }
    _open(res, rej) {
      let ws;
      try { ws = new WebSocket(this.url, ['mqtt']); } catch (e) { if (rej) rej(e); else this._reconnect(); return; }
      ws.binaryType = 'arraybuffer'; this.ws = ws; this.buf = new Uint8Array(0);
      const to = setTimeout(() => { if (!this.connected) { try { ws.close(); } catch (e) { /* */ } if (rej) { rej(new Error('timeout')); rej = null; } } }, 9000);
      this._ok = () => {
        clearTimeout(to); this.connected = true; this.retry = 0;
        for (const t of this.subs) this._sub(t);
        const q = this.queue; this.queue = []; for (const p of q) this._send(p);
        this._ping();
        if (res) { res(); res = null; }
        else if (this.onstate) this.onstate('up');
      };
      this._fail = (rc) => { if (rej) { rej(new Error('Ditolak server (' + rc + ')')); rej = null; } };
      ws.onopen = () => ws.send(this._connectPkt());
      ws.onmessage = (ev) => this._data(new Uint8Array(ev.data));
      ws.onerror = () => { /* handled in onclose */ };
      ws.onclose = () => {
        clearTimeout(to); const was = this.connected; this.connected = false; clearInterval(this.pingT);
        if (rej) { rej(new Error('Koneksi gagal')); rej = null; return; }
        if (!this.closedByUser) { if (was && this.onstate) this.onstate('down'); this._reconnect(); }
      };
    }
    _reconnect() {
      const d = Math.min(6000, 400 * Math.pow(2, this.retry++));
      setTimeout(() => { if (!this.closedByUser) this._open(null, null); }, d);
    }
    _connectPkt() {
      const o = this.o, ka = o.keepalive || 30;
      let flags = 0x02; const pl = [str(o.clientId)];
      if (o.will) { flags |= 0x04; pl.push(str(o.will.topic), str(o.will.payload)); }
      if (o.username) { flags |= 0x80; pl.push(str(o.username)); }
      if (o.password) { flags |= 0x40; pl.push(str(o.password)); }
      const vh = cat([str('MQTT'), Uint8Array.of(4, flags, ka >> 8, ka & 255)]);
      return packet(1, 0, cat([vh].concat(pl)));
    }
    _ping() { clearInterval(this.pingT); this.pingT = setInterval(() => this._send(Uint8Array.of(0xC0, 0)), (this.o.keepalive || 30) * 600); }
    _send(p) { if (this.ws && this.ws.readyState === 1) { try { this.ws.send(p); } catch (e) { /* */ } } }
    _sub(topic) { this.pid = (this.pid % 60000) + 1; this._send(packet(8, 2, cat([Uint8Array.of(this.pid >> 8, this.pid & 255), str(topic), Uint8Array.of(0)]))); }
    subscribe(topic) { this.subs.add(topic); if (this.connected) this._sub(topic); }
    publish(topic, payload, retain) {
      const p = packet(3, retain ? 1 : 0, cat([str(topic), te.encode(payload)]));
      if (this.connected) this._send(p); else if (this.queue.length < 50) this.queue.push(p);
    }
    close() {
      this.closedByUser = true; clearInterval(this.pingT);
      try { this._send(Uint8Array.of(0xE0, 0)); this.ws && this.ws.close(); } catch (e) { /* */ }
    }
    _data(chunk) {
      const b = new Uint8Array(this.buf.length + chunk.length); b.set(this.buf); b.set(chunk, this.buf.length); this.buf = b;
      for (;;) {
        const B = this.buf; if (B.length < 2) return;
        let mult = 1, len = 0, i = 1, byte;
        do { if (i >= B.length) return; byte = B[i++]; len += (byte & 127) * mult; mult *= 128; } while (byte & 128);
        const total = i + len; if (B.length < total) return;
        const type = B[0] >> 4, flags = B[0] & 15, body = B.subarray(i, total);
        this.buf = B.slice(total);
        if (type === 2) { if (body[1] === 0) this._ok(); else this._fail(body[1]); }
        else if (type === 3) {
          const tl = (body[0] << 8) | body[1], topic = td.decode(body.subarray(2, 2 + tl));
          const qos = (flags >> 1) & 3, off = 2 + tl + (qos ? 2 : 0);
          if (this.onmessage) { try { this.onmessage(topic, td.decode(body.subarray(off))); } catch (e) { console.error(e); } }
        }
      }
    }
  }

  /* ---------------------------------------------------------- helpers */
  const cfg = () => window.CP_CONFIG || {};
  function brokers() {
    const q = new URLSearchParams(location.search).get('broker');
    return q ? [q] : (cfg().brokers || []);
  }
  function brokerFor(code) { const b = brokers(); return b[Number(code) % b.length]; }
  const topics = (code) => { const base = (cfg().topicPrefix || 'carpeng') + '/' + code; return { up: base + '/up', host: base + '/host' }; };
  const rid = (n) => { const a = 'abcdefghijkmnpqrstuvwxyz23456789'; let s = ''; for (let i = 0; i < (n || 10); i++) s += a[(Math.random() * a.length) | 0]; return s; };

  /* host side over MQTT */
  class NetHost {
    constructor() { this.cbs = []; this.rate = 8; this.code = null; }
    async start(onStatus) {
      const list = brokers(); let lastErr = null;
      for (let i = 0; i < list.length; i++) {
        let code; do { code = 10000 + Math.floor(Math.random() * 90000); } while (code % list.length !== i);
        const T = topics(code);
        const m = new MQTT(list[i], { clientId: 'cph' + rid(10), keepalive: 30, username: cfg().mqttUser, password: cfg().mqttPass, will: { topic: T.host, payload: JSON.stringify({ t: 'hostgone' }) } });
        if (onStatus) onStatus('Menghubungkan ke server ' + (i + 1) + '/' + list.length + '…');
        try {
          await m.connect();
          this.m = m; this.code = code; this.T = T;
          m.onmessage = (t, p) => { let msg; try { msg = JSON.parse(p); } catch (e) { return; } for (const cb of this.cbs) cb(msg); };
          m.onstate = (s) => { if (this.onstate) this.onstate(s); };
          m.subscribe(T.up);
          return code;
        } catch (e) { lastErr = e; try { m.close(); } catch (e2) { /* */ } }
      }
      throw lastErr || new Error('Tidak ada server');
    }
    broadcast(msg) { if (this.m) this.m.publish(this.T.host, JSON.stringify(msg)); }
    onMessage(cb) { this.cbs.push(cb); }
    close() { if (this.m) { this.broadcast({ t: 'hostgone' }); const m = this.m; setTimeout(() => m.close(), 300); this.m = null; } }
  }
  /* client side over MQTT */
  class NetClient {
    constructor(code, cid) { this.code = code; this.cid = cid; this.cbs = []; this.rate = 8; }
    async start() {
      const T = topics(this.code); this.T = T;
      const m = new MQTT(brokerFor(this.code), { clientId: 'cpc' + rid(10), keepalive: 30, username: cfg().mqttUser, password: cfg().mqttPass, will: { topic: T.up, payload: JSON.stringify({ t: 'leave', cid: this.cid }) } });
      m.onmessage = (t, p) => { let msg; try { msg = JSON.parse(p); } catch (e) { return; } for (const cb of this.cbs) cb(msg); };
      m.onstate = (s) => { if (this.onstate) this.onstate(s); };
      await m.connect();
      m.subscribe(T.host);
      this.m = m;
    }
    send(msg) { if (this.m) this.m.publish(this.T.up, JSON.stringify(msg)); }
    onMessage(cb) { this.cbs.push(cb); }
    close() { if (this.m) { this.m.close(); this.m = null; } }
  }
  /* in-page link (main sendiri / layar pengawas) */
  class LocalLink {
    constructor() { this.toHost = []; this.toClient = []; }
    hostSide() { const self = this; return { rate: 30, local: true, broadcast(m) { setTimeout(() => { for (const cb of self.toClient) cb(m); }, 0); }, onMessage(cb) { self.toHost.push(cb); }, close() { } }; }
    clientSide() { const self = this; return { rate: 30, local: true, send(m) { setTimeout(() => { for (const cb of self.toHost) cb(m); }, 0); }, onMessage(cb) { self.toClient.push(cb); }, close() { self.toClient = []; } }; }
  }
  /* ping a room before joining */
  function probe(link, cid, ms) {
    return new Promise((res) => {
      let done = false;
      link.onMessage((m) => { if (!done && m.t === 'pong' && m.cid === cid) { done = true; res(m); } });
      const send = () => { if (!done) link.send({ t: 'ping', cid }); };
      send(); const iv = setInterval(send, 1200);
      setTimeout(() => { clearInterval(iv); if (!done) { done = true; res(null); } }, ms || 5000);
    });
  }

  CP.Net = { MQTT, NetHost, NetClient, LocalLink, brokers, brokerFor, topics, rid, probe };
})();
