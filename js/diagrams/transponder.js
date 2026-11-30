/* Module 4 diagrams: transponder block diagram and loading. */
(function () {
  const { h, s, frame, slider, readouts, canvas, chart } = DME.util;
  const M = DME.model;
  const B = [
    ['ant', 'Antenna', 20, 90, 'Vertically polarized and usually omnidirectional in azimuth. A vertical stack of elements shapes the elevation pattern. One antenna serves both transmit and receive.'],
    ['dup', 'Duplexer', 150, 90, 'A circulator or diplexer and preselector filter that let receiver and transmitter share the antenna. Receive and transmit frequencies are 63 MHz apart.'],
    ['rx', 'Receiver', 280, 25, 'Amplifies and detects interrogations. It measures each pulse at its own half-amplitude point so arrival time does not depend on signal strength.'],
    ['dec', 'Decoder', 410, 25, 'Passes only pulse pairs with the spacing of the assigned mode. Single pulses and wrong-mode pairs are rejected.'],
    ['dt', 'Dead time', 540, 25, 'After each valid decode the transponder ignores further interrogations, normally for no more than 60 µs, so that it does not answer echoes.'],
    ['dly', 'Delay', 540, 90, 'Adds the remainder of the 50 µs reply delay (X and Y, second pulse to second pulse), compensating for internal circuit delays.'],
    ['pri', 'Priority / squitter', 410, 155, 'Chooses what goes out: ident pairs take priority while the key is down, then replies, then random squitter to hold the minimum rate.'],
    ['enc', 'Encoder / shaper', 280, 155, 'Builds each reply as a pair with the correct spacing, and shapes the pulses to control the spectrum.'],
    ['tx', 'Transmitter', 150, 155, 'Power amplifier. Typical classes are 100 W for terminal use and 1 kW for en route use. The two pulses of a pair must match within 1 dB.'],
    ['mon', 'Monitor', 20, 220, 'Independently interrogates the transponder, samples the radiated reply, and measures delay, spacing, power, efficiency and rate. It transfers or shuts down the transponder on an executive alarm.'],
    ['rms', 'Control / RMM', 280, 220, 'Local and remote control, alarm reporting, parameter readings and logs.'],
  ];
  const L = [['ant', 'dup'], ['dup', 'rx'], ['rx', 'dec'], ['dec', 'dt'], ['dt', 'dly'], ['dly', 'pri'], ['pri', 'enc'], ['enc', 'tx'], ['tx', 'dup'], ['mon', 'ant'], ['mon', 'rms']];
  DME.diagrams.txBlocks = function (el) {
    const body = frame(el, 'Inside the transponder', 'Select a block.');
    const svg = s('svg', { viewBox: '0 0 665 275', class: 'dg-svg' });
    const at = Object.fromEntries(B.map((b) => [b[0], b]));
    const id = 'arr' + Math.random().toString(36).slice(2, 7);
    svg.append(s('defs', {}, s('marker', { id, viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 7, markerHeight: 7, orient: 'auto' }, s('path', { d: 'M0 0L8 4L0 8Z', fill: 'var(--muted)' }))));
    const edge = (a, b) => { const c = [a[2] + 52, a[3] + 20], d = [b[2] + 52, b[3] + 20], k = Math.min(Math.abs(d[0] - c[0]) ? 54 / Math.abs(d[0] - c[0]) : 9, Math.abs(d[1] - c[1]) ? 22 / Math.abs(d[1] - c[1]) : 9), v = [d[0] - c[0], d[1] - c[1]]; return { x1: c[0] + v[0] * k, y1: c[1] + v[1] * k, x2: d[0] - v[0] * k, y2: d[1] - v[1] * k }; };
    L.forEach(([a, b]) => svg.append(s('line', { ...edge(at[a], at[b]), class: 's-line', 'marker-end': `url(#${id})`, 'stroke-dasharray': a === 'mon' ? '4 3' : null })));
    const info = h('div', { class: 'info-panel', 'aria-live': 'polite' }), gs = [];
    B.forEach((b) => {
      const pick = () => { gs.forEach((g) => g.classList.remove('sel')); g.classList.add('sel'); info.innerHTML = `<h5>${b[1]}</h5><p>${b[4]}</p>`; };
      const g = s('g', { class: 's-hot', tabindex: 0, role: 'button', 'aria-label': b[1], onclick: pick, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } } }, s('rect', { x: b[2], y: b[3], width: 104, height: 40, rx: 6, class: 's-box' }), s('text', { x: b[2] + 52, y: b[3] + 20, class: 's-txt-c' }, b[1]));
      gs.push(g); svg.append(g); if (b[0] === 'rx') pick();
    });
    body.append(svg, h('div', { style: 'margin-top:12px' }, info));
  };

  DME.diagrams.loadSim = function (el) {
    const body = frame(el, 'Loading and reply efficiency', 'Add traffic and watch efficiency fall, squitter drop out, and limiting begin.');
    const ac = slider({ label: 'Aircraft', min: 0, max: 250, value: 60, onInput: update });
    const se = slider({ label: 'Share in search', min: 0, max: 30, value: 4, format: (v) => v + '%', onInput: update });
    const dt = slider({ label: 'Dead time', min: 50, max: 150, step: 5, value: 60, format: (v) => v + ' µs', onInput: update });
    const ro = readouts([['i', 'Interrogations'], ['e', 'Reply efficiency'], ['r', 'Replies'], ['q', 'Squitter'], ['t', 'Transmitted total']]);
    const banner = h('div', { class: 'status-banner', 'aria-live': 'polite' });
    const get = (n) => M.load({ aircraft: n, searchPct: se.value, dead: dt.value });
    const cv = canvas(h('div'), 250, (ctx, w, hh) => {
      const c = chart(ctx, w, hh, { x: [0, 250], y: [0, 3000], xticks: [0, 50, 100, 150, 200, 250], yticks: [0, 700, 1500, 2700], xlabel: 'aircraft using the station', ylabel: 'pulse pairs per second' });
      c.hline(2700, c.C.danger, [4, 4]); c.hline(700, c.C.muted, [4, 4], 'minimum rate');
      c.fn((n) => get(n).replies, c.C.gnd, 2.4); c.fn((n) => get(n).replies + get(n).squitter, c.C.pulse, 1.8, [6, 4]); c.vline(ac.value, c.C.primary, [3, 3]);
    });
    function update() {
      const r = get(ac.value), f = (x) => Math.round(x).toLocaleString() + ' /s';
      ro.set('i', f(r.interrogations)); ro.set('e', (100 * r.efficiency).toFixed(1) + '%'); ro.set('r', f(r.replies)); ro.set('q', f(r.squitter)); ro.set('t', f(r.replies + r.squitter));
      const b = r.efficiency < 0.7 ? ['bad', 'Below 70% reply efficiency for the total traffic'] : r.limited ? ['warn', 'Load limiting: sensitivity reduced, so the weakest interrogations go unanswered'] : r.squitter > 0 ? ['ok', 'Light load: squitter fills the rate up to 700 pp/s'] : ['ok', 'Normal load: replies alone hold the rate, no squitter needed'];
      banner.className = 'status-banner ' + b[0]; banner.textContent = b[1]; cv.render();
    }
    body.append(banner, h('div', { class: 'dg-row' }, h('div', {}, cv.el.parentNode, h('div', { class: 'legend' }, h('span', {}, h('i', { style: 'background:var(--gnd)' }), 'replies'), h('span', {}, h('i', { style: 'background:var(--pulse)' }), 'replies + squitter'), h('span', {}, h('i', { style: 'background:var(--danger)' }), '2700 pp/s limit'))), ro.wrap), h('div', { class: 'dg-controls' }, ac.wrap, se.wrap, dt.wrap),
      h('p', { class: 'small', style: 'margin:10px 0 0' }, 'Teaching model: random arrivals, 25 pp/s in track, 150 pp/s in search, 2700 pp/s limit. Monitor and noise triggers are not included.'));
    update(); return () => cv.destroy();
  };
})();
