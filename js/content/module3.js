DME.modules.push({
  id: 'm3', title: 'The Interrogator: Search & Track',
  summary: 'How an aircraft picks its own replies out of thousands, and how it knows which station it is hearing.',
  lessons: [
    { id: 'jitter', title: 'Finding your own replies', minutes: 14, html: `
<p>Every reply from a station looks the same. It carries no address. A busy station sends 2,700 reply pairs per second to about 100 aircraft, and each aircraft hears all of them. How does it find its own?</p>
<p>The answer is <strong>jitter</strong>. Each interrogator deliberately varies the time between its interrogations in an irregular way. After each interrogation it listens:</p>
<ul>
<li>Its <strong>own</strong> replies always come back after the same delay, because the range barely changes from one interrogation to the next.</li>
<li>Replies meant for <strong>others</strong> come at random times relative to its own jittered transmissions.</li>
</ul>
<p>By stacking many sweeps, the interrogator sees a peak build up at one delay only. Annex 10 requires the variation to be sufficient to prevent false lock-on.</p>
<div data-diagram="searchTrack"></div>
<div class="callout key"><span class="callout-title">Try this</span><p>Turn jitter off and restart several times. Other aircraft's replies now form steady peaks too, and the interrogator may lock onto the wrong one. Then turn jitter on and lower reply efficiency: lock takes longer, but still comes.</p></div>` },
    { id: 'modes', title: 'Search, track and memory', minutes: 10, html: `
<h2>Search</h2>
<p>After tuning, the interrogator does not know its range. It interrogates quickly to build a peak sooner. The rate must not exceed <strong>150 pulse pairs per second</strong>.</p>
<p>If the search fails, the rate must come down so that aircraft out of range do not waste the station's capacity:</p>
<ul>
<li>After 30 seconds without tracking, it must not exceed 30 pp/s.</li>
<li>It is also recommended that it not exceed 60 pp/s after 15,000 pairs.</li>
</ul>
<h2>Track</h2>
<p>Once locked, the interrogator follows the peak with a narrow time gate. It needs fewer samples and slows down. The <strong>average PRF must not exceed 30 pp/s</strong>, on the assumption that at least 95% of the time is spent tracking. Many modern interrogators track at lower rates.</p>
<h2>Memory</h2>
<p>If replies stop briefly, for instance during an ident, the interrogator coasts on the last range and rate for a short time before returning to search. The duration depends on the avionics design.</p>
<div class="callout"><span class="callout-title">What the pilot also gets</span><p>The rate of change of slant range gives a speed readout. It equals ground speed only when flying directly to or from the station, and well away from it.</p></div>
<h2>Scanning DME</h2>
<p>Modern interrogators can time-share among several stations. The PRF limits apply to the <em>sum</em> across all channels interrogated in one second.</p>
<p class="src">Source: ICAO Annex 10 Vol I, 3.5.3.4 and 3.5.5.1.5. Memory and speed behavior are general avionics practice.</p>` },
    { id: 'ident', title: 'Squitter and ident', minutes: 12, html: `
<h2>Squitter</h2>
<p>With little traffic a station would send few pulses, and airborne receivers would have nothing to set their gain control with. The transponder fills in with random pulse pairs called <strong>squitter</strong>, holding the total output to a minimum of about <strong>700 pp/s</strong>. As traffic builds, replies take the place of squitter.</p>
<p>Squitter is random in time, so aircraft treat it like replies to someone else.</p>
<h2>Ident</h2>
<p>The station identifies itself in Morse code by sending regularly spaced pairs at <strong>1350 pp/s</strong> while the key is down. The steady rate produces a 1350 Hz tone in the headset. Ident pairs replace normal replies while the key is down. Normal replies resume <em>between</em> dots and dashes.</p>
<div class="table-scroll"><table>
<tr><th>Ident parameter</th><th>Limit</th></tr>
<tr><td>Repetition</td><td>At least once every 40 s (independent)</td></tr>
<tr><td>Dot length</td><td>0.1 to 0.160 s; dashes typically three dots</td></tr>
<tr><td>Total key-down time</td><td>≤ 5 s per code group</td></tr>
<tr><td>Total code group</td><td>≤ 10 s</td></tr>
</table></div>
<p>With a paired VOR or ILS, the ident is <strong>associated</strong>: each 40 s interval is divided into four or more equal periods. The DME identifies in one, the VHF facility in the rest. Hearing only the DME ident (higher pitch) suggests the VHF aid is not identifying.</p>
<div data-diagram="identKeyer"></div>
<div class="callout warn"><span class="callout-title">Maintenance note</span><p>Scanning DME avionics used for RNAV usually do not check the ident. Removing ident during maintenance does <em>not</em> guarantee that aircraft will stop using the signal.</p></div>
<p class="src">Source: ICAO Annex 10 Vol I, 3.5.3.6, 3.5.4.1.5 and Attachment C 7.2.3.4.</p>` },
  ],
  quiz: [
    { q: 'How does an interrogator tell its own replies from everyone else’s?', options: ['Each reply carries its aircraft address', 'Its own replies show a consistent delay', 'Its own replies are stronger', 'The station answers in a fixed order'], answer: 1, explain: 'Replies are anonymous. Only its own stay at a steady delay after its jittered interrogations.' },
    { q: 'What is interrogation jitter for?', options: ['Preventing false lock-on', 'Reducing peak power', 'Widening the spectrum', 'Correcting for slant range'], answer: 0, explain: 'Irregular intervals make other aircraft’s replies appear random in time.' },
    { q: 'What is the maximum PRF in search?', options: ['30 pp/s', '60 pp/s', '150 pp/s', '1350 pp/s'], answer: 2, explain: 'Search may use up to 150 pulse pairs per second.' },
    { q: 'After 30 s without establishing track, the interrogation rate must not exceed:', options: ['5 pp/s', '30 pp/s', '60 pp/s', '150 pp/s'], answer: 1, explain: 'It must fall to 30 pp/s or less.' },
    { q: 'What is squitter?', options: ['A fault that causes random delay', 'Interference from secondary radar', 'Echoes decoded as interrogations', 'Random pairs that maintain a minimum transmission rate'], answer: 3, explain: 'Squitter keeps the output near 700 pp/s in light traffic.' },
    { q: 'What happens to replies while the ident key is down?', options: ['They are replaced by ident pairs', 'They are sent at half power', 'They continue unchanged', 'They are stored and sent later'], answer: 0, explain: 'Ident pairs temporarily replace replies. Replies resume between key-down times.' },
    { q: 'With an associated VOR and the interval divided into four periods, how many does the DME ident use?', options: ['One', 'Two', 'Three', 'Four'], answer: 0, explain: 'DME uses one period only. The VHF facility uses the others.' },
    { q: 'A technician removes the ident during maintenance but leaves the station replying. What may happen?', options: ['All avionics flag the range at once', 'Scanning DME avionics may keep using the range', 'The station can no longer decode', 'Interrogators leave the channel'], answer: 1, explain: 'RNAV scanning interrogators usually do not check ident, so misleading signals remain a hazard.' },
  ],
});
