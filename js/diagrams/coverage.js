/* Module 5 diagrams: link budget, vertical lobing, echoes, service volumes. */
(function () {
  const { h, frame, slider, segmented, readouts, canvas, chart } = DME.util;
  const M = DME.model;
  const ft = (v) => v.toLocaleString() + ' ft';

  DME.diagrams.linkBudget = function (el) {
    const body = frame(el, 'Reply link budget', 'Compare power density with the required level and the radio horizon.');
    const p = slider({ label: 'Transmitter peak power', min: 50, max: 1500, step: 10, value: 1000, format: (v) => v + ' W', onInput: update });
    const g = slider({ label: 'Antenna gain less cable loss', min: 0, max: 12, step: 0.5, value: 6, format: (v) => v + ' dB', onInput: update });
    const a = slider({ label: 'Aircraft height', min: 500, max: 45000, step: 500, value: 18000, format: ft, onInput: update });
    const k = slider({ label: 'DME antenna height', min: 10, max: 150, step: 5, value: 30, format: ft, onInput: update });
    const ro = readouts([['e', 'EIRP'], ['h', 'Radio horizon'], ['r89', 'Free-space range to −89'], ['d', 'Density at 100 NM'], ['lim', 'Coverage limited by']]);
    const eirp = () => 10 * Math.log10(p.value) + g.value;
    const reach = () => Math.sqrt(10 ** ((eirp() + 89) / 10) / (4 * Math.PI)) / M.NM;
    const cv = canvas(h('div'), 250, (ctx, w, hh) => {
      const c = chart(ctx, w, hh, { x: [1, 220], y: [-100, -50], xticks: [1, 40, 80, 120, 160, 200], yticks: [-100, -89, -83, -70, -60, -50], xlabel: 'slant range (NM)', ylabel: 'dBW/m²' });
      const hz = M.horizon(k.value, a.value); c.band(hz, 220, c.C.dangers); c.vline(hz, c.C.danger, [4, 4]); c.text(Math.min(hz + 2, 160), -53, 'below horizon', c.C.danger);
      c.hline(-89, c.C.warn, [5, 4]); c.hline(-83, c.C.success, [5, 4]); c.fn((r) => M.density(eirp(), r), c.C.gnd, 2.5);
    });
    function update() {
      const hz = M.horizon(k.value, a.value), r = reach();
      ro.set('e', eirp().toFixed(1) + ' dBW'); ro.set('h', hz.toFixed(0) + ' NM'); ro.set('r89', r.toFixed(0) + ' NM'); ro.set('d', M.density(eirp(), 100).toFixed(1) + ' dBW/m²'); ro.set('lim', hz < r ? 'radio horizon' : 'signal level'); cv.render();
    }
    body.append(h('div', { class: 'dg-row' }, h('div', {}, cv.el.parentNode, h('div', { class: 'legend' }, h('span', {}, h('i', { style: 'background:var(--gnd)' }), 'free-space density'), h('span', {}, h('i', { style: 'background:var(--success)' }), '−83 recommended'), h('span', {}, h('i', { style: 'background:var(--warn)' }), '−89 minimum'))), ro.wrap), h('div', { class: 'dg-controls' }, p.wrap, g.wrap, a.wrap, k.wrap));
    update(); return () => cv.destroy();
  };

  DME.diagrams.lobing = function (el) {
    const body = frame(el, 'Vertical lobing', 'Raise the antenna and count the nulls.');
    const k = slider({ label: 'Antenna height above reflecting surface', min: 5, max: 100, value: 30, format: ft, onInput: update });
    const f = slider({ label: 'Frequency', min: 962, max: 1213, value: 1088, format: (v) => v + ' MHz', onInput: update });
    const r = slider({ label: 'Reflection strength', min: 0, max: 1, step: 0.05, value: 0.6, format: (v) => v.toFixed(2), onInput: update });
    const ro = readouts([['l', 'Wavelength'], ['n1', 'First lobe peak'], ['n2', 'First null'], ['c', 'Nulls below 10°'], ['d', 'Null depth']]);
    const cv = canvas(h('div'), 250, (ctx, w, hh) => {
      const c = chart(ctx, w, hh, { x: [0, 10], y: [-30, 8], xticks: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], xfmt: (t) => t + '°', yticks: [-30, -20, -10, 0, 6], xlabel: 'elevation angle', ylabel: 'dB relative to free space' });
      c.fn((e) => 20 * Math.log10(Math.max(1e-4, M.lobing(e, k.value, f.value, r.value))), c.C.gnd, 2, [], 1200);
      c.vline(M.nullAngles(k.value, f.value, 89)[0], c.C.danger, [4, 4], 'first null');
    });
    function update() {
      const lam = M.wavelengthFt(f.value), n = M.nullAngles(k.value, f.value, 10);
      ro.set('l', (lam * 12).toFixed(1) + ' in'); ro.set('n1', (Math.asin(lam / (4 * k.value)) * 180 / Math.PI).toFixed(2) + '°'); ro.set('n2', (Math.asin(lam / (2 * k.value)) * 180 / Math.PI).toFixed(2) + '°'); ro.set('c', n.length);
      ro.set('d', r.value >= 0.995 ? 'complete' : (20 * Math.log10(1 - r.value)).toFixed(1) + ' dB'); cv.render();
    }
    body.append(h('div', { class: 'dg-row' }, h('div', {}, cv.el.parentNode), ro.wrap), h('div', { class: 'dg-controls' }, k.wrap, f.wrap, r.wrap), h('p', { class: 'small', style: 'margin:10px 0 0' }, 'Flat ground, constant reflection coefficient, and an antenna with no elevation pattern of its own. Real antennas reduce radiation toward the ground, which fills the nulls.'));
    update(); return () => cv.destroy();
  };

  DME.diagrams.echoLab = function (el) {
    const body = frame(el, 'Echo lab', 'Add a reflected copy and measure the half-amplitude timing error.');
    const d = slider({ label: 'Extra path delay', min: 0, max: 20, step: 0.1, value: 1, format: (v) => `${v.toFixed(1)} µs (${Math.round(v * 983.57).toLocaleString()} ft)`, onInput: update });
    const a = slider({ label: 'Echo amplitude relative to direct', min: 0, max: 0.9, step: 0.01, value: 0.5, format: (v) => v.toFixed(2), onInput: update });
    const p = slider({ label: 'Echo RF phase', min: 0, max: 360, step: 5, value: 180, format: (v) => v + '°', onInput: update });
    const ro = readouts([['t', 'Timing error'], ['r', 'Equivalent range error'], ['k', 'Echo type'], ['n', 'What to expect']], false);
    const cv = canvas(h('div'), 240, (ctx, w, hh) => {
      const c = chart(ctx, w, hh, { x: [-6, 30], y: [0, 2], xticks: [0, 6, 12, 18, 24, 30], yticks: [0, 0.5, 1, 1.5], xlabel: 'time (µs), X-mode pair', ylabel: 'amplitude' });
      const pair = (fn) => (t) => Math.max(fn(t), fn(t - 12));
      c.fn(pair((t) => M.gaussian(t)), c.C.muted, 1.5, [4, 3]); c.fn(pair((t) => a.value * M.gaussian(t - d.value)), c.C.warn, 1.5, [4, 3]);
      // Superpose all four components so second-pulse interference is shown honestly.
      const ph = p.value * Math.PI / 180;
      c.fn((t) => { const x = M.gaussian(t) + M.gaussian(t - 12), y = a.value * (M.gaussian(t - d.value) + M.gaussian(t - 12 - d.value)); return Math.hypot(x + y * Math.cos(ph), y * Math.sin(ph)); }, c.C.gnd, 2.5);
    });
    function update() {
      const e = M.echoError(d.value, a.value, p.value), near = Math.abs(d.value - 12) < 2, short = d.value < 6;
      ro.set('t', (e >= 0 ? '+' : '') + e.toFixed(3) + ' µs'); ro.set('r', (e >= 0 ? '+' : '') + Math.round(e * M.C / 2) + ' m');
      ro.set('k', near ? 'Echo near 12 µs spacing' : short ? 'Short-distance' : 'Separated');
      ro.set('n', near ? 'Distorts 2nd pulse' : short ? 'Distorted leading edge' : 'Extra pulses to decode'); cv.render();
    }
    body.append(h('div', { class: 'dg-row' }, h('div', {}, cv.el.parentNode, h('div', { class: 'legend' }, h('span', {}, h('i', { style: 'background:var(--muted)' }), 'direct'), h('span', {}, h('i', { style: 'background:var(--warn)' }), 'echo'), h('span', {}, h('i', { style: 'background:var(--gnd)' }), 'received'))), ro.wrap), h('div', { class: 'dg-controls' }, d.wrap, a.wrap, p.wrap), h('p', { class: 'small', style: 'margin:10px 0 0' }, 'Error is for the first pulse on one path (interrogation or reply), threshold at half of its first peak.'));
    update(); return () => cv.destroy();
  };

  DME.diagrams.serviceVolume = function (el) {
    const body = frame(el, 'Standard service volumes', 'Compare the legacy classes with DME Low and DME High.');
    let v = 'DH';
    const seg = segmented(['T', 'L', 'H', 'DL', 'DH'].map((x) => ({ label: x, value: x })), v, (x) => { v = x; update(); }, 'Service volume');
    const note = h('div', { class: 'info-panel', 'aria-live': 'polite' });
    const cv = canvas(h('div'), 260, (ctx, w, hh) => {
      const c = chart(ctx, w, hh, { x: [-140, 140], y: [0, 65000], xticks: [-130, -100, -40, 0, 40, 100, 130], xfmt: (t) => Math.abs(t), yticks: [0, 18000, 45000, 60000], yfmt: (t) => t / 1000 + 'k', xlabel: 'distance (NM)', ylabel: 'ft above transmitter' });
      // Union of the regions, so overlaps are not shaded twice.
      ctx.fillStyle = c.C.primary; ctx.globalAlpha = 0.28;
      const radius = (z) => Math.max(0, ...M.VOLUMES[v].filter((q) => z >= q[0] && z < q[1]).map((q) => (q[2] === 'los' ? Math.min(130, M.horizon(0, z)) : q[2])));
      for (let y = Math.ceil(c.Y(0)); y >= c.Y(65000); y--) { const z = ((c.Y(0) - y + 0.5) / (c.Y(0) - c.Y(65000))) * 65000, r = radius(z); if (r > 0) ctx.fillRect(c.X(-r), y - 1, c.X(r) - c.X(-r), 1); }
      ctx.globalAlpha = 1; c.vline(0, c.C.text, [2, 3]);
    });
    const T = { T: ['Terminal (T)', '1,000 to 12,000 ft ATH, 25 NM.'], L: ['Low (L)', '1,000 to 18,000 ft ATH, 40 NM.'], H: ['High (H)', '1,000 to 14,500 ft ATH, 40 NM; 14,500 to 60,000 ft, 100 NM; 18,000 to 45,000 ft ATH, 130 NM.'], DL: ['DME Low (DL)', 'Line of sight up to 12,900 ft ATH, then 130 NM up to but not including 18,000 ft ATH.'], DH: ['DME High (DH)', 'Line of sight up to 12,900 ft ATH, then 130 NM up to 45,000 ft ATH and 100 NM up to 60,000 ft.'] };
    function update() { note.innerHTML = `<h5>${T[v][0]}</h5><p>${T[v][1]}</p>`; note.style.minHeight = 0; cv.render(); }
    body.append(h('div', { class: 'dg-buttons', style: 'margin:0 0 10px' }, seg.wrap), cv.el.parentNode, note, h('p', { class: 'small', style: 'margin:10px 0 0' }, 'The line-of-sight part is drawn with d = 1.23√h, capped at 130 NM, as an approximation. See the AIM figures for published values.'));
    update(); return () => cv.destroy();
  };
})();
