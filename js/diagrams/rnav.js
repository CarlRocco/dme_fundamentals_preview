/* Module 7 diagrams: DME/DME geometry and ILS-DME zero-range offset. */
(function () {
  const { h, s, frame, slider, readouts, draggable, planeShape, clamp, deg } = DME.util;
  const M = DME.model;

  DME.diagrams.dmeDme = function (el) {
    const body = frame(el, 'DME/DME geometry', 'Drag the aircraft or either station.');
    const W = 640, H = 420, K = 5; // px per NM
    const P = { a: [310, 130], d1: [170, 310], d2: [470, 310] };
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'dg-svg', role: 'img', 'aria-label': 'Aircraft position from two DME ranges' });
    svg.append(s('rect', { x: 0, y: 0, width: W, height: H, class: 's-grass' }));
    const arcs = [1, 2].map((i) => s('circle', { fill: 'none', stroke: i === 1 ? 'var(--gnd)' : 'var(--aux)', 'stroke-width': 1.5 }));
    const los = [1, 2].map(() => s('line', { class: 's-dash' }));
    const ell = s('ellipse', { class: 's-fillp' });
    svg.append(...arcs, ...los, ell);
    const node = (k, shape, label) => { const g = s('g', { style: 'cursor:grab' }, shape, s('text', { y: 28, class: 's-text', 'text-anchor': 'middle' }, label)); svg.append(g); draggable(svg, g, (x, y) => { P[k] = [clamp(x, 15, W - 15), clamp(y, 15, H - 35)]; draw(); }, { clickToMove: false }); return g; };
    const tri = () => s('path', { d: 'M0 -11 L11 9 L-11 9 Z', class: 's-handle' });
    const G = { d1: node('d1', tri(), 'DME 1'), d2: node('d2', tri(), 'DME 2'), a: node('a', planeShape(1.2), '') };
    const ro = readouts([['r1', 'Range to DME 1'], ['r2', 'Range to DME 2'], ['an', 'Crossing angle'], ['e', 'Position error, 95%'], ['x', 'Geometry factor 1/sin α']]);
    const banner = h('div', { class: 'status-banner', 'aria-live': 'polite' });
    const x = slider({ label: 'Aircraft east–west', min: 15, max: W - 15, value: P.a[0], format: (v) => ((v - W / 2) / K).toFixed(0) + ' NM', onInput: (v) => { P.a[0] = v; draw(); } });
    const y = slider({ label: 'Aircraft north–south', min: 15, max: H - 35, value: P.a[1], format: (v) => ((H / 2 - v) / K).toFixed(0) + ' NM', onInput: (v) => { P.a[1] = v; draw(); } });
    function draw() {
      Object.keys(G).forEach((k) => G[k].setAttribute('transform', `translate(${P[k]})`));
      x.input.value = P.a[0]; y.input.value = P.a[1];
      x.wrap.querySelector('output').textContent = ((P.a[0] - W / 2) / K).toFixed(0) + ' NM'; y.wrap.querySelector('output').textContent = ((H / 2 - P.a[1]) / K).toFixed(0) + ' NM';
      const u = ['d1', 'd2'].map((k, i) => { const dx = P[k][0] - P.a[0], dy = P[k][1] - P.a[1], r = Math.max(1, Math.hypot(dx, dy)); arcs[i].setAttribute('cx', P[k][0]); arcs[i].setAttribute('cy', P[k][1]); arcs[i].setAttribute('r', r); los[i].setAttribute('x1', P.a[0]); los[i].setAttribute('y1', P.a[1]); los[i].setAttribute('x2', P[k][0]); los[i].setAttribute('y2', P[k][1]); return { x: dx / r, y: dy / r, r: r / K }; });
      const ang = deg(Math.acos(clamp(u[0].x * u[1].x + u[0].y * u[1].y, -1, 1))), e = M.dmeDme(u[0].r, u[1].r, ang);
      ro.set('r1', u[0].r.toFixed(1) + ' NM'); ro.set('r2', u[1].r.toFixed(1) + ' NM'); ro.set('an', ang.toFixed(0) + '°'); ro.set('e', e > 20 ? '> 20 NM' : e.toFixed(2) + ' NM'); ro.set('x', ang > 0.5 && ang < 179.5 ? (1 / Math.sin(ang * Math.PI / 180)).toFixed(2) : '∞');
      const ok = ang >= 30 && ang <= 150;
      banner.className = 'status-banner ' + (ok ? 'ok' : 'bad'); banner.textContent = ok ? 'Usable geometry: crossing angle between 30° and 150°' : 'Poor geometry: crossing angle outside 30° to 150°';
      // 2-sigma ellipse from the covariance, magnified 40×.
      const sg = u.map((q) => 0.05 ** 2 + Math.max(0.085, 0.00125 * q.r) ** 2); let a = 0, b = 0, c = 0;
      u.forEach((q, i) => { a += q.x * q.x / sg[i]; b += q.x * q.y / sg[i]; c += q.y * q.y / sg[i]; });
      const tr = (a + c) / 2, q = Math.hypot((a - c) / 2, b), l1 = Math.max(1e-6, tr - q), l2 = tr + q, th = 0.5 * Math.atan2(2 * b, a - c);
      ell.setAttribute('cx', P.a[0]); ell.setAttribute('cy', P.a[1]); ell.setAttribute('rx', Math.min(900, 2 / Math.sqrt(l1) * K * 40)); ell.setAttribute('ry', 2 / Math.sqrt(l2) * K * 40); ell.setAttribute('transform', `rotate(${deg(th) + 90} ${P.a[0]} ${P.a[1]})`);
    }
    body.append(banner, h('div', { class: 'dg-row' }, h('div', {}, svg), ro.wrap), h('div', { class: 'dg-controls' }, x.wrap, y.wrap), h('p', { class: 'small', style: 'margin:10px 0 0' }, 'Shaded ellipse: 2σ position uncertainty, drawn at 40 times scale. Slant range effects are ignored.'));
    draw();
  };

  DME.diagrams.zeroRange = function (el) {
    const body = frame(el, 'ILS-DME zero-range offset', 'Reduce the reply delay until zero range falls at the threshold.');
    const W = 680, H = 190, x0 = 40, K = 220;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'dg-svg', role: 'img', 'aria-label': 'Runway with DME antenna and zero range circle' });
    const zone = s('circle', { cy: 95, class: 's-crit' }), ant = s('path', { class: 's-handle' }), lab = s('text', { y: 172, class: 's-text', 'text-anchor': 'middle' }, 'DME antenna');
    svg.append(s('rect', { x: 0, y: 0, width: W, height: H, class: 's-grass' }), zone, s('rect', { x: x0, y: 80, width: 1.35 * K, height: 30, class: 's-runway' }), s('line', { x1: x0, y1: 95, x2: x0 + 1.35 * K, y2: 95, class: 's-cl' }), s('text', { x: x0 + 2, y: 70, class: 's-text' }, 'threshold'), ant, lab);
    const d = slider({ label: 'DME antenna distance from threshold', min: 0, max: 1.2, step: 0.01, value: 0.8, format: (v) => v.toFixed(2) + ' NM', onInput: draw });
    const t = slider({ label: 'Reply delay (X mode)', min: 35, max: 50, step: 0.05, value: 50, format: (v) => v.toFixed(2) + ' µs', onInput: draw });
    const ro = readouts([['o', 'Offset from nominal delay'], ['r', 'Zero-range radius'], ['i', 'DME at threshold indicates'], ['n', 'Delay for zero at threshold']], true);
    function draw() {
      const off = 50 - t.value, r = off / M.US_PER_NM, x = x0 + d.value * K, ind = d.value - r;
      ant.setAttribute('d', `M${x} 118 L${x + 10} 138 L${x - 10} 138 Z`); lab.setAttribute('x', clamp(x, 50, W - 50)); zone.setAttribute('cx', x); zone.setAttribute('r', r * K);
      ro.set('o', '−' + off.toFixed(2) + ' µs'); ro.set('r', r.toFixed(2) + ' NM'); ro.set('i', Math.abs(ind) < 0.005 ? '0.00 NM' : ind < 0 ? 'inside ambiguity zone' : ind.toFixed(2) + ' NM'); ro.set('n', (50 - d.value * M.US_PER_NM).toFixed(2) + ' µs');
    }
    body.append(svg, h('div', { style: 'margin-top:10px' }, ro.wrap), h('div', { class: 'dg-controls' }, d.wrap, t.wrap)); draw();
  };
})();
