/* Shared helpers: DOM/SVG builders, controls, instrument, canvas charts. */
(function () {
  const DME = (window.DME = window.DME || {});
  DME.modules = DME.modules || [];
  DME.diagrams = DME.diagrams || {};
  const NS = 'http://www.w3.org/2000/svg';

  function append(e, kids) {
    kids.flat(Infinity).forEach((k) => {
      if (k == null || k === false) return;
      e.append(k.nodeType ? k : document.createTextNode(String(k)));
    });
  }
  function h(tag, attrs = {}, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    append(e, kids);
    return e;
  }
  function s(tag, attrs = {}, ...kids) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v);
      else e.setAttribute(k, v);
    }
    append(e, kids);
    return e;
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rad = (d) => (d * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;
  const FT_PER_NM = 6076.12;
  const fmt = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : '—');

  function slider({ label, min, max, step = 1, value, unit = '', format, onInput }) {
    const input = h('input', { type: 'range', min, max, step, value, 'aria-label': label });
    const out = h('output', { class: 'slider-val' });
    const f = format || ((v) => `${v}${unit}`);
    const show = () => (out.textContent = f(parseFloat(input.value)));
    input.addEventListener('input', () => { show(); onInput && onInput(parseFloat(input.value)); });
    show();
    const wrap = h('label', { class: 'slider' }, h('span', { class: 'slider-label' }, label), out, input);
    return {
      wrap, input,
      get value() { return parseFloat(input.value); },
      set(v) { input.value = v; show(); onInput && onInput(parseFloat(input.value)); },
    };
  }

  function segmented(options, value, onChange, label) {
    const wrap = h('div', { class: 'seg', role: 'group', 'aria-label': label || 'Options' });
    const btns = options.map((o) => {
      const b = h('button', { type: 'button', 'aria-pressed': String(o.value === value) }, o.label);
      b.addEventListener('click', () => { api.set(o.value); onChange && onChange(o.value); });
      wrap.append(b);
      return b;
    });
    const api = {
      wrap, value,
      set(v) { api.value = v; btns.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i].value === v))); },
    };
    return api;
  }

  function readouts(items, cols) {
    const wrap = h('div', { class: 'readouts' + (cols ? ' cols' : ''), 'aria-live': 'polite' });
    const map = {};
    items.forEach(([key, label]) => {
      const v = h('span', {}, '—');
      map[key] = v;
      wrap.append(h('div', { class: 'ro' }, h('span', {}, label), v));
    });
    return { wrap, set(key, val) { if (map[key]) map[key].textContent = val; } };
  }

  /** Card wrapper used by every diagram. */
  function frame(el, title, hint) {
    el.classList.add('diagram');
    el.innerHTML = '';
    const body = h('div', { class: 'dg-body' });
    el.append(h('div', { class: 'dg-head' }, h('div', { class: 'dg-title' }, title), hint ? h('div', { class: 'dg-hint' }, hint) : null), body);
    return body;
  }

  function colors() {
    const cs = getComputedStyle(document.documentElement);
    const g = (n) => cs.getPropertyValue('--' + n).trim();
    return {
      text: g('text'), muted: g('muted'), grid: g('grid'), border: g('border'), surface: g('surface'), surface2: g('surface-2'),
      primary: g('primary'), success: g('success'), danger: g('danger'), warn: g('warn'),
      air: g('air'), gnd: g('gnd'), airs: g('air-soft'), gnds: g('gnd-soft'), pulse: g('pulse'), aux: g('aux'), primarys: g('primary-soft'), dangers: g('danger-soft'),
    };
  }

  /** Responsive HiDPI canvas. draw(ctx, w, h) is called on every resize. */
  function canvas(parent, height, draw) {
    const c = h('canvas', { class: 'plot' });
    parent.append(c);
    function render() {
      const w = c.clientWidth || parent.clientWidth || 600;
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.round(w * dpr);
      c.height = Math.round(height * dpr);
      c.style.height = height + 'px';
      const ctx = c.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, w, height);
    }
    let ro = null;
    if (window.ResizeObserver) { ro = new ResizeObserver(() => render()); ro.observe(c); }
    return { el: c, render, destroy() { ro && ro.disconnect(); } };
  }

  /** Minimal 2D chart on a canvas context. */
  function chart(ctx, w, hgt, o) {
    const C = colors();
    const pad = Object.assign({ l: 52, r: 14, t: 12, b: 34 }, o.pad || {});
    const [x0, x1] = o.x, [y0, y1] = o.y;
    const X = (x) => pad.l + ((x - x0) / (x1 - x0)) * (w - pad.l - pad.r);
    const Y = (y) => pad.t + (1 - (y - y0) / (y1 - y0)) * (hgt - pad.t - pad.b);
    if (!o.noClear) ctx.clearRect(0, 0, w, hgt);
    ctx.font = '11px system-ui, sans-serif';
    ctx.lineWidth = 1;
    (o.xticks || []).forEach((t) => {
      ctx.strokeStyle = C.grid; ctx.beginPath(); ctx.moveTo(X(t), pad.t); ctx.lineTo(X(t), hgt - pad.b); ctx.stroke();
      ctx.fillStyle = C.muted; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(o.xfmt ? o.xfmt(t) : String(t), X(t), hgt - pad.b + 5);
    });
    (o.yticks || []).forEach((t) => {
      ctx.strokeStyle = t === 0 ? C.muted : C.grid; ctx.beginPath(); ctx.moveTo(pad.l, Y(t)); ctx.lineTo(w - pad.r, Y(t)); ctx.stroke();
      ctx.fillStyle = C.muted; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(o.yfmt ? o.yfmt(t) : String(t), pad.l - 6, Y(t));
    });
    ctx.fillStyle = C.muted;
    if (o.xlabel) { ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(o.xlabel, (pad.l + w - pad.r) / 2, hgt - 2); }
    if (o.ylabel) {
      ctx.save(); ctx.translate(12, (pad.t + hgt - pad.b) / 2); ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.ylabel, 0, 0); ctx.restore();
    }
    const api = {
      X, Y, C, pad,
      clip(fn) {
        ctx.save(); ctx.beginPath(); ctx.rect(pad.l, pad.t, w - pad.l - pad.r, hgt - pad.t - pad.b); ctx.clip(); fn(); ctx.restore();
      },
      line(pts, color, lw = 2, dash = []) {
        api.clip(() => {
          ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.setLineDash(dash); ctx.beginPath();
          let pen = false;
          pts.forEach(([x, y]) => {
            if (!Number.isFinite(y)) { pen = false; return; }
            if (!pen) { ctx.moveTo(X(x), Y(y)); pen = true; } else ctx.lineTo(X(x), Y(y));
          });
          ctx.stroke(); ctx.setLineDash([]);
        });
      },
      fn(f, color, lw = 2, dash = [], n = 500) {
        const pts = [];
        for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; pts.push([x, f(x)]); }
        api.line(pts, color, lw, dash);
      },
      band(xa, xb, color) { api.clip(() => { ctx.fillStyle = color; ctx.fillRect(X(Math.min(xa, xb)), pad.t, Math.abs(X(xb) - X(xa)), hgt - pad.t - pad.b); }); },
      hband(ya, yb, color) { api.clip(() => { ctx.fillStyle = color; ctx.fillRect(pad.l, Y(Math.max(ya, yb)), w - pad.l - pad.r, Math.abs(Y(ya) - Y(yb))); }); },
      hline(y, color, dash = [4, 4], label) {
        api.line([[x0, y], [x1, y]], color, 1, dash);
        if (label) { ctx.fillStyle = color; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText(label, w - pad.r - 4, Y(y) - 2); }
      },
      vline(x, color, dash = [4, 4], label, lw = 1) {
        api.line([[x, y0], [x, y1]], color, lw, dash);
        if (label) { ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(label, X(x) + 4, pad.t + 2); }
      },
      text(x, y, t, color, align = 'left', base = 'middle') { ctx.fillStyle = color || C.text; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillText(t, X(x), Y(y)); },
    };
    return api;
  }

  /** Make an SVG element draggable. onMove(x, y) receives SVG user coordinates. */
  function draggable(svg, target, onMove, { clickToMove = true } = {}) {
    let dragging = false;
    const toSvg = (ev) => {
      const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
      return pt.matrixTransform(svg.getScreenCTM().inverse());
    };
    const down = (ev) => { dragging = true; svg.setPointerCapture && svg.setPointerCapture(ev.pointerId); const p = toSvg(ev); onMove(p.x, p.y); ev.preventDefault(); };
    target.addEventListener('pointerdown', down);
    if (clickToMove) svg.addEventListener('pointerdown', (ev) => { if (ev.target === target || target.contains(ev.target)) return; down(ev); });
    svg.addEventListener('pointermove', (ev) => { if (!dragging) return; const p = toSvg(ev); onMove(p.x, p.y); });
    const up = () => (dragging = false);
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
  }

  /** Simple airplane glyph pointing +x, centered at 0,0. */
  function planeShape(scale = 1, cls = 's-plane') {
    const d = 'M14 0 L4 -2 L-2 -11 L-6 -11 L-2 -2 L-9 -2 L-12 -6 L-14 -6 L-12 0 L-14 6 L-12 6 L-9 2 L-2 2 L-6 11 L-2 11 L4 2 Z';
    return s('path', { d, class: cls, transform: `scale(${scale})` });
  }
  function planeSide(scale = 1, cls = 's-plane') {
    const d = 'M16 0 L10 -3 L-8 -3 L-13 -9 L-16 -9 L-14 -2 L-16 1 L10 2 Z';
    return s('path', { d, class: cls, transform: `scale(${scale})` });
  }

  DME.util = { h, s, clamp, rad, deg, fmt, FT_PER_NM, slider, segmented, readouts, frame, colors, canvas, chart, draggable, planeShape, planeSide };
})();
