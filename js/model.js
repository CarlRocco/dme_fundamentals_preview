/* Pure DME math, with no DOM. Shared by the diagrams and by tests/check.js. */
(function (root) {
  const DME = (root.DME = root.DME || {});
  const C = 299.792458;          // m/µs
  const NM = 1852;               // m
  const FT_PER_NM = NM / 0.3048;
  const US_PER_NM = (2 * NM) / C; // round trip, ≈ 12.355 µs in vacuum
  const MODES = {
    X: { interrogation: 12, reply: 12, delay2: 50, delay1: 50 },
    Y: { interrogation: 36, reply: 30, delay2: 50, delay1: 56 },
  };
  const slant = (groundNm, heightFt) => Math.hypot(groundNm, heightFt / FT_PER_NM);

  /* Channel plan: ICAO Annex 10 Vol I, Chapter 3, Table A (X and Y only). */
  function channel(n, mode) {
    const interrogation = 1024 + n;
    const reply = interrogation + ((n <= 63) === (mode === 'X') ? -63 : 63);
    let vhf = null, use = null;
    if ((n >= 17 && n <= 59) || (n >= 70 && n <= 126)) {
      const tenths = n <= 59 ? 1080 + (n - 17) : 1123 + (n - 70);
      vhf = tenths / 10 + (mode === 'Y' ? 0.05 : 0);
      use = tenths <= 1119 && tenths % 2 === 1 ? 'ILS localizer' : 'VOR';
    }
    return { interrogation, reply, vhf, use };
  }
  function fromVhf(f) {
    const h = Math.round(f * 100);
    if (Math.abs(f * 100 - h) > 1e-6 || h % 5) return null;
    const mode = h % 10 === 0 ? 'X' : 'Y';
    const t = Math.floor(h / 10);
    if (t >= 1080 && t <= 1122) return { n: t - 1080 + 17, mode };
    if (t >= 1123 && t <= 1179) return { n: t - 1123 + 70, mode };
    return null;
  }

  /* Pulse envelopes (µs, centered on 0, unit peak). */
  const SIGMA = 3.5 / 2.354820045;
  const gaussian = (t, width = 3.5) => Math.exp(-0.5 * ((t * 2.354820045) / width) ** 2);
  function edged(t, width, rise) { // flat top, raised-cosine edges; rise is 10–90 %
    const edge = rise / 0.590334, a = Math.abs(t), in0 = (width - edge) / 2, out = (width + edge) / 2;
    if (a <= in0) return 1;
    if (a >= out) return 0;
    return 0.5 * (1 + Math.cos((Math.PI * (a - in0)) / edge));
  }
  /* Fourier transform magnitude of an even envelope at offset f (MHz). */
  function ft(env, f, half = 8, n = 800) {
    let sum = 0; const dt = (2 * half) / n;
    for (let i = 0; i <= n; i++) { const t = -half + i * dt; sum += env(t) * Math.cos(2 * Math.PI * f * t) * (i === 0 || i === n ? 0.5 : 1); }
    return sum * dt;
  }
  function bandEnergy(env, fc, bw = 0.5, n = 24) {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += ft(env, fc - bw / 2 + ((i + 0.5) * bw) / n) ** 2;
    return (sum * bw) / n;
  }
  function energy(env, half = 8, n = 2000) { let x = 0; const dt = (2 * half) / n; for (let i = 0; i <= n; i++) x += env(-half + i * dt) ** 2; return x * dt; }

  /* Transponder load. Non-extending dead time, random arrivals. */
  function load({ aircraft, searchPct, dead, cap = 2700, floor = 700, trackPrf = 25, searchPrf = 150 }) {
    const prf = (1 - searchPct / 100) * trackPrf + (searchPct / 100) * searchPrf;
    const interrogations = aircraft * prf;
    const served = interrogations / (1 + interrogations * dead * 1e-6);
    const limited = served > cap;
    const replies = Math.min(served, cap);
    return { prf, interrogations, efficiency: interrogations ? replies / interrogations : 1, deadEfficiency: 1 / (1 + interrogations * dead * 1e-6), replies, squitter: Math.max(0, floor - replies), limited };
  }

  /* Coverage. */
  const density = (eirpDbw, nm) => eirpDbw - 10 * Math.log10(4 * Math.PI * (nm * NM) ** 2);
  const horizon = (h1, h2) => 1.23 * (Math.sqrt(Math.max(0, h1)) + Math.sqrt(Math.max(0, h2)));
  const wavelengthFt = (mhz) => C / mhz / 0.3048;
  function lobing(elDeg, hFt, mhz, rho) { // reflection coefficient −rho over flat ground
    const phase = (4 * Math.PI * hFt * Math.sin((elDeg * Math.PI) / 180)) / wavelengthFt(mhz);
    return Math.sqrt(1 + rho * rho - 2 * rho * Math.cos(phase));
  }
  const nullAngles = (hFt, mhz, maxDeg) => {
    const out = [], lam = wavelengthFt(mhz);
    for (let n = 1; n < 2000; n++) { const s = (n * lam) / (2 * hFt); if (s > Math.sin((maxDeg * Math.PI) / 180)) break; out.push((Math.asin(s) * 180) / Math.PI); }
    return out;
  };

  /* Echo: direct pulse plus one reflection. Error of the half-peak leading edge, µs. */
  const composite = (t, d, a, phDeg) => {
    const p = (phDeg * Math.PI) / 180, e = a * gaussian(t - d), g = gaussian(t);
    return Math.hypot(g + e * Math.cos(p), e * Math.sin(p));
  };
  function echoError(d, a, phDeg) {
    const f = (t) => composite(t, d, a, phDeg);
    // Follow the leading edge up to its first local peak.
    let t = -6, peak = f(t);
    for (; t < 12; t += 0.005) { const v = f(t + 0.005); if (v < peak && peak > 0.15) break; peak = v; }
    let lo = -6, hi = t;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(m) < peak / 2) lo = m; else hi = m; }
    return (lo + hi) / 2 + 1.75;
  }

  /* Error budgets. */
  const interrogatorLimit = (nm) => Math.max(315 / NM, 0.0025 * nm);
  const systemError = (nm, ground = 185 / NM) => Math.hypot(ground, interrogatorLimit(nm));
  /* DME/DME, 95 %: sigma_sis 0.05 NM, sigma_air = max(0.085 NM, 0.125 % of range). */
  function dmeDme(r1, r2, angleDeg) {
    const v = (r) => 0.05 ** 2 + Math.max(0.085, 0.00125 * r) ** 2;
    return (2 * Math.sqrt(v(r1) + v(r2))) / Math.abs(Math.sin((angleDeg * Math.PI) / 180));
  }
  /* Standard service volumes as [bottom ft ATH, top ft ATH, radius NM]; from AIM TBL 1-1-1. */
  const VOLUMES = {
    T: [[1000, 12000, 25]],
    L: [[1000, 18000, 40]],
    H: [[1000, 14500, 40], [14500, 60000, 100], [18000, 45000, 130]],
    DL: [[0, 12900, 'los'], [12900, 18000, 130]],
    DH: [[0, 12900, 'los'], [12900, 60000, 100], [12900, 45000, 130]],
  };
  DME.model = { C, NM, FT_PER_NM, US_PER_NM, MODES, SIGMA, slant, channel, fromVhf, gaussian, edged, ft, bandEnergy, energy, load, density, horizon, wavelengthFt, lobing, nullAngles, composite, echoError, interrogatorLimit, systemError, dmeDme, VOLUMES };
  if (typeof module !== 'undefined') module.exports = DME.model;
})(typeof window !== 'undefined' ? window : globalThis);
