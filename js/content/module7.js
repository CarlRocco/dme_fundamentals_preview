DME.modules.push({
  id: 'm7', title: 'DME in the Navigation System',
  summary: 'DME with VOR, ILS and TACAN, zero-range offset, and DME/DME area navigation as a backup to GPS.',
  lessons: [
    { id: 'paired', title: 'DME with VOR, ILS and TACAN', minutes: 12, html: `
<div class="table-scroll"><table>
<tr><th>Facility</th><th>Provides</th><th>Typical peak power class</th></tr>
<tr><td>VOR/DME</td><td>Bearing (VHF) and distance (UHF)</td><td>1 kW en route, 100 W terminal</td></tr>
<tr><td>ILS/DME</td><td>Localizer, glide slope and distance</td><td>100 W</td></tr>
<tr><td>TACAN</td><td>UHF bearing and distance, one station</td><td>Often several kW</td></tr>
<tr><td>VORTAC</td><td>VOR and TACAN collocated; civil aircraft use VOR bearing and TACAN distance</td><td>Often several kW</td></tr>
</table></div>
<h2>How TACAN adds bearing</h2>
<p>TACAN uses the same channels and pulse pairs as DME, then impresses bearing on them. The antenna pattern rotates (mechanically or electronically), amplitude-modulating the pulse train at <strong>15 Hz</strong> and <strong>135 Hz</strong>. Reference bursts, 900 coded pulse pairs per second, mark the rotation. The aircraft compares phase. Civil DME interrogators simply ignore the modulation. TACAN needs a steady, dense pulse train to sample the modulation, so its output rate stays high regardless of traffic.</p>
<h2>Zero range on an ILS</h2>
<p>Pilots want DME to read zero at touchdown, but the antenna may be beside the localizer or the glide slope. Where needed, the <strong>reply delay can be reduced</strong>: up to 15 µs below nominal, about 1.2 NM, according to Annex 10's recommendation. Zero is then indicated on a <em>sphere</em> around the antenna.</p>
<div data-diagram="zeroRange"></div>
<p>The radius should be kept small, because within it the indication is ambiguous. There is also a significant cost:</p>
<div class="callout warn"><span class="callout-title">Offset DMEs and RNAV</span><p>A DME with an adjusted delay is not usable for performance-based navigation, because the range it gives is not measured from its antenna.</p></div>
<p class="src">Source: ICAO Annex 10 Vol I, 3.5.4.4.3 and Attachment C 7.1.6; Rohde &amp; Schwarz 1GP74 for TACAN values and DME power classes. TACAN power is general background.</p>` },
    { id: 'rnav', title: 'DME/DME positioning', minutes: 15, html: `
<p>One DME range puts the aircraft on a circle. Two put it at an intersection of two circles, and the ambiguity between the two intersections is resolved from the approximate position already known. A flight management system (FMS) automatically tunes stations in this way and produces position without any bearing.</p>
<h2>Geometry</h2>
<p>Accuracy depends on the <strong>crossing angle α</strong> between the lines from the aircraft to the two stations. At 90° the arcs cross cleanly. Near 0° or 180° they nearly coincide, and a small range error becomes a large position error.</p>
<div class="formula">2σ position error ≤ 2·√[ (σ<sub>1,air</sub>² + σ<sub>1,sis</sub>²) + (σ<sub>2,air</sub>² + σ<sub>2,sis</sub>²) ] / sin α

σ<sub>sis</sub> = 0.05 NM
σ<sub>air</sub> = larger of 0.085 NM and 0.125 % of range
30° ≤ α ≤ 150°</div>
<div data-diagram="dmeDme"></div>
<p>The 30° and 150° limits are where 1/sin α reaches 2. Note that the σ values are half of the Annex 10 95% limits (0.1 NM, 0.17 NM and 0.25%).</p>
<h2>What RNAV asks of the ground</h2>
<ul>
<li><strong>Enough stations</strong> in view with good geometry, along the whole procedure and at its lowest altitude</li>
<li><strong>Redundancy</strong>: a station whose loss would remove the service is called a <em>critical DME</em></li>
<li><strong>Accurate coordinates</strong> in the database</li>
<li><strong>Signal integrity</strong>: faulty ranges affect position, and many FMSs do not check ident</li>
</ul>
<p>Some systems fill coverage gaps with an inertial reference unit, written DME/DME/IRU.</p>
<p class="src">Source: ICAO Annex 10 Vol I, Attachment C 7.2.3. The error formula and angle limits follow the widely used RNAV 1 / RNAV 2 criteria (FAA AC 90-100A, ICAO Doc 9613); confirm against current editions.</p>` },
    { id: 'resilience', title: 'DME as a resilient backup', minutes: 10, html: `
<p>GPS signals are very weak at the receiver and can be lost over wide areas to interference or jamming. DME differs in ways that make it a strong complement:</p>
<div class="table-scroll"><table>
<tr><th></th><th>GPS</th><th>DME/DME</th></tr>
<tr><td>Source</td><td>Satellites</td><td>Ground network</td></tr>
<tr><td>Received signal</td><td>Far below the noise floor before processing</td><td>High-power pulses, far stronger</td></tr>
<tr><td>Method</td><td>One-way, needs time synchronization</td><td>Two-way, no synchronization needed</td></tr>
<tr><td>Capacity</td><td>Unlimited</td><td>Limited by transponder loading</td></tr>
<tr><td>Vertical position</td><td>Yes</td><td>No, uses barometric altitude</td></tr>
<tr><td>Coverage</td><td>Global</td><td>Line of sight to stations</td></tr>
</table></div>
<p>The FAA's <strong>NextGen DME Program</strong> is adding stations (a 2024 FAA briefing said about 123) to expand DME/DME RNAV coverage, with emphasis on the busiest air carrier airports. In parallel, VORs are being reduced to a <strong>Minimum Operational Network</strong>. DME/DME serves equipped aircraft with RNAV during a GPS outage, while the VOR network provides a basic backup for others.</p>
<h2>Sharing the band</h2>
<p>Pulse systems share 960–1215 MHz with GPS L5 and Galileo E5 near 1176 MHz, with UAT at 978 MHz, and with secondary radar at 1030 and 1090 MHz. Annex 10 notes that running DME with quiescent rates close to 700 pp/s minimizes pulse interference, particularly to GNSS. Good engineering keeps rate and spectrum under control.</p>
<div class="callout key"><span class="callout-title">Putting it together</span><p>Accuracy starts with one stable delay. Coverage comes from siting and power. Capacity comes from dead time and load limiting. Integrity comes from the monitor. And the network comes from geometry.</p></div>
<p class="src">Source: FAA NextGen DME briefings (search summary, figure to be confirmed); ICAO Annex 10 Vol I, 3.5.4.1.5.5 note.</p>` },
  ],
  quiz: [
    { q: 'How does a civil aircraft obtain distance from a VORTAC?', options: ['From VOR phase', 'From the TACAN’s distance function', 'From the 15 Hz modulation', 'It cannot'], answer: 1, explain: 'The TACAN distance function is compatible with civil DME.' },
    { q: 'Which modulation carries TACAN bearing?', options: ['15 Hz and 135 Hz', '30 Hz and 9960 Hz', '90 Hz and 150 Hz', '1020 Hz and 1350 Hz'], answer: 0, explain: 'TACAN uses 15 Hz and 135 Hz amplitude modulation with reference bursts.' },
    { q: 'An ILS-DME has its delay reduced by 6.18 µs. At what distance from the antenna does it read zero?', options: ['0.25 NM', '0.5 NM', '1.0 NM', '2.0 NM'], answer: 1, explain: '6.18 / 12.36 = 0.5 NM.' },
    { q: 'Why is an offset-delay DME unsuitable for DME/DME RNAV?', options: ['Its power is too low', 'It uses a different pulse spacing', 'Its range is not referenced to the antenna', 'It cannot answer scanning interrogators'], answer: 2, explain: 'The FMS assumes range from the published antenna position.' },
    { q: 'What crossing angles are acceptable for DME/DME?', options: ['0° to 90°', '15° to 165°', '30° to 150°', '60° to 120°'], answer: 2, explain: 'Between 30° and 150°, where 1/sin α is no more than 2.' },
    { q: 'Compared with a 90° crossing, a 30° crossing makes the position error:', options: ['half as large', 'the same', 'twice as large', 'four times as large'], answer: 2, explain: '1/sin 30° = 2.' },
    { q: 'What is a critical DME?', options: ['One on an ILS', 'One with executive monitoring', 'One whose loss would remove the RNAV service', 'One operating at 2,700 pp/s'], answer: 2, explain: 'Without it, remaining stations cannot support the procedure.' },
    { q: 'Which is a limitation of DME/DME compared with GPS?', options: ['It needs precise time synchronization', 'It has limited aircraft capacity', 'Its received signals are weaker', 'It depends on satellites'], answer: 1, explain: 'Each user consumes transponder capacity. GPS is passive and unlimited.' },
  ],
});
