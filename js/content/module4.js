DME.modules.push({
  id: 'm4', title: 'The Ground Transponder',
  summary: 'Signal flow through the station, dead time, reply efficiency, and what happens when traffic exceeds capacity.',
  lessons: [
    { id: 'blocks', title: 'Signal flow', minutes: 14, html: `
<p>A transponder receives, validates, waits, and transmits. Follow an interrogation through the blocks. Actual equipment combines or divides these functions differently.</p>
<div data-diagram="txBlocks"></div>
<h2>Key receiver requirements</h2>
<div class="table-scroll"><table>
<tr><th>Parameter</th><th>Requirement (DME/N)</th></tr>
<tr><td>Triggering level, coverage beyond 30 NM</td><td>−103 dBW/m² at the antenna</td></tr>
<tr><td>Triggering level, coverage up to 30 NM</td><td>−93 dBW/m² at the antenna</td></tr>
<tr><td>Reply efficiency at that level</td><td>≥ 70%</td></tr>
<tr><td>Maximum input: ILS or MLS / other</td><td>−22 / −35 dBW/m²</td></tr>
<tr><td>Sensitivity variation, 0–90% load</td><td>≤ 1 dB</td></tr>
<tr><td>Recovery to within 3 dB of sensitivity</td><td>within 8 µs, after a signal 0–60 dB above minimum</td></tr>
</table></div>
<p>The receiver must handle an aircraft on the ramp and one at the edge of coverage in quick succession. The reply delay must be the same for both. That is why the timing reference is each pulse's own half-voltage point, whatever its strength.</p>
<p class="src">Source: ICAO Annex 10 Vol I, 3.5.4.2.</p>` },
    { id: 'deadtime', title: 'Dead time and reply efficiency', minutes: 12, html: `
<p>After decoding a valid interrogation, the transponder ignores others for a period called <strong>dead time</strong>. Annex 10 says this is normally not to exceed <strong>60 µs</strong>. Its purpose is to keep the transponder from replying to <em>echoes</em> of the interrogation it just accepted. It may be lengthened at sites with severe reflections, but only by the minimum needed.</p>
<h2>Reply efficiency</h2>
<div class="formula">reply efficiency = replies transmitted / valid interrogations received</div>
<p>Interrogations go unanswered when they arrive:</p>
<ul>
<li>during dead time following another aircraft's interrogation,</li>
<li>while the ident key is down, or</li>
<li>too weak, or garbled by overlap with others.</li>
</ul>
<p>The requirement is at least <strong>70%</strong> at rated loading. If arrivals are random at <em>λ</em> per second and each accepted one blocks the receiver for <em>τ</em>, the fraction answered is approximately:</p>
<div class="formula">efficiency ≈ 1 / (1 + λτ)

λ = 3,000 /s, τ = 60 µs  →  1 / 1.18 = 85 %</div>
<div class="callout key"><span class="callout-title">Trade-off</span><p>Longer dead time suppresses later echoes but blocks more legitimate interrogations. At 150 µs, the same traffic would drop to 69%.</p></div>
<p><strong>System efficiency</strong> is broader. It multiplies the effects of garble on both links, transponder dead time, and interrogator processing.</p>
<p class="src">Source: ICAO Annex 10 Vol I, 3.5.1, 3.5.4.6 and Attachment C 7.1.1. The formula is the standard non-extending dead-time model.</p>` },
    { id: 'loading', title: 'Loading and limiting', minutes: 10, html: `
<p>If 100 aircraft average 30 pp/s each, the station receives 3,000 interrogations per second. With some lost to dead time, a capability of <strong>2,700 ± 90 replies per second</strong> is recommended where 100 aircraft are to be served. Newer designs can exceed this.</p>
<div data-diagram="loadSim"></div>
<h2>What happens at the limit</h2>
<p>The transmitter has a maximum average power. When the load passes 90% of the maximum rate, it is recommended that the receiver <strong>automatically reduce its sensitivity</strong> over a range of at least 50 dB. The weakest interrogations, generally from the most distant aircraft, go unanswered. Nearer aircraft keep their service.</p>
<div class="callout"><span class="callout-title">Why not just drop replies at random?</span><p>Random dropping would degrade everyone. Reducing sensitivity sheds the distant users, who are more likely to have a closer station available.</p></div>
<p>Over the whole load range, the station passes through three regions: <strong>squitter-filled</strong> (below 700 pp/s), <strong>normal</strong>, and <strong>limited</strong>.</p>
<p class="src">Source: ICAO Annex 10 Vol I, 3.5.4.1.5.5, 3.5.4.2.4 and Attachment C 7.1.5.</p>` },
  ],
  quiz: [
    { q: 'What is the primary purpose of dead time?', options: ['To cool the transmitter', 'To avoid replying to echoes', 'To make room for ident', 'To set the reply delay'], answer: 1, explain: 'Dead time prevents replies to reflected copies of an accepted interrogation.' },
    { q: 'Transponder dead time is normally not to exceed:', options: ['8 µs', '12 µs', '60 µs', '700 µs'], answer: 2, explain: '60 µs, extended only where reflections require it.' },
    { q: 'What is the minimum DME/N reply efficiency at rated loading?', options: ['50%', '70%', '85%', '100%'], answer: 1, explain: 'Annex 10 requires at least 70%.' },
    { q: 'Using 1/(1 + λτ), what is the efficiency at 2,000 interrogations/s with 100 µs dead time?', options: ['67%', '80%', '83%', '98%'], answer: 2, explain: 'λτ = 0.2, so 1/1.2 = 83%.' },
    { q: 'A station receives more traffic than it can answer. What should it do?', options: ['Reduce receiver sensitivity', 'Reduce the reply delay', 'Transfer to standby', 'Switch from X to Y mode'], answer: 0, explain: 'Sensitivity reduction sheds the weakest, usually most distant, interrogations.' },
    { q: 'What triggering power density is required for coverage beyond 30 NM?', options: ['−83 dBW/m²', '−89 dBW/m²', '−93 dBW/m²', '−103 dBW/m²'], answer: 3, explain: '−103 dBW/m² beyond 30 NM and −93 dBW/m² up to 30 NM.' },
    { q: 'Why is each pulse timed at its own half-voltage point?', options: ['So that delay does not depend on signal strength', 'So that spectrum stays narrow', 'So that dead time can be shortened', 'So that squitter can be recognized'], answer: 0, explain: 'A fixed threshold would trigger earlier on strong pulses, which would make range depend on level.' },
    { q: 'As traffic rises from zero, what does the total output rate do first?', options: ['Rises in step with traffic', 'Stays near 700 pp/s as replies displace squitter', 'Stays at 2,700 pp/s', 'Falls as dead time grows'], answer: 1, explain: 'Squitter fills in until replies alone exceed the minimum rate.' },
  ],
});
