/* Module 3 diagrams: correlation search with jitter, and Morse ident. */
(function () {
  const { h, frame, slider, readouts, canvas, chart } = DME.util;

  DME.diagrams.searchTrack = function (el) {
    const body = frame(el, 'Finding your own replies', 'Each row is one interrogation. Dots are every reply heard afterwards.');
    const BINS = 100; // 0–50 NM in 0.5 NM bins
    let rows = [], hist = new Array(BINS).fill(0), n = 0, state = 'search', lock = null, others = [];
    const rng = slider({ label: 'True slant range', min: 2, max: 48, step: 0.5, value: 23, format: (v) => v + ' NM', onInput: reset });
    const ac = slider({ label: 'Other aircraft being answered', min: 0, max: 30, value: 12, onInput: reset });
    const eff = slider({ label: 'Reply efficiency', min: 10, max: 100, step: 5, value: 70, format: (v) => v + '%', onInput: reset });
    const jit = h('input', { type: 'checkbox', checked: true }); jit.addEventListener('change', reset);
    const ro = readouts([['n', 'Interrogations sent'], ['st', 'State'], ['lk', 'Locked range'], ['ok', 'Result']]);
    const dots = canvas(h('div'), 200, (ctx, w, hh) => {
      const c = chart(ctx, w, hh, { x: [0, 50], y: [40, 0], xticks: [0, 10, 20, 30, 40, 50], ylabel: 'recent interrogations', pad: { b: 20, l: 30 } });
      rows.forEach((r, i) => r.forEach((x) => { ctx.fillStyle = c.C.gnd; ctx.fillRect(c.X(x) - 1.5, c.Y(i + 0.5) - 1.5, 3, 3); }));
    });
    const his = canvas(h('div'), 150, (ctx, w, hh) => {
      const top = Math.max(8, ...hist) * 1.15;
      const c = chart(ctx, w, hh, { x: [0, 50], y: [0, top], xticks: [0, 10, 20, 30, 40, 50], xlabel: 'delay after interrogation, as range (NM)', ylabel: 'hits', pad: { l: 30 } });
      hist.forEach((v, i) => { ctx.fillStyle = lock === i ? c.C.success : c.C.gnd; ctx.fillRect(c.X(i / 2) , c.Y(v), Math.max(1, c.X(0.5) - c.X(0) - 1), c.Y(0) - c.Y(v)); });
    });
    const run = h('button', { class: 'btn btn-sm btn-primary', type: 'button' }, 'Pause'); let on = true;
    run.addEventListener('click', () => { on = !on; run.textContent = on ? 'Pause' : 'Run'; });
    function reset() {
      rows = []; hist.fill(0); n = 0; state = 'search'; lock = null;
      others = Array.from({ length: ac.value }, () => Math.random() * 50); show();
    }
    function show() {
      ro.set('n', n); ro.set('st', state === 'search' ? 'SEARCH (up to 150 pp/s)' : 'TRACK (low PRF)');
      ro.set('lk', lock == null ? '—' : (lock / 2).toFixed(1) + ' NM');
      ro.set('ok', lock == null ? 'Looking for a consistent delay' : lock === Math.floor(rng.value * 2) ? 'Correct lock' : 'FALSE LOCK on another aircraft');
      dots.render(); his.render();
    }
    function tick() {
      if (!on) return;
      const r = [];
      if (Math.random() * 100 < eff.value) r.push(rng.value + 0.1);
      others.forEach((o) => { if (Math.random() * 100 < eff.value) r.push(jit.checked ? Math.random() * 50 : o); });
      rows.unshift(r); rows = rows.slice(0, 40); n++;
      hist.fill(0); rows.forEach((q) => q.forEach((x) => { hist[Math.min(BINS - 1, Math.floor(x * 2))]++; }));
      // Simplified lock rule: the leading bin is well filled and stands clear of the mean background.
      let k = 0; hist.forEach((v, i) => { if (v > hist[k]) k = i; });
      if (lock == null && rows.length >= 25 && hist[k] >= 0.4 * rows.length && hist[k] > 2.5 * (hist.reduce((a, b) => a + b, 0) / BINS)) { lock = k; state = 'track'; }
      if (lock != null && rows.length === 40 && hist[lock] < 8) { lock = null; state = 'search'; }
      show();
    }
    const iv = setInterval(tick, 80);
    body.append(h('div', { class: 'dg-row' }, h('div', {}, dots.el.parentNode, his.el.parentNode), ro.wrap), h('div', { class: 'dg-controls' }, rng.wrap, ac.wrap, eff.wrap),
      h('div', { class: 'dg-buttons' }, run, h('button', { class: 'btn btn-sm', type: 'button', onclick: reset }, 'Restart search'), h('label', { class: 'small' }, jit, ' Jitter the interrogation timing')),
      h('p', { class: 'small', style: 'margin:8px 0 0' }, 'With jitter off, this demo assumes every aircraft uses the same fixed rate, the worst case for false lock-on.'));
    reset(); return () => { clearInterval(iv); dots.destroy(); his.destroy(); };
  };

  const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' };
  DME.diagrams.identKeyer = function (el) {
    const body = frame(el, 'Ident keyer', 'Enter a code, inspect the key-down time, and listen.');
    const dot = slider({ label: 'Dot length', min: 0.1, max: 0.16, step: 0.005, value: 0.125, format: (v) => Math.round(v * 1000) + ' ms', onInput: update });
    const inp = h('input', { type: 'text', value: 'ATL', maxlength: 4, 'aria-label': 'Identifier' }); inp.addEventListener('input', update);
    const ro = readouts([['k', 'Key-down time (≤ 5 s)'], ['t', 'Total code time (≤ 10 s)'], ['p', 'Ident pairs sent at 1350 pp/s']], true);
    let marks = [], total = 0, ac = null;
    const tone = (hz) => h('button', { class: 'btn btn-sm', type: 'button', onclick: () => play(hz) }, hz === 1350 ? '▶ DME ident (1350 Hz)' : '▶ VOR/ILS ident (1020 Hz)');
    const cv = canvas(h('div'), 110, (ctx, w, hh) => {
      const c = chart(ctx, w, hh, { x: [0, Math.max(total, 1)], y: [0, 1], xticks: [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((x) => x <= total), xlabel: 'seconds (filled: key down, replies replaced by ident pairs)', pad: { l: 14 } });
      marks.forEach(([a, b]) => c.band(a, b, c.C.gnd));
    });
    const seq = canvas(h('div'), 80, (ctx, w, hh) => {
      const c = chart(ctx, w, hh, { x: [0, 40], y: [0, 1], xticks: [0, 10, 20, 30, 40], xlabel: 'one 40 s interval shared with a paired VOR or ILS', pad: { l: 14 } });
      ['VHF ident', 'VHF ident', 'VHF ident', 'DME ident'].forEach((t, i) => { c.band(i * 10 + 0.2, i * 10 + 9.8, i === 3 ? c.C.gnds : c.C.airs); c.text(i * 10 + 5, 0.5, t, c.C.text, 'center'); });
    });
    function update() {
      const u = dot.value; let t = 0, key = 0; marks = [];
      inp.value.toUpperCase().split('').filter((x) => MORSE[x]).forEach((ch, li) => { if (li) t += 3 * u; MORSE[ch].split('').forEach((e, i) => { if (i) t += u; const d = e === '.' ? u : 3 * u; marks.push([t, t + d]); t += d; key += d; }); });
      total = t; ro.set('k', key.toFixed(2) + ' s'); ro.set('t', t.toFixed(2) + ' s'); ro.set('p', Math.round(key * 1350).toLocaleString()); cv.render();
    }
    function play(hz) {
      ac && ac.close(); const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      ac = new A(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hz; g.gain.value = 0; o.connect(g).connect(ac.destination);
      const t0 = ac.currentTime + 0.05; marks.forEach(([a, b]) => { g.gain.setTargetAtTime(0.15, t0 + a, 0.004); g.gain.setTargetAtTime(0, t0 + b, 0.004); }); o.start(); o.stop(t0 + total + 0.1);
    }
    body.append(cv.el.parentNode, ro.wrap, h('div', { class: 'dg-controls' }, h('label', { class: 'field' }, 'Identifier (letters)', inp), dot.wrap), h('div', { class: 'dg-buttons' }, tone(1350), tone(1020)), h('div', { style: 'margin-top:14px' }, seq.el.parentNode));
    update(); seq.render(); return () => { cv.destroy(); seq.destroy(); ac && ac.state !== 'closed' && ac.close(); };
  };
})();
