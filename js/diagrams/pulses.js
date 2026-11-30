/* Module 2 diagrams: pulse shape and spectrum, decoder, channel finder. */
(function () {
  const { h, frame, slider, segmented, readouts, canvas, chart, clamp } = DME.util;
  const M = DME.model;

  DME.diagrams.pulseLab = function (el) {
    const body = frame(el, 'Pulse shape and spectrum lab', 'Sharpen the edges and watch the spectrum spread.');
    let shape = 'g';
    const seg = segmented([{ label: 'Gaussian', value: 'g' }, { label: 'Shaped edges', value: 'e' }], shape, (v) => { shape = v; update(); }, 'Pulse shape');
    const wd = slider({ label: 'Width at 50% amplitude', min: 2.5, max: 4.5, step: 0.05, value: 3.5, format: (v) => v.toFixed(2) + ' µs', onInput: update });
    const rs = slider({ label: 'Rise time, 10–90% (shaped edges only)', min: 0.1, max: 1.4, step: 0.05, value: 0.5, format: (v) => v.toFixed(2) + ' µs', onInput: () => { shape = 'e'; seg.set('e'); update(); } });
    const pw = slider({ label: 'Peak EIRP', min: 20, max: 36, step: 0.5, value: 36, format: (v) => `${v} dBW (${Math.round(10 ** (v / 10))} W)`, onInput: update });
    const ro = readouts([['w', 'Width (3.5 ± 0.5 µs)'], ['r', 'Rise time (≤ 3 µs)'], ['b8', 'EIRP at ±0.8 MHz (≤ 200 mW)'], ['b2', 'EIRP at ±2 MHz (≤ 2 mW)']]);
    const banner = h('div', { class: 'status-banner ok', 'aria-live': 'polite' });
    const env = (t) => (shape === 'g' ? M.gaussian(t, wd.value) : M.edged(t, wd.value, rs.value));
    const time = canvas(h('div'), 190, (ctx, w, hh) => {
      const c = chart(ctx, w, hh, { x: [-6, 6], y: [0, 1.15], xticks: [-6, -4, -2, 0, 2, 4, 6], yticks: [0, 0.1, 0.5, 0.9], xlabel: 'time (µs)', ylabel: 'amplitude' });
      c.fn(env, c.C.pulse, 2.5); c.line([[-wd.value / 2, 0.5], [wd.value / 2, 0.5]], c.C.primary, 2); c.text(0, 0.57, `${wd.value.toFixed(2)} µs`, c.C.primary, 'center');
    });
    const spec = canvas(h('div'), 200, (ctx, w, hh) => {
      const c = chart(ctx, w, hh, { x: [-3, 3], y: [-80, 5], xticks: [-3, -2, -0.8, 0, 0.8, 2, 3], yticks: [-80, -60, -40, -20, 0], xlabel: 'offset from channel frequency (MHz)', ylabel: 'dB' });
      [-2, -0.8, 0.8, 2].forEach((f) => c.band(f - 0.25, f + 0.25, c.C.gnds));
      const p0 = M.ft(env, 0); c.fn((f) => 20 * Math.log10(Math.max(1e-6, Math.abs(M.ft(env, f, 8, 240)) / p0)), c.C.pulse, 2, [], 360);
    });
    function update() {
      
      // Average power in band during the pulse, measured between the 5 % points (Annex 10 note).
      let t5 = 0; while (env(t5) > 0.05) t5 += 0.01;
      const mw = (f) => 1000 * 10 ** (pw.value / 10) * M.bandEnergy(env, f) / (2 * t5);
      const show = (v) => (v >= 1 ? v.toFixed(1) : v >= 0.001 ? v.toFixed(4) : '< 0.001') + ' mW';
      const rise = shape === 'g' ? 1.687 * wd.value / 2.35482 : rs.value;
      const b8 = mw(0.8), b2 = mw(2);
      ro.set('w', wd.value.toFixed(2) + ' µs'); ro.set('r', rise.toFixed(2) + ' µs'); ro.set('b8', show(b8)); ro.set('b2', show(b2));
      const bad = []; if (Math.abs(wd.value - 3.5) > 0.5001) bad.push('width'); if (rise > 3) bad.push('rise time'); if (b8 > 200) bad.push('±0.8 MHz spectrum'); if (b2 > 2) bad.push('±2 MHz spectrum');
      banner.className = 'status-banner ' + (bad.length ? 'bad' : 'ok'); banner.textContent = bad.length ? 'Outside limits: ' + bad.join(', ') : 'Within all four limits shown';
      time.render(); spec.render();
    }
    body.append(banner, h('div', { class: 'dg-row' }, h('div', {}, time.el.parentNode, spec.el.parentNode), h('div', {}, ro.wrap, h('p', { class: 'small', style: 'margin-top:8px' }, 'Shaded bands are the 0.5 MHz measurement bands. Ideal linear transmitter assumed.'))),
      h('div', { class: 'dg-buttons' }, seg.wrap), h('div', { class: 'dg-controls' }, wd.wrap, rs.wrap, pw.wrap));
    update();
    return () => { time.destroy(); spec.destroy(); };
  };

  DME.diagrams.decoder = function (el) {
    const body = frame(el, 'Pulse-pair decoder', 'Change the received spacing and see whether the transponder answers.');
    let mode = 'X';
    const sp = slider({ label: 'Received pulse spacing', min: 6, max: 42, step: 0.25, value: 12, format: (v) => v.toFixed(2) + ' µs', onInput: update });
    const seg = segmented([{ label: 'X channel (12 µs)', value: 'X' }, { label: 'Y channel (36 µs)', value: 'Y' }], mode, (v) => { mode = v; update(); }, 'Channel mode');
    const single = h('input', { type: 'checkbox' }); single.addEventListener('change', update);
    const banner = h('div', { class: 'status-banner ok', 'aria-live': 'polite' });
    const cv = canvas(h('div'), 170, (ctx, w, hh) => {
      const c = chart(ctx, w, hh, { x: [-6, 50], y: [0, 1.25], xticks: [0, 12, 24, 36, 48], xlabel: 'time after first pulse (µs)', pad: { l: 14 } });
      const n = M.MODES[mode].interrogation;
      c.band(n - 2, n + 2, c.C.airs); c.band(n - 1, n + 1, c.C.gnds); c.text(n, 1.17, 'decoder window', c.C.muted, 'center');
      c.fn((t) => Math.max(M.gaussian(t), single.checked ? 0 : M.gaussian(t - sp.value)), c.C.air, 2.4);
    });
    function update() {
      const d = Math.abs(sp.value - M.MODES[mode].interrogation);
      const [cls, t] = single.checked ? ['bad', 'REJECTED: a single pulse is never a valid interrogation'] : d <= 1 ? ['ok', 'ACCEPTED: reply triggered (within 1 µs, sensitivity loss no more than 1 dB)'] : d >= 2 ? ['bad', `REJECTED: spacing is ${d.toFixed(2)} µs from nominal (2 µs or more must be rejected)`] : ['warn', 'UNSPECIFIED ZONE: between 1 and 2 µs from nominal, equipment may or may not reply'];
      banner.className = 'status-banner ' + cls; banner.textContent = t; cv.render();
    }
    body.append(banner, cv.el.parentNode, h('div', { class: 'dg-controls' }, sp.wrap), h('div', { class: 'dg-buttons' }, seg.wrap, h('label', { class: 'small' }, single, ' Remove the second pulse')));
    update(); return () => cv.destroy();
  };

  DME.diagrams.channelFinder = function (el) {
    const body = frame(el, 'Channel finder', 'Choose a channel, or tune a VHF frequency.');
    let mode = 'X';
    const n = slider({ label: 'Channel number', min: 1, max: 126, value: 18, onInput: update });
    const seg = segmented([{ label: 'X', value: 'X' }, { label: 'Y', value: 'Y' }], mode, (v) => { mode = v; update(); }, 'Mode');
    const vhf = h('input', { type: 'number', min: 108, max: 117.95, step: 0.05, placeholder: '110.30', inputmode: 'decimal' });
    const msg = h('span', { class: 'small', 'aria-live': 'polite' });
    const go = () => { const r = M.fromVhf(parseFloat(vhf.value)); if (!r) { msg.textContent = 'Enter 108.00 to 117.95 MHz in 0.05 MHz steps.'; return; } mode = r.mode; seg.set(mode); n.set(r.n); msg.textContent = `${parseFloat(vhf.value).toFixed(2)} MHz pairs with ${r.n}${r.mode}.`; };
    vhf.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    const ro = readouts([['ch', 'Channel'], ['i', 'Interrogation'], ['r', 'Reply'], ['s', 'Pulse spacing, interrogation / reply'], ['v', 'Paired VHF frequency']]);
    const cv = canvas(h('div'), 150, (ctx, w, hh) => {
      const c = chart(ctx, w, hh, { x: [955, 1220], y: [0, 3], xticks: [962, 1025, 1088, 1150, 1213], xlabel: 'MHz', pad: { l: 14 } });
      const box = (a, b, y, col, t) => { c.clip(() => { ctx.fillStyle = col; ctx.fillRect(c.X(a), c.Y(y + 0.7), c.X(b) - c.X(a), c.Y(y) - c.Y(y + 0.7)); }); c.text((a + b) / 2, y + 0.35, t, c.C.text, 'center'); };
      box(1025, 1150, 1.9, c.C.airs, 'interrogations 1025–1150'); box(962, 1024, 0.4, c.C.gnds, '1–63X'); box(1025, 1087, 0.4, c.C.gnds, '64–126Y'); box(1088, 1150, 0.4, c.C.gnds, '1–63Y'); box(1151, 1213, 0.4, c.C.gnds, '64–126X');
      const k = M.channel(n.value, mode); c.vline(k.interrogation, c.C.air, [], '', 3); c.vline(k.reply, c.C.gnd, [], '', 3);
    });
    function update() {
      const k = M.channel(n.value, mode), m = M.MODES[mode];
      ro.set('ch', n.value + mode); ro.set('i', k.interrogation + ' MHz'); ro.set('r', `${k.reply} MHz (${k.reply > k.interrogation ? '+' : '−'}63)`); ro.set('s', `${m.interrogation} / ${m.reply} µs`);
      ro.set('v', k.vhf ? `${k.vhf.toFixed(2)} MHz (${k.use})` : 'none'); cv.render();
    }
    body.append(cv.el.parentNode, h('div', { class: 'legend' }, h('span', {}, h('i', { style: 'background:var(--air)' }), 'interrogation'), h('span', {}, h('i', { style: 'background:var(--gnd)' }), 'reply')), ro.wrap,
      h('div', { class: 'dg-controls' }, n.wrap, h('div', {}, seg.wrap), h('label', { class: 'field' }, 'VHF frequency (MHz)', vhf), h('div', {}, h('button', { class: 'btn btn-sm', type: 'button', onclick: go }, 'Find channel'))), msg);
    update(); return () => cv.destroy();
  };
})();
