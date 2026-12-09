DME.modules.push({
  id: 'inside', title: 'Inside the Transponder (prototype)',
  summary: 'Prototype lesson built from the DME Technical Information Exchange briefing: how the receiver turns a faint pulse pair into a clean decode.',
  lessons: [
    { id: 'rxchain', title: 'The receiver chain', minutes: 18, html: `
<div class="callout warn"><span class="callout-title">Prototype lesson</span><p>Adapted from the FAA <em>Technical Information Exchange: DME</em> briefing (slides 44–57) for review by its author. It has not yet been checked against FAA-E-3701.</p></div>
<p>The transponder's receiver has one job: find this channel's interrogations among everything on the band, at any strength, and report each one at the right instant. Step through the chain to see what each stage removes or adds.</p>
<div data-diagram="rxChain"></div>
<h2>Why the IF is the same on every channel</h2>
<p>Interrogation and reply frequencies are always 63 MHz apart. If the mixer's local oscillator is the transmitter's own frequency source, the difference is 63 MHz whatever the channel. The IF amplifier and its filters can then be fixed, and only the synthesizer changes with the channel.</p>
<div class="formula">channel 37X:  interrogation 1061 MHz,  reply 998 MHz
IF = 1061 − 998 = 63 MHz</div>
<h2>A 70 dB problem: the log amplifier</h2>
<p>An aircraft on the ramp can deliver about ten million times more power than one at the edge of coverage. A fixed-gain linear amplifier set for distant aircraft clips the near ones. One set for near aircraft loses the distant ones in the noise.</p>
<div data-diagram="logAmp"></div>
<p>A clipped pulse has a flat top, so its apparent half-amplitude point moves up the leading edge. That shifts the reply delay, and every microsecond of delay error is 1/12.36 NM of range error for the aircraft.</p>
<p>The log amplifier's output rises by a fixed step for every 10× increase in input. The pulse shape survives at every level, and the half-voltage point is always 6 dB below the peak. The receiver can time every pulse the same way.</p>
<div class="callout key"><span class="callout-title">Remember</span><p>log(10) = 1 and log(100) = 2. A 10× bigger input adds one step to the output, not ten times the output.</p></div>
<h2>Decoder limits</h2>
<div class="table-scroll"><table>
<tr><th>Mode</th><th>Spacing received</th><th>Must accept (Annex 10)</th><th>Must reject (Annex 10)</th><th>FAA rejection limits (TIE slide 56)</th></tr>
<tr><td>X</td><td>12 µs</td><td>11 to 13 µs</td><td>≤ 10 or ≥ 14 µs</td><td>10.5 µs low, 13.5 µs high</td></tr>
<tr><td>Y</td><td>36 µs</td><td>35 to 37 µs</td><td>≤ 34 or ≥ 38 µs</td><td>34.5 µs low, 37.5 µs high</td></tr>
</table></div>
<p>The decoder's output starts the dead-time gate, so echoes of the same interrogation are ignored. It also starts the reply delay; the next module picks up from there.</p>
<p class="src">Sources: ICAO Annex 10 Vol I, 3.5.4.2 and 3.5.4.3; FAA <em>Technical Information Exchange: DME</em>, slides 44–57. FAA rejection limits are as shown on slide 56 and are still to be confirmed against FAA-E-3701.</p>` },
  ],
  quiz: [
    { q: 'What does the circulator do?', options: ['Sends transmitter power to the antenna and received signals to the receiver', 'Shifts the received signal to the IF', 'Rejects pulse pairs with the wrong spacing', 'Generates squitter'], answer: 0, explain: 'A circulator passes energy from each port to the next one only, so transmitter and receiver can share one antenna.' },
    { q: 'If the local oscillator is the transmitter frequency, what is the IF?', options: ['12 MHz', '63 MHz on every channel', '1025 MHz', 'It depends on the channel'], answer: 1, explain: 'Reply and interrogation frequencies always differ by 63 MHz.' },
    { q: 'Why does the receiver use a log amplifier?', options: ['To raise the transmitter power', 'To fit a 70 dB range of input levels into a usable output', 'To shorten the dead time', 'To change X pairs into Y pairs'], answer: 1, explain: 'It compresses a very wide input range so that weak and strong pulses keep their shape.' },
    { q: 'On a log-amplifier output, where is the half-voltage point?', options: ['3 dB below the peak', '6 dB below the peak', 'At half the output scale', '20 dB below the peak'], answer: 1, explain: 'Half voltage is −6 dB, and on a log scale that is a fixed step below the peak at any level.' },
    { q: 'An X-mode station receives a pair spaced 36 µs. What does the decoder do?', options: ['Rejects it', 'Accepts it as an X interrogation', 'Replies after 56 µs', 'Sends ident'], answer: 0, explain: '36 µs is the Y spacing, far outside the X acceptance window of 12 ± 1 µs.' },
  ],
});
