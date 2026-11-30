DME.modules.push({
  id: 'm2', title: 'Pulses, Pairs & Channels',
  summary: 'The shape of a DME pulse, why pulses come in pairs, and how 252 X and Y channels are built.',
  lessons: [
    { id: 'shape', title: 'Pulse shape and spectrum', minutes: 14, html: `
<p>All range information is in pulse timing, so pulse shape matters. A fast edge is easier to time accurately. A fast edge also has a wide spectrum and interferes with neighboring channels only 1 MHz away. The DME pulse is a compromise between the two.</p>
<div class="table-scroll"><table>
<tr><th>Parameter</th><th>How it is measured</th><th>DME/N limit</th></tr>
<tr><td>Rise time</td><td>10% to 90% of peak, leading edge</td><td>≤ 3 µs</td></tr>
<tr><td>Duration (width)</td><td>50% to 50% of peak</td><td>3.5 ± 0.5 µs</td></tr>
<tr><td>Decay time</td><td>90% to 10% of peak, trailing edge</td><td>2.5 µs nominal, ≤ 3.5 µs</td></tr>
<tr><td>Flatness</td><td>Between the two 95% points</td><td>Not below 95% of peak</td></tr>
<tr><td>Spectrum, ±0.8 MHz</td><td>EIRP in a 0.5 MHz band</td><td>≤ 200 mW</td></tr>
<tr><td>Spectrum, ±2 MHz</td><td>EIRP in a 0.5 MHz band</td><td>≤ 2 mW</td></tr>
</table></div>
<p>The timing reference is the <strong>half-voltage point on the leading edge</strong>. Percentages are of voltage amplitude, so 50% amplitude is 6 dB below peak power.</p>
<div data-diagram="pulseLab"></div>
<p>A smooth, bell-shaped (approximately Gaussian) envelope keeps spectral energy close to the channel. In real equipment, transmitter nonlinearity distorts the envelope and raises the sidebands well above the ideal curves shown.</p>
<div class="callout"><span class="callout-title">Absolute limits</span><p>The ground spectrum limits are absolute EIRP values, not decibels below the carrier. A 1 kW station must therefore suppress its sidebands further than a 100 W station.</p></div>
<p class="src">Source: ICAO Annex 10 Vol I, 3.5.4.1.3.</p>` },
    { id: 'pairs', title: 'Why pulses come in pairs', minutes: 10, html: `
<p>The band also carries TACAN, secondary radar near 1030 and 1090 MHz, and other pulsed systems. A single pulse could come from any of them. DME therefore sends <strong>pairs</strong> with a set spacing, and each receiver has a <strong>decoder</strong> that ignores anything else.</p>
<div class="table-scroll"><table>
<tr><th>Mode</th><th>Interrogation spacing</th><th>Reply spacing</th></tr>
<tr><td>X</td><td>12 µs</td><td>12 µs</td></tr>
<tr><td>Y</td><td>36 µs</td><td>30 µs</td></tr>
</table></div>
<p>W and Z modes also exist. They were defined for use with MLS and are outside this course.</p>
<h2>Decoder limits for the transponder</h2>
<ul>
<li>Spacing within <strong>±1 µs</strong> of nominal: sensitivity must not fall by more than 1 dB.</li>
<li>Spacing <strong>2 µs or more</strong> from nominal: the pair must be rejected.</li>
</ul>
<div data-diagram="decoder"></div>
<p>The transmitted spacing is held much tighter: the standard is <strong>±0.25 µs</strong> for the transponder's reply, with ±0.10 µs recommended. The two pulses of a pair must match in peak power within 1 dB.</p>
<p class="src">Source: ICAO Annex 10 Vol I, 3.5.4.1.4, 3.5.4.1.5.4, 3.5.4.2.3.6 and 3.5.4.3.3.</p>` },
    { id: 'channels', title: 'The channel plan', minutes: 14, html: `
<p>There are 126 interrogation frequencies spaced 1 MHz apart. Each supports X and Y coding, giving <strong>252 channels</strong>, 1X to 126Y.</p>
<div class="formula">Interrogation (MHz) = 1024 + N                for every channel

Reply, X mode:  N = 1–63    interrogation − 63
                N = 64–126  interrogation + 63
Reply, Y mode:  N = 1–63    interrogation + 63
                N = 64–126  interrogation − 63</div>
<p>In X mode, replies fall <em>outside</em> the interrogation band. In Y mode they fall <em>inside</em> it, so a Y station can transmit on the frequency that another station is using to receive. Annex 10 guidance is to separate such a pair of transponders by more than the radio horizon distance between them.</p>
<h2>VHF pairing</h2>
<p>A pilot tunes a VOR or localizer and the DME channel follows automatically. X channels pair with frequencies in 0.1 MHz steps (110.30), and Y channels with the 0.05 MHz steps between them (110.35).</p>
<div class="formula">Channels 17–59:    VHF = 108.0 + 0.1 × (N − 17)     (+0.05 for Y)
Channels 70–126:   VHF = 112.3 + 0.1 × (N − 70)     (+0.05 for Y)
Channels 1–16 and 60–69: no VHF pairing</div>
<div data-diagram="channelFinder"></div>
<div class="callout"><span class="callout-title">Worked example</span><p>ILS on 110.30 MHz: N = 17 + (110.3 − 108.0)/0.1 = <strong>40X</strong>. Interrogation 1064 MHz. N ≤ 63 and X mode, so the reply is 1064 − 63 = <strong>1001 MHz</strong>.</p></div>
<p class="src">Source: ICAO Annex 10 Vol I, Chapter 3, Table A, and Attachment C 7.1.9.</p>` },
  ],
  quiz: [
    { q: 'What is the specified DME/N pulse width at 50% amplitude?', options: ['0.8 ± 0.1 µs', '2.5 ± 0.5 µs', '3.5 ± 0.5 µs', '12 ± 0.25 µs'], answer: 2, explain: 'Pulse duration is 3.5 ± 0.5 µs, measured between the 50% amplitude points.' },
    { q: 'Where on the pulse is timing measured?', options: ['Half-voltage point, leading edge', 'Peak of the pulse', '90% point, leading edge', 'Half-voltage point, trailing edge'], answer: 0, explain: 'Delay and spacing are measured between half-voltage points on leading edges.' },
    { q: 'What happens if pulse edges are made much faster?', options: ['Range accuracy must get worse', 'More energy spreads into adjacent channels', 'Reply delay doubles', 'The decoder rejects the pair'], answer: 1, explain: 'Faster edges need more bandwidth, which threatens the ±0.8 and ±2 MHz spectrum limits.' },
    { q: 'What are the Y-mode pulse spacings (interrogation / reply)?', options: ['12 / 12 µs', '30 / 36 µs', '36 / 36 µs', '36 / 30 µs'], answer: 3, explain: 'Y mode uses 36 µs for interrogations and 30 µs for replies.' },
    { q: 'An X-mode transponder receives pulses spaced 14.5 µs apart. It must:', options: ['reply after an extra 2.5 µs', 'reply at reduced power', 'reject the pair', 'transfer to standby'], answer: 2, explain: 'Pairs 2 µs or more from nominal must be rejected; 14.5 is 2.5 µs off.' },
    { q: 'What is the reply frequency of channel 100X?', options: ['1061 MHz', '1124 MHz', '1163 MHz', '1187 MHz'], answer: 3, explain: 'Interrogation = 1024 + 100 = 1124. X mode with N ≥ 64 adds 63: 1187 MHz.' },
    { q: 'Which DME channel pairs with a localizer on 111.50 MHz?', options: ['52X', '52Y', '35X', '50X'], answer: 0, explain: 'N = 17 + (111.5 − 108.0)/0.1 = 52, with no 0.05 step, so X.' },
    { q: 'What extra frequency-planning concern do Y channels bring?', options: ['They have no VHF pairing', 'Their replies can share another station’s interrogation frequency', 'They cannot carry an ident', 'They need twice the channel spacing'], answer: 1, explain: 'Y replies fall in 1025–1150 MHz, the interrogation band, so such stations should be beyond each other’s radio horizon.' },
  ],
});
