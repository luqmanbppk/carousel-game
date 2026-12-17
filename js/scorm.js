/* Carousel Pengetahuan — pembungkus SCORM 1.2 (aman bila dibuka di luar LMS, mis. GitHub Pages) */
(function () {
  'use strict';
  const CP = (window.CP = window.CP || {});
  function findAPI(win) {
    let tries = 0;
    while (win && tries < 12) {
      try { if (win.API) return win.API; } catch (e) { return null; }
      if (win.parent && win.parent !== win) win = win.parent; else break;
      tries++;
    }
    return null;
  }
  const SC = {
    api: null, on: false, start: Date.now(), done: false,
    init() {
      try { this.api = findAPI(window) || (window.opener ? findAPI(window.opener) : null); } catch (e) { this.api = null; }
      if (!this.api) return false;
      try {
        this.on = String(this.api.LMSInitialize('')) === 'true';
        if (this.on) {
          const st = this.get('cmi.core.lesson_status');
          if (!st || st === 'not attempted') this.set('cmi.core.lesson_status', 'incomplete');
          this.api.LMSCommit('');
        }
      } catch (e) { this.on = false; }
      addEventListener('pagehide', () => this.finish());
      addEventListener('beforeunload', () => this.finish());
      return this.on;
    },
    get(k) { try { return this.on ? String(this.api.LMSGetValue(k)) : ''; } catch (e) { return ''; } },
    set(k, v) { try { if (this.on) this.api.LMSSetValue(k, String(v)); } catch (e) { /* */ } },
    studentName() {
      const raw = this.get('cmi.core.student_name'); if (!raw) return '';
      const parts = raw.split(',').map((s) => s.trim()).filter(Boolean);
      const name = parts.length > 1 ? parts[1] : parts[0];
      return (name || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 15);
    },
    report(correct, total, champion) {
      if (!this.on) return;
      const score = total ? Math.round(correct / total * 100) : 0;
      const prev = parseInt(this.get('cmi.core.score.raw'), 10);
      if (isNaN(prev) || score >= prev) {
        this.set('cmi.core.score.min', 0); this.set('cmi.core.score.max', 100); this.set('cmi.core.score.raw', score);
      }
      this.set('cmi.core.lesson_status', 'completed');
      this.set('cmi.suspend_data', JSON.stringify({ c: correct, t: total, champ: champion ? 1 : 0 }).slice(0, 4000));
      try { this.api.LMSCommit(''); } catch (e) { /* */ }
    },
    finish() {
      if (!this.on || this.done) return; this.done = true;
      const s = Math.floor((Date.now() - this.start) / 1000), hh = String(Math.floor(s / 3600)).padStart(4, '0'), mm = String(Math.floor(s / 60) % 60).padStart(2, '0'), ss = String(s % 60).padStart(2, '0');
      this.set('cmi.core.session_time', hh + ':' + mm + ':' + ss);
      try { this.api.LMSCommit(''); this.api.LMSFinish(''); } catch (e) { /* */ }
    }
  };
  CP.SCORM = SC;
})();
