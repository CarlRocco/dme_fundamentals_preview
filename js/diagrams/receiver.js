/* Inside the Transponder (prototype): receiver chain walk-through and log amplifier. */
(function () {
  const { h, s, frame, slider, segmented, readouts, canvas, chart } = DME.util;
  const W = 3.5, K = 4 * Math.LN2;
  const g = (t) => Math.exp(-K * (t / W) ** 2); // Gaussian envelope, 3.5 µs wide at half amplitude
  const T50 = -W / 2; // leading-edge half-amplitude point relative to the pulse peak
  const noise = (t, k = 1) => { const x = Math.sin(t * 91.7 * k + 7.3) * 43758.5453; return x - Math.floor(x) - 0.5; };
  const US_PER_NM = 12.355;

  /* ---------- Receiver chain walk-through ---------- */
  const ST = [
    { id: 'ant', lines: ['Antenna'], x: 10, title: 'Antenna',
      text: 'Everything on the band arrives together: interrogations from every aircraft on this channel, signals on other channels, and noise. Annex 10 levels run from −103 to −35 dBW/m², roughly −95 to −27 dBm into an isotropic antenna. That is a range of about 70 dB.' },
    { id: 'circ', lines: ['Circulator'], x: 120, circle: true, title: 'Circulator',
      text: 'A three-port ferrite device. Energy entering a port leaves only by the next port, so the transmitter feeds the antenna and the antenna feeds the receiver. The kilowatt reply goes out the antenna instead of into the receiver. Isolation is finite, so the receiver is also blanked while the station transmits.' },
    { id: 'pre', lines: ['Preselector'], x: 220, title: 'Preselector',
      text: 'A band-pass filter tuned to the channel\'s interrogation frequency. It removes other channels and the station\'s own reply frequency, 63 MHz away, before they can overload the mixer. Here the other-channel signal is gone.' },
    { id: 'mix', lines: ['Mixer'], x: 335, title: 'Mixer',
      text: 'Mixes the input with a local oscillator. In the design drawn in the TIE briefing, the local oscillator is the transmitter\'s own frequency source. Reply and interrogation frequencies always differ by 63 MHz, so the output is a 63 MHz intermediate frequency (IF) on every channel. The pulse envelope is unchanged.' },
    { id: 'ifd', lines: ['IF amp,', 'log amp,', 'detector'], x: 450, title: 'IF amplifier, log amplifier and detector',
      text: 'The IF amplifier provides most of the gain and selectivity. The log amplifier squeezes the 70 dB input range into a usable output. The detector removes the IF carrier and leaves the pulse envelope, called video. On a log scale the half-voltage point is always 6 dB below the peak, whatever the signal strength.' },
    { id: 'dec', lines: ['Decoder'], x: 565, title: 'Decoder',
      text: 'Checks the spacing between the two pulses; many designs also check width. This X-mode station expects 12 µs. Annex 10 requires pairs within ±1 µs to be accepted and pairs off by 2 µs or more to be rejected. A valid pair produces one decode pulse at the second pulse, which starts the dead-time gate and the reply delay.' },
  ];
  const BW = 95, BY = 50, BH = 56;
  const centerX = (st) => (st.circle ? st.x + 37 : st.x + BW / 2);

  DME.diagrams.rxChain = function (el) {
    const body = frame(el, 'The receiver chain, stage by stage', 'Select a stage or use Next. The plot shows the signal leaving that stage.');
    const svg = s('svg', { viewBox: '0 0 760 190', class: 'dg-svg' });
    const id = 'arr' + Math.random().toString(36).slice(2, 7);
    svg.append(s('defs', {}, s('marker', { id, viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 7, markerHeight: 7, orient: 'auto' }, s('path', { d: 'M0 0L8 4L0 8Z', fill: 'var(--muted)' }))));
    const arrow = (x1, y1, x2, y2) => svg.append(s('line', { x1, y1, x2, y2, class: 's-line', 'marker-end': `url(#${id})` }));
    const cy = BY + BH / 2;
    // signal path arrows
    arrow(10 + BW, cy, 131, cy); arrow(183, cy, 220, cy);
    for (let i = 2; i < ST.length - 1; i++) arrow(ST[i].x + BW, cy, ST[i + 1].x - 2, cy);
    arrow(565 + BW, cy, 752, cy);
    svg.append(s('text', { x: 706, y: cy - 10, class: 's-muted', 'text-anchor': 'middle' }, 'valid decode'));
    svg.append(s('text', { x: 706, y: cy + 18, class: 's-muted', 'text-anchor': 'middle' }, 'to dead time,'), s('text', { x: 706, y: cy + 32, class: 's-muted', 'text-anchor': 'middle' }, 'delay, encoder'));
    // transmitter and local oscillator (context only)
    svg.append(s('rect', { x: 110, y: 140, width: 95, height: 36, rx: 6, class: 's-box', 'stroke-dasharray': '4 3' }), s('text', { x: 157, y: 158, class: 's-txt-c' }, 'Transmitter'));
    arrow(157, 140, 157, cy + 28);
    svg.append(s('rect', { x: 335, y: 138, width: 95, height: 42, rx: 6, class: 's-box', 'stroke-dasharray': '4 3' }), s('text', { x: 382, y: 151, class: 's-txt-c' }, 'Local osc.'), s('text', { x: 382, y: 169, class: 's-muted', 'text-anchor': 'middle' }, '(TX frequency)'));
    arrow(382, 138, 382, BY + BH + 2);
    svg.append(s('text', { x: 57, y: 30, class: 's-muted', 'text-anchor': 'middle' }, 'interrogations in'));

    const info = h('div', { class: 'info-panel', 'aria-live': 'polite' });
    const gs = [];
    let cur = 0;
    ST.forEach((st, i) => {
      const shape = st.circle
        ? [s('circle', { cx: centerX(st), cy, r: 26, class: 's-box' }), s('path', { d: `M${centerX(st) - 11} ${cy - 9} A14 14 0 1 1 ${centerX(st) - 13} ${cy + 6}`, class: 's-line', 'marker-end': `url(#${id})` }), s('text', { x: centerX(st), y: BY - 8, class: 's-txt-c' }, 'Circulator')]
        : [s('rect', { x: st.x, y: BY, width: BW, height: BH, rx: 6, class: 's-box' }), ...st.lines.map((ln, k) => s('text', { x: st.x + BW / 2, y: cy + (k - (st.lines.length - 1) / 2) * 15, class: 's-txt-c' }, ln))];
      const gEl = s('g', { class: 's-hot', tabindex: 0, role: 'button', 'aria-label': st.title, onclick: () => go(i), onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(i); } } }, ...shape);
      if (st.circle) gEl.prepend(s('rect', { x: st.x + 5, y: BY - 22, width: 64, height: BH + 26, fill: 'transparent' }));
      gs.push(gEl); svg.append(gEl);
    });

    let input = 'x';
    const spacing = () => ({ x: 12, off: 14.5, y: 36, single: null })[input];
    const inSel = segmented([{ label: '12 µs (X)', value: 'x' }, { label: '14.5 µs', value: 'off' }, { label: '36 µs (Y)', value: 'y' }, { label: 'Single', value: 'single' }], input, (v) => { input = v; draw(); }, 'Incoming signal');
    const prev = h('button', { type: 'button', class: 'btn btn-sm', onclick: () => go(cur - 1) }, '← Previous');
    const next = h('button', { type: 'button', class: 'btn btn-sm btn-primary', onclick: () => go(cur + 1) }, 'Next stage →');
    const banner = h('div', { class: 'status-banner', 'aria-live': 'polite' });

    const env = (t) => { const S = spacing(); return g(t) + (S ? g(t - S) : 0); };
    const cv = canvas(h('div'), 230, (ctx, w, hh) => {
      const st = ST[cur].id;
      const video = st === 'ifd' || st === 'dec';
      const c = chart(ctx, w, hh, { x: [-8, 48], y: video ? [-0.05, 1.15] : [-1.35, 1.35], xticks: [0, 12, 24, 36, 48], yticks: video ? [0, 0.5, 1] : [-1, 0, 1], xlabel: 'time (µs)', ylabel: video ? 'log video' : 'signal', yfmt: () => '' });
      if (!video) {
        const per = st === 'mix' ? 1.1 : 0.42; // drawn carrier period, not to scale
        if (st === 'ant' || st === 'circ') c.fn((t) => 0.75 * g(t - 24) * Math.sin((2 * Math.PI * t) / 0.3), c.C.muted, 1, [3, 2], 1800);
        c.fn((t) => env(t) * Math.sin((2 * Math.PI * t) / per) + 0.05 * noise(t), c.C.primary, 1.2, [], 1800);
        c.fn((t) => env(t), c.C.text, 1, [4, 3]);
        if (st === 'ant' || st === 'circ') c.text(24, 1.15, 'other channel', c.C.muted, 'center');
        c.text(47, -1.2, st === 'mix' ? '63 MHz IF (carrier not to scale)' : 'RF carrier not to scale', c.C.muted, 'right');
        return;
      }
      const L = (t) => { const a = Math.sqrt(env(t) ** 2 + (0.012 * (0.7 + noise(t))) ** 2); return Math.max(0, (20 * Math.log10(a) + 40) / 40); };
      c.hline((40 - 6) / 40, c.C.warn, [4, 4], '−6 dB = half voltage');
      if (st === 'dec') {
        c.band(11, 13, c.C.gnds);
        c.text(12, 1.1, 'accept 12 ± 1 µs', c.C.gnd, 'center');
      }
      c.fn(L, st === 'dec' ? c.C.muted : c.C.gnd, st === 'dec' ? 1.2 : 2, [], 1200);
      const S = spacing();
      if (st === 'dec' && S && Math.abs(S - 12) <= 1) {
        const t0 = S + T50;
        c.line([[t0 - 0.01, 0], [t0, 0], [t0, 1], [t0 + 0.8, 1], [t0 + 0.8, 0], [48, 0]], c.C.pulse, 2.4);
        c.text(t0 + 1.4, 0.5, 'decode pulse', c.C.pulse, 'left');
      }
    });

    function draw() {
      const st = ST[cur];
      gs.forEach((x, i) => x.classList.toggle('sel', i === cur));
      info.innerHTML = `<h5>${cur + 1} of ${ST.length}: ${st.title}</h5><p>${st.text}</p>`;
      prev.disabled = cur === 0; next.disabled = cur === ST.length - 1;
      const S = spacing();
      let b;
      if (st.id !== 'dec') b = ['ok', S ? `Pulse pair, ${S} µs apart` : 'One pulse, no partner'];
      else if (!S) b = ['bad', 'Rejected: a single pulse is not an interrogation'];
      else if (Math.abs(S - 12) <= 1) b = ['ok', 'Accepted: spacing matches this X-mode station'];
      else b = ['bad', `Rejected: ${S} µs is ${(S - 12).toFixed(1)} µs off the expected 12 µs`];
      banner.className = 'status-banner ' + b[0]; banner.textContent = b[1];
      cv.render();
    }
    function go(i) { cur = Math.max(0, Math.min(ST.length - 1, i)); draw(); }

    body.append(svg, h('div', { class: 'dg-row', style: 'margin-top:12px' }, h('div', {}, banner, cv.el.parentNode), info),
      h('div', { class: 'dg-controls' }, h('div', {}, h('div', { class: 'small', style: 'margin-bottom:4px' }, 'Incoming signal'), inSel.wrap), h('div', { style: 'display:flex;gap:8px;justify-content:flex-end' }, prev, next)));
    draw();
    return () => cv.destroy();
  };

  /* ---------- Linear vs. log amplifier ---------- */
  const level = (nm) => 57 - (32.45 + 20 * Math.log10(1100) + 20 * Math.log10(nm * 1.852)); // dBm
  const FLOOR = -100;

  DME.diagrams.logAmp = function (el) {
    const body = frame(el, 'Linear amplifier vs. log amplifier', 'Move the aircraft between the ramp and the edge of coverage and compare the two outputs.');
    const dist = (v) => 0.1 * Math.pow(2000, v); // 0.1 to 200 NM
    const fmtNM = (d) => (d < 10 ? d.toFixed(1) : Math.round(d)) + ' NM';
    const ds = slider({ label: 'Aircraft distance', min: 0, max: 1, step: 0.001, value: 0.85, format: (v) => fmtNM(dist(v)), onInput: update });
    let gain = 'far';
    const gs = segmented([{ label: 'Gain for far aircraft', value: 'far' }, { label: 'Gain for near aircraft', value: 'near' }], gain, (v) => { gain = v; update(); }, 'Linear amplifier gain');
    const ro = readouts([['p', 'Input level'], ['l', 'Linear output'], ['le', 'Linear timing error'], ['g', 'Log timing error']]);

    const state = () => {
      const P = level(dist(ds.value));
      const ref = gain === 'far' ? -85 : -25; // input level that gives full-scale linear output
      const m = Math.pow(10, (P - ref) / 20);
      const n = Math.pow(10, (FLOOR - ref) / 20);
      return { P, m, n };
    };
    const pair = (t) => g(t) + g(t - 12);
    const plot = (kind) => canvas(h('div'), 190, (ctx, w, hh) => {
      const { P, m, n } = state();
      const c = chart(ctx, w, hh, { x: [-6, 18], y: [-0.05, 1.15], xticks: [0, 6, 12, 18], yticks: [0, 0.5, 1], xlabel: 'time (µs)', yfmt: (v) => (v === 1 ? 'full' : '') });
      c.hline(1, c.C.danger, [2, 3]);
      c.vline(T50, c.C.muted, [2, 3]); c.vline(12 + T50, c.C.muted, [2, 3]);
      if (kind === 'lin') {
        c.fn((t) => Math.min(1, Math.abs(m * pair(t) + 0.6 * n * noise(t, 3))), c.C.primary, 2, [], 900);
        const t = linT50(m, n);
        if (t != null) { c.vline(t, c.C.warn, [], null, 2); c.vline(12 + t, c.C.warn, [], null, 2); }
      } else {
        const L = (t) => { const a = Math.sqrt((Math.pow(10, P / 20) * pair(t)) ** 2 + (Math.pow(10, FLOOR / 20) * (0.7 + noise(t, 3))) ** 2); return Math.max(0, Math.min(1, (20 * Math.log10(a) - FLOOR) / 80)); };
        c.fn(L, c.C.gnd, 2, [], 900);
        const top = (P - FLOOR) / 80;
        if (P - 6 > FLOOR + 6) { c.hline(Math.min(1, top) - 6 / 80, c.C.warn, [4, 4], 'peak − 6 dB'); c.vline(T50, c.C.warn, [], null, 2); c.vline(12 + T50, c.C.warn, [], null, 2); }
      }
    });
    // Measured half-amplitude point of the linear output: 50% of what the amplifier shows as the peak.
    const linT50 = (m, n) => {
      if (m < 4 * n || m < 0.03) return null; // lost in noise or too small to measure
      if (m <= 1) return T50;
      return -(W / 2) * Math.sqrt(Math.log2(2 * m));
    };
    const lin = plot('lin'), lg = plot('log');
    const panel = (title, cv, color) => h('div', {}, h('div', { class: 'small', style: `font-weight:700;color:var(${color});margin-bottom:4px` }, title), cv.el.parentNode);

    function update() {
      const { P, m, n } = state();
      ro.set('p', `${P.toFixed(0)} dBm`);
      ro.set('l', m > 1 ? `clipped, ${(20 * Math.log10(m)).toFixed(0)} dB over` : m < 4 * n || m < 0.03 ? 'lost in noise' : `${Math.round(m * 100)}% of full scale`);
      const t = linT50(m, n);
      ro.set('le', t == null ? 'no measurement' : `${(t - T50).toFixed(2)} µs (${((t - T50) / US_PER_NM).toFixed(2)} NM)`);
      ro.set('g', P - 6 > FLOOR + 6 ? '0.00 µs' : 'no measurement');
      lin.render(); lg.render();
    }
    body.append(
      h('div', { class: 'dg-row' }, h('div', {}, panel('Linear amplifier (fixed gain)', lin, '--primary'), panel('Log amplifier', lg, '--gnd'),
        h('div', { class: 'legend' }, h('span', {}, h('i', { style: 'background:var(--muted)' }), 'true half-voltage point'), h('span', {}, h('i', { style: 'background:var(--warn)' }), 'where the receiver measures it'))), ro.wrap),
      h('div', { class: 'dg-controls' }, ds.wrap, gs.wrap),
      h('p', { class: 'small', style: 'margin:10px 0 0' }, 'Teaching model: free-space loss at 1,100 MHz from a 500 W interrogator, 0 dBi antennas, no cable loss. The log amplifier spans −100 to −20 dBm. Real transponders do not use a fixed-gain linear receiver; this shows why.'));
    update();
    return () => { lin.destroy(); lg.destroy(); };
  };
})();
