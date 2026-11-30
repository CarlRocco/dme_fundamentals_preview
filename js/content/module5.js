DME.modules.push({
  id: 'm5', title: 'Coverage, Siting & Multipath',
  summary: 'Link budget and radio horizon, vertical lobing, echoes, and the standard service volumes.',
  lessons: [
    { id: 'link', title: 'Link budget and radio horizon', minutes: 14, html: `
<p>Two independent limits set coverage: there must be enough <strong>signal</strong>, and the path must be above the <strong>radio horizon</strong>.</p>
<h2>Signal</h2>
<p>The peak EIRP must provide a peak pulse power density of at least <strong>−89 dBW/m²</strong> throughout coverage. About <strong>−83 dBW/m²</strong> is recommended at maximum range.</p>
<div class="formula">density (dBW/m²) = EIRP (dBW) − 10·log<sub>10</sub>(4πR²)        R in meters

1 kW (30 dBW) + 6 dB net gain = 36 dBW EIRP
at 130 NM (240.8 km):  36 − 118.6 = −82.6 dBW/m²</div>
<p>The minimum comes from a budget: −120 dBW receiver sensitivity, plus 9 dB for line, mismatch and pattern losses, gives −111 dBW from an isotropic antenna, which is −89 dBW/m² at mid-band.</p>
<h2>Horizon</h2>
<div class="formula">d (NM) ≈ 1.23 · ( √h<sub>antenna</sub> + √h<sub>aircraft</sub> )        heights in feet, 4/3 Earth, no terrain</div>
<div data-diagram="linkBudget"></div>
<div class="callout"><span class="callout-title">Both directions count</span><p>DME needs the interrogation (uplink) and the reply (downlink). A coverage problem can come from either: low transmit power on the downlink, or poor receiver sensitivity on the uplink. Terrain affects both.</p></div>
<p class="src">Source: ICAO Annex 10 Vol I, 3.5.4.1.5 and Attachment C 7.2.2. Free-space model; Annex 10 coverage curves use the IF-77 propagation model.</p>` },
    { id: 'lobes', title: 'Vertical lobing', minutes: 12, html: `
<p>The aircraft receives a direct ray and one reflected from the ground. They add or cancel depending on the path difference, which varies with elevation angle. The result is a set of <strong>lobes and nulls</strong> in the vertical plane.</p>
<div class="formula">path difference = 2h·sin θ
With reflection coefficient −ρ (phase reversal):
  nulls:   sin θ = nλ / 2h          n = 1, 2, 3 …
  peaks:   sin θ = (2n − 1)λ / 4h</div>
<div data-diagram="lobing"></div>
<ul>
<li><strong>Raising the antenna</strong> lowers the first lobe, helping low-angle coverage, but adds more nulls.</li>
<li><strong>Rougher ground</strong> or vegetation weakens the reflection and fills the nulls.</li>
<li><strong>A sharp antenna undercut</strong>, meaning rapidly reduced radiation below the horizon, keeps energy off the ground. This is a main reason for vertical element stacks.</li>
</ul>
<p>The wavelength is only about 11 in. at mid-band, so an antenna at 30 ft has its first null below 1°. A null that falls along an airway at a particular distance and altitude appears as repeatable unlocks there during flight inspection.</p>
<div class="callout warn"><span class="callout-title">Reflection phase</span><p>For vertical polarization the reflection coefficient changes with angle. It reverses phase only at grazing angles below the Brewster angle, and weakens near it. The simple formula is best at low elevation.</p></div>` },
    { id: 'echo', title: 'Multipath and echo suppression', minutes: 14, html: `
<p>Buildings, terrain, aircraft and water send delayed copies of the pulses. Their effect depends on the extra delay.</p>
<div class="table-scroll"><table>
<tr><th>Echo delay</th><th>Effect</th></tr>
<tr><td>Short, overlapping the same pulse</td><td>Distorts the leading edge and moves the half-voltage point: a <strong>range error</strong></td></tr>
<tr><td>Near the pair spacing</td><td>First-pulse echo lands on the second pulse, causing missed decodes or second-pulse timing errors</td></tr>
<tr><td>Long, beyond the pair</td><td>The echo pair may decode as a new interrogation: <strong>extra replies</strong> and loading, or a false range</td></tr>
</table></div>
<div data-diagram="echoLab"></div>
<p>RF phase matters. An in-phase echo and an out-of-phase echo push the timing in opposite directions, so as the aircraft moves the error can oscillate around the true value.</p>
<h2>Defenses</h2>
<ul>
<li><strong>Siting</strong>, the best cure: keep the antenna clear of reflecting surfaces.</li>
<li><strong>First-pulse timing</strong>: the first pulse of a pair is free of echoes from its partner.</li>
<li><strong>Short-distance echo suppression (SDES)</strong>: protects decoding and timing from echoes that arrive within the pulse pair.</li>
<li><strong>Long-distance echo suppression (LDES)</strong>: raises the threshold after a strong interrogation for longer than normal dead time, so that its weaker late echoes are ignored.</li>
<li><strong>Longer dead time</strong>, at the cost of reply efficiency.</li>
</ul>
<p>Uplink echoes affect the transponder. Downlink echoes affect the interrogator and cannot be fixed by a transponder setting.</p>
<p class="src">Source: ICAO Annex 10 Vol I, 3.5.4.2.9 and 3.5.4.6.2; EUROCAE WG-107 material for SDES/LDES terminology. Suppression details vary by equipment.</p>` },
    { id: 'volumes', title: 'Service volumes', minutes: 10, html: `
<p>A <strong>standard service volume</strong> (SSV) is the airspace in which a NAVAID is expected to provide usable service. Altitudes are given above transmitter height (ATH).</p>
<div data-diagram="serviceVolume"></div>
<p>The T, L and H classes date from pairing with VOR. The FAA added <strong>DME Low (DL)</strong> and <strong>DME High (DH)</strong> in support of DME/DME RNAV. They credit DME with coverage that it already had: below 12,900 ft ATH the edge follows a conservative line-of-sight estimate, instead of stopping at 40 NM.</p>
<ul>
<li>A collocated VOR and DME can have <em>different</em> service volumes.</li>
<li>SSVs do not account for terrain blockage. Restrictions found by flight inspection are published separately.</li>
<li>An <strong>expanded service volume</strong> can be approved where service beyond the SSV is needed.</li>
</ul>
<p>An ILS-associated DME has a different requirement: under Annex 10 its coverage must be at least that of the localizer's coverage sector within ±10°.</p>
<p class="src">Source: AIM 1-1-8, Table 1-1-1; ICAO Annex 10 Vol I, 3.5.3.1.2.3.</p>` },
  ],
  quiz: [
    { q: 'What minimum peak power density is required throughout DME/N coverage?', options: ['−79 dBW/m²', '−83 dBW/m²', '−89 dBW/m²', '−103 dBW/m²'], answer: 2, explain: '−89 dBW/m² is the standard. About −83 is recommended at maximum range.' },
    { q: 'With both 4/3 Earth and no terrain, what is the radio horizon for an aircraft at 10,000 ft and a 25 ft antenna?', options: ['About 100 NM', 'About 129 NM', 'About 160 NM', 'About 62 NM'], answer: 1, explain: '1.23 × (100 + 5) ≈ 129 NM.' },
    { q: 'In free space, doubling the range changes power density by:', options: ['−3 dB', '−6 dB', '−9 dB', '−12 dB'], answer: 1, explain: 'Density falls with the square of range: 6 dB per doubling on a one-way path.' },
    { q: 'What does raising the antenna do to vertical lobing?', options: ['Removes the nulls', 'Raises the first lobe', 'Lowers the first lobe and adds nulls', 'Has no effect at L band'], answer: 2, explain: 'Both peak and null angles scale with 1/h, so lobes move down and crowd together.' },
    { q: 'An echo overlaps the direct pulse with 0.8 µs of extra delay. What is the likely effect?', options: ['A range error from a distorted leading edge', 'A reply on the wrong frequency', 'A change of pulse spacing mode', 'An immediate executive shutdown'], answer: 0, explain: 'Overlapping echoes move the half-voltage point.' },
    { q: 'Which feature ignores late, weaker echoes following a strong interrogation?', options: ['Squitter', 'Long-distance echo suppression', 'The encoder', 'Load limiting'], answer: 1, explain: 'LDES raises the threshold following a strong interrogation.' },
    { q: 'What sets the DH service volume edge below 12,900 ft ATH?', options: ['A fixed 25 NM radius', 'A fixed 40 NM radius', 'Line of sight', 'A fixed 100 NM radius'], answer: 2, explain: 'DL and DH use a conservative line-of-sight estimate below 12,900 ft ATH.' },
    { q: 'An aircraft receives replies strongly but the station seldom answers it. Where should you look first?', options: ['Transmitter power', 'Receiver sensitivity and the uplink', 'Reply pulse spacing', 'Ident keyer'], answer: 1, explain: 'A strong downlink with missing replies points to the uplink: receiver sensitivity, loading, or interference.' },
  ],
});
