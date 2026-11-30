DME.modules.push({
  id: 'm1', title: 'Introduction to DME',
  summary: 'What DME measures, who talks first, and why the cockpit reads slant range.',
  lessons: [
    { id: 'what', title: 'What DME does', minutes: 10, html: `
<p><strong>Distance Measuring Equipment (DME)</strong> tells an aircraft how far it is from a ground station. It is a two-way system: the aircraft asks, the ground answers, and the aircraft times the answer.</p>
<ul>
<li>The <strong>interrogator</strong> is in the aircraft. It transmits <span class="t-air">interrogations</span> and measures range.</li>
<li>The <strong>transponder</strong> is on the ground. It receives each interrogation, waits a fixed time, and transmits a <span class="t-gnd">reply</span> on another frequency.</li>
</ul>
<h2>The system at a glance</h2>
<div class="table-scroll"><table>
<tr><th>Characteristic</th><th>Value</th></tr>
<tr><td>Frequency band</td><td>960–1215 MHz (L band)</td></tr>
<tr><td>Interrogations</td><td>1025–1150 MHz</td></tr>
<tr><td>Replies</td><td>962–1213 MHz, always 63 MHz from the interrogation</td></tr>
<tr><td>Polarization</td><td>Vertical</td></tr>
<tr><td>Signal</td><td>Pairs of shaped RF pulses, 3.5 µs wide</td></tr>
<tr><td>Design capacity</td><td>Peak area traffic or 100 aircraft, whichever is less</td></tr>
</table></div>
<h2>Where it is used</h2>
<p>A DME is usually sited with another aid: a VOR/DME gives bearing and distance, an ILS/DME gives distance along an approach. A <strong>TACAN</strong> is a military aid whose distance function is compatible with civil DME. Stations can also stand alone to support DME/DME area navigation (Module 7).</p>
<div class="callout key"><span class="callout-title">The key idea</span><p>The measurement is made in the aircraft, but the ground station is part of the stopwatch. An error in the ground reply delay becomes a range error in every aircraft using the station.</p></div>
<p>This course covers <strong>DME/N</strong> (narrow spectrum), the standard system. DME/P, a precision variant developed for MLS, is mentioned only where it helps the explanation.</p>` },
    { id: 'timing', title: 'From time to distance', minutes: 12, html: `
<p>Radio waves travel one nautical mile in about 6.18 µs, so the round trip takes about <strong>12.36 µs per NM</strong>, often called a radar mile.</p>
<p>The transponder does not answer instantly. It adds a fixed <strong>reply delay</strong>, which the interrogator subtracts.</p>
<div class="formula">slant range (NM) = ( total time − reply delay ) / 12.36 µs

Example (X mode):  total = 173.6 µs
                   (173.6 − 50) / 12.36 = 10.0 NM</div>
<div data-diagram="roundTrip"></div>
<h2>Why add a delay at all?</h2>
<p>The delay gives the transponder time to receive the whole pair, decode it, and prepare a reply. It also lets an aircraft close to the station finish transmitting before its reply arrives. Making the total a fixed, published value means that receivers of different designs, with different internal delays, all look identical to the aircraft.</p>
<p>The nominal delay is <strong>50 µs</strong> in X mode. In Y mode it is also 50 µs when timed between the <em>second</em> pulses, which is 56 µs when timed between the <em>first</em> pulses, because the interrogation spacing is 36 µs and the reply spacing is 30 µs.</p>
<div class="callout"><span class="callout-title">Sensitivity to time</span><p>One microsecond of delay error is about 150 m, or 0.08 NM, of range error. That is half the one-way distance light travels in 1 µs, because the path is traveled twice.</p></div>
<p class="src">Source: ICAO Annex 10 Vol I, 3.5.4.4. The 12.36 µs figure is rounded; the vacuum value is 12.355 µs.</p>` },
    { id: 'slant', title: 'Slant range', minutes: 8, html: `
<p>DME measures the straight line from aircraft to station, called <strong>slant range</strong>. It is not distance over the ground.</p>
<div class="formula">slant = √( ground² + height² )        height in NM = feet / 6076</div>
<div data-diagram="slantRange"></div>
<p>The difference is largest when the aircraft is high and close. Directly over the station, the DME reads height: about 1 NM at 6,076 ft.</p>
<div class="callout"><span class="callout-title">Rule of thumb</span><p>At 1 NM or more from the station for each 1,000 ft of height, slant range exceeds ground distance by less than about 1.4% and is usually ignored.</p></div>
<p>Slant range is a property of the geometry, not an equipment error. An RNAV computer knows aircraft altitude and station elevation and can correct for it.</p>` },
  ],
  quiz: [
    { q: 'Which unit starts the DME exchange?', options: ['The airborne interrogator', 'The ground transponder', 'The associated VOR', 'The ground monitor'], answer: 0, explain: 'The aircraft interrogates and the ground transponder replies.' },
    { q: 'In X mode, the first interrogation pulse and the first reply pulse are 296.8 µs apart. What is the slant range?', options: ['15.9 NM', '20.0 NM', '24.0 NM', '40.0 NM'], answer: 1, explain: '(296.8 − 50) / 12.36 ≈ 20.0 NM.' },
    { q: 'The station’s reply delay drifts 1 µs long. Aircraft will read about:', options: ['300 m too far', '150 m too far', '150 m too near', '300 m too near'], answer: 1, explain: 'A longer delay looks like a longer path. Because the path is two-way, 1 µs is about 150 m.' },
    { q: 'An aircraft is directly above a DME at 12,150 ft above the station. The DME reads about:', options: ['0 NM', '1 NM', '2 NM', '4 NM'], answer: 2, explain: '12,150 / 6,076 ≈ 2.0 NM.' },
    { q: 'Slant range differs most from ground distance when the aircraft is:', options: ['low and far', 'high and far', 'low and close', 'high and close'], answer: 3, explain: 'The height side of the triangle matters most when it is large compared with the ground side.' },
    { q: 'DME uses which band and polarization?', options: ['108–118 MHz, horizontal', '329–335 MHz, horizontal', '960–1215 MHz, vertical', '5031–5091 MHz, vertical'], answer: 2, explain: 'DME operates at 960–1215 MHz with vertical polarization.' },
    { q: 'In Y mode, why is the first-pulse delay 56 µs when the second-pulse delay is 50 µs?', options: ['Y interrogations travel more slowly', 'The pair spacings are 36 µs and 30 µs', 'Dead time adds 6 µs', 'Y mode transmits three pulses'], answer: 1, explain: 'Timed from first pulses: 36 + 50 − 30 = 56 µs.' },
    { q: 'What is one reason for a fixed reply delay?', options: ['It raises transmitter peak power', 'It reduces slant range error', 'It makes transponders with different internal delays look the same', 'It removes the need for a monitor'], answer: 2, explain: 'Internal delays are padded to the same total, so the interrogator can subtract one standard value.' },
  ],
});
