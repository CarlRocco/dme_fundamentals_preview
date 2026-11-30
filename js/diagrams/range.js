/* Module 1 diagrams: slant range and the round trip. */
(function () {
  const { h, s, frame, slider, segmented, readouts, canvas, chart, draggable, planeSide, clamp, deg } = DME.util;
  const M = DME.model;

  DME.diagrams.slantRange = function (el) {
    const body = frame(el, 'Slant range explorer', 'Drag the aircraft, or use the sliders.');
    const W = 700, H = 330, x0 = 60, y0 = 285, pxNm = 30, pxFt = 240 / 45000;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'dg-svg', role: 'img', 'aria-label': 'Aircraft, DME station and slant range triangle' });
    svg.append(s('rect', { x: 0, y: 0, width: W, height: y0, class: 's-sky' }), s('rect', { x: 0, y: y0, width: W, height: H - y0, class: 's-ground' }), s('line', { x1: 0, y1: y0, x2: W, y2: y0, class: 's-groundline' }));
    for (let i = 0; i <= 20; i += 5) svg.append(s('text', { x: x0 + i * pxNm, y: y0 + 18, class: 's-muted', 'text-anchor': 'middle' }, i + ' NM'));
    for (let a = 10000; a <= 40000; a += 10000) svg.append(s('line', { x1: 0, x2: W, y1: y0 - a * pxFt, y2: y0 - a * pxFt, class: 's-dash', opacity: 0.35 }), s('text', { x: 4, y: y0 - a * pxFt - 4, class: 's-muted' }, a / 1000 + 'k ft'));
    const tri = s('path', { class: 's-dash' }), line = s('line', { x1: x0, y1: y0 - 10, stroke: 'var(--primary)', 'stroke-width': 3 });
    const label = s('text', { class: 's-text', 'font-weight': 700 });
    const plane = s('g', {}, planeSide(1.4));
    svg.append(s('path', { d: `M${x0 - 8} ${y0} L${x0} ${y0 - 14} L${x0 + 8} ${y0} Z`, class: 's-ant' }), tri, line, label, plane, s('text', { x: W - 8, y: 16, class: 's-muted', 'text-anchor': 'end' }, 'vertical scale exaggerated'));
    const ro = readouts([['sl', 'Slant range (DME reads)'], ['g', 'Ground distance'], ['e', 'Difference'], ['p', 'Difference, % of ground'], ['el', 'Elevation angle']]);
    const g = slider({ label: 'Ground distance', min: 0, max: 20, step: 0.1, value: 8, format: (v) => v.toFixed(1) + ' NM', onInput: draw });
    const a = slider({ label: 'Height above station', min: 0, max: 45000, step: 100, value: 24300, format: (v) => v.toLocaleString() + ' ft', onInput: draw });
    function draw() {
      const x = x0 + g.value * pxNm, y = y0 - a.value * pxFt, d = M.slant(g.value, a.value);
      plane.setAttribute('transform', `translate(${x},${y})`);
      line.setAttribute('x2', x); line.setAttribute('y2', y);
      tri.setAttribute('d', `M${x0} ${y0} L${x} ${y0} L${x} ${y}`);
      label.setAttribute('x', (x0 + x) / 2 + 10); label.setAttribute('y', (y0 + y) / 2 - 8); label.textContent = d.toFixed(2) + ' NM';
      ro.set('sl', d.toFixed(2) + ' NM'); ro.set('g', g.value.toFixed(2) + ' NM'); ro.set('e', (d - g.value).toFixed(2) + ' NM');
      ro.set('p', g.value > 0.05 ? (100 * (d / g.value - 1)).toFixed(1) + '%' : 'n/a');
      ro.set('el', (d ? deg(Math.atan2(a.value / M.FT_PER_NM, g.value)) : 0).toFixed(1) + '°');
    }
    draggable(svg, plane, (x, y) => { g.set(clamp((x - x0) / pxNm, 0, 20)); a.set(clamp((y0 - y) / pxFt, 0, 45000)); });
    body.append(h('div', { class: 'dg-row' }, h('div', {}, svg), ro.wrap), h('div', { class: 'dg-controls' }, g.wrap, a.wrap));
    draw();
  };

  DME.diagrams.roundTrip = function (el) {
    const body = frame(el, 'Round-trip timeline', 'Play the exchange, then check the arithmetic.');
    let mode = 'X', now = Infinity, raf = 0, off = false;
    const sl = slider({ label: 'Slant range', min: 0, max: 40, step: 0.1, value: 10, format: (v) => v.toFixed(1) + ' NM', onInput: () => { stop(); now = Infinity; draw(); } });
    const seg = segmented([{ label: 'X mode', value: 'X' }, { label: 'Y mode', value: 'Y' }], mode, (v) => { mode = v; stop(); now = Infinity; draw(); }, 'Mode');
    const ro = readouts([['t', 'Total, 1st pulse to 1st pulse'], ['d', 'Less reply delay (1st pulse)'], ['tr', 'Two-way travel time'], ['r', 'Computed slant range'], ['bad', 'Reading if delay were ignored']]);
    const play = h('button', { class: 'btn btn-sm btn-primary', type: 'button', onclick: run }, '▶ Play exchange');
    const cv = canvas(h('div'), 250, (ctx, w, hh) => {
      const m = M.MODES[mode], one = sl.value * M.US_PER_NM / 2, end = 2 * one + m.delay1 + m.reply + 20;
      const ticks = []; const st = end > 400 ? 100 : end > 150 ? 50 : 20; for (let t = 0; t <= end; t += st) ticks.push(t);
      const c = chart(ctx, w, hh, { x: [-10, end], y: [-0.2, 4.4], xticks: ticks, xlabel: 'time (µs)', pad: { l: 14, t: 10 } });
      const rows = [['Aircraft transmits', 3.3, 0, m.interrogation, 'air'], ['Station receives', 2.2, one, m.interrogation, 'air'], ['Station replies', 1.1, one + m.delay1, m.reply, 'gnd'], ['Aircraft receives', 0, 2 * one + m.delay1, m.reply, 'gnd']];
      rows.forEach(([name, y, t0, sp, col], i) => {
        c.hline(y, c.C.border, []);
        c.text(i < 2 ? end : -8, y + 0.82, name, c.C.muted, i < 2 ? 'right' : 'left');
        const f = (t) => y + (t <= now ? 0.75 * Math.max(M.gaussian(t - t0), M.gaussian(t - t0 - sp)) : 0);
        c.fn(f, c.C[col], 2, [], 1600);
      });
      if (now < end) c.vline(now, c.C.primary, [2, 3]);
      const e2 = one + m.interrogation;
      if (now >= e2 + m.delay2) { c.line([[e2, 2.15], [e2, 2.05], [e2 + m.delay2, 2.05], [e2 + m.delay2, 1.9]], c.C.primary, 1.5); c.text(e2 + m.delay2 + 5, 2.04, `${m.delay2} µs, 2nd pulse to 2nd`, c.C.primary, 'left'); }
    });
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    function run() {
      stop(); const m = M.MODES[mode], end = sl.value * M.US_PER_NM + m.delay1 + m.reply + 20, t0 = performance.now();
      (function step(t) { if (off) return; now = ((t - t0) / 3500) * end; cv.render(); if (now < end) raf = requestAnimationFrame(step); else now = Infinity; })(t0);
    }
    function draw() {
      const m = M.MODES[mode], tr = sl.value * M.US_PER_NM;
      ro.set('t', (tr + m.delay1).toFixed(1) + ' µs'); ro.set('d', '− ' + m.delay1 + ' µs'); ro.set('tr', tr.toFixed(1) + ' µs');
      ro.set('r', `${tr.toFixed(1)} ÷ 12.36 = ${sl.value.toFixed(1)} NM`); ro.set('bad', ((tr + m.delay1) / M.US_PER_NM).toFixed(1) + ' NM');
      cv.render();
    }
    body.append(h('div', {}, cv.el.parentNode), h('div', { class: 'dg-controls' }, sl.wrap, ro.wrap), h('div', { class: 'dg-buttons' }, play, seg.wrap,
      h('span', { class: 'legend', style: 'margin:0' }, h('span', {}, h('i', { style: 'background:var(--air)' }), 'interrogation'), h('span', {}, h('i', { style: 'background:var(--gnd)' }), 'reply'))));
    draw();
    return () => { off = true; stop(); cv.destroy(); };
  };
})();
