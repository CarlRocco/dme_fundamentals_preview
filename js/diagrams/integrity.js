/* Module 6 diagrams: error budget and executive monitor. */
(function () {
  const { h, frame, slider, segmented, readouts, canvas, chart } = DME.util;
  const M = DME.model;

  DME.diagrams.errorBudget = function (el) {
    const body = frame(el, 'System error budget', 'See which contributor dominates as range grows.');
    const r = slider({ label: 'Slant range', min: 1, max: 200, value: 50, format: (v) => v + ' NM', onInput: update });
    const g = slider({ label: 'Ground and propagation contribution (95%)', min: 20, max: 340, step: 5, value: 185, format: (v) => v + ' m', onInput: update });
    const ro = readouts([['g', 'Ground and propagation'], ['a', 'Interrogator allowance'], ['t', 'Root-sum-square total'], ['s', 'Simple sum']]);
    const cv = canvas(h('div'), 230, (ctx, w, hh) => {
      const c = chart(ctx, w, hh, { x: [1, 200], y: [0, 0.8], xticks: [1, 50, 100, 150, 200], yticks: [0, 0.1, 0.2, 0.4, 0.6, 0.8], xlabel: 'slant range (NM)', ylabel: 'error, 95% (NM)' });
      c.hline(g.value / M.NM, c.C.gnd, [5, 4]); c.fn(M.interrogatorLimit, c.C.air, 2); c.fn((x) => M.systemError(x, g.value / M.NM), c.C.primary, 2.6); c.vline(r.value, c.C.muted, [3, 3]);
    });
    function update() { const x = g.value / M.NM, a = M.interrogatorLimit(r.value), f = (v) => `${v.toFixed(3)} NM (${Math.round(v * M.NM)} m)`; ro.set('g', f(x)); ro.set('a', f(a)); ro.set('t', f(Math.hypot(x, a))); ro.set('s', f(x + a)); cv.render(); }
    body.append(cv.el.parentNode, h('div', { class: 'legend' }, h('span', {}, h('i', { style: 'background:var(--gnd)' }), 'ground and propagation'), h('span', {}, h('i', { style: 'background:var(--air)' }), 'interrogator'), h('span', {}, h('i', { style: 'background:var(--primary)' }), 'RSS total')), h('div', { class: 'dg-controls' }, r.wrap, g.wrap), h('div', { style: 'margin-top:12px' }, ro.wrap));
    update(); return () => cv.destroy();
  };

  DME.diagrams.monitorSim = function (el) {
    const body = frame(el, 'Monitor simulator', 'Inject a fault and watch the monitor decide.');
    let use = 'land', where = 'tx', active = 1, down = false, timer = 0, time = 0, last = '';
    const WAIT = 4;
    const log = h('ol', { class: 'small', reversed: true, style: 'margin:0;padding-left:24px;max-height:170px;overflow:auto' });
    const banner = h('div', { class: 'status-banner ok', role: 'status' });
    const add = (t) => { log.prepend(h('li', {}, `[${time.toFixed(1)} s] ${t}`)); while (log.children.length > 40) log.lastChild.remove(); };
    const mk = (label, min, max, step, unit) => slider({ label, min, max, step, value: 0, format: (v) => (v > 0 ? '+' : '') + v + unit });
    const f = { delay: mk('Reply delay error', -2, 2, 0.05, ' µs'), spacing: mk('Reply spacing error', -2, 2, 0.05, ' µs'), power: mk('Power change', -10, 0, 0.5, ' dB'), sens: mk('Sensitivity change', -12, 0, 0.5, ' dB') };
    const ro = readouts([['delay', 'Reply delay'], ['spacing', 'Pulse spacing'], ['power', 'Transmit power'], ['sens', 'Receiver sensitivity'], ['tx', 'On air'], ['rng', 'Range error seen by pilot']]);
    const useS = segmented([{ label: 'With landing aid', value: 'land' }, { label: 'En route', value: 'enr' }], use, (v) => { use = v; add(v === 'land' ? 'Delay limit 0.5 µs' : 'Delay limit 1 µs'); }, 'Facility use');
    const whereS = segmented([{ label: 'Fault in TX 1 only', value: 'tx' }, { label: 'Fault in common path', value: 'both' }], where, (v) => { where = v; }, 'Fault location');
    const reset = h('button', { class: 'btn btn-sm', type: 'button', onclick: () => { Object.values(f).forEach((x) => x.set(0)); active = 1; down = false; timer = 0; last = ''; add('Technician restore: faults cleared, TX 1 on air'); } }, 'Restore service');
    function tick() {
      time += 0.1;
      const on = !down && (where === 'both' || active === 1), v = Object.fromEntries(Object.keys(f).map((k) => [k, on ? f[k].value : 0]));
      const dl = use === 'land' ? 0.5 : 1;
      const exec = [], warn = [];
      if (Math.abs(v.delay) >= dl) exec.push('reply delay'); if (Math.abs(v.spacing) >= 1) exec.push('pulse spacing');
      if (v.power <= -3) warn.push('power'); if (v.sens <= -6) warn.push('sensitivity');
      const key = exec.join() + '|' + warn.join();
      if (!down && key !== last) { if (exec.length) add(`EXECUTIVE alarm on TX ${active}: ${exec.join(', ')}`); if (warn.length) add(`Indication to control point: ${warn.join(', ')}`); if (!exec.length && !warn.length && last && last !== '|') add('Parameters back within limits'); last = key; }
      if (!down && exec.length) { timer += 0.1; if (timer >= WAIT) { timer = 0; if (active === 1) { active = 2; add('TX 1 switched off, standby TX 2 placed in operation'); } else { down = true; add('Standby also in alarm: station shut down'); } } } else timer = 0;
      banner.className = 'status-banner ' + (down ? 'bad' : exec.length || warn.length ? 'warn' : 'ok');
      const msg = down ? 'SHUTDOWN: no replies, ident or squitter. Aircraft lose range.' : exec.length ? `EXECUTIVE ALARM on TX ${active}: ${Math.max(0, WAIT - timer).toFixed(1)} s to ${active === 1 ? 'transfer' : 'shutdown'}` : warn.length ? `INDICATION: ${warn.join(', ')} degraded, station stays on air` : `NORMAL: TX ${active} on air`;
      if (banner.textContent !== msg) banner.textContent = msg;
      const n = (x, u, l) => down ? 'off' : `${x.toFixed(2)} ${u} (limit ${l})`;
      ro.set('delay', n(v.delay, 'µs', '±' + dl)); ro.set('spacing', n(v.spacing, 'µs', '±1')); ro.set('power', n(v.power, 'dB', '−3')); ro.set('sens', n(v.sens, 'dB', '−6')); ro.set('tx', down ? 'none' : 'TX ' + active); ro.set('rng', down ? 'no range' : Math.round(v.delay * M.C / 2) + ' m');
    }
    ro.wrap.removeAttribute('aria-live'); banner.removeAttribute('role');
    const iv = setInterval(tick, 100);
    body.append(banner, ro.wrap, h('div', { class: 'dg-controls' }, Object.values(f).map((x) => x.wrap)), h('div', { class: 'dg-buttons' }, useS.wrap, whereS.wrap, reset), h('div', { style: 'margin-top:12px', 'aria-live': 'polite' }, h('strong', { class: 'small' }, 'Event log'), log), h('p', { class: 'small', style: 'margin:10px 0 0' }, `Uses a ${WAIT} s persistence time for demonstration. Annex 10 allows up to 10 s.`));
    add('Monitor running, TX 1 on air'); tick(); return () => clearInterval(iv);
  };
})();
