DME.modules.push({
  id: 'm6', title: 'Accuracy, Monitoring & Inspection',
  summary: 'Error budgets, executive and non-executive monitoring, and how the station is verified on the ground and in flight.',
  lessons: [
    { id: 'accuracy', title: 'The error budget', minutes: 12, html: `
<p>Accuracy is stated at the 95% level. The total combines the ground segment, propagation, and the aircraft.</p>
<div class="table-scroll"><table>
<tr><th>Contributor</th><th>Limit (DME/N)</th></tr>
<tr><td>Transponder</td><td>±1 µs (150 m, 500 ft)</td></tr>
<tr><td>Transponder with a landing aid</td><td>±0.5 µs (75 m, 250 ft)</td></tr>
<tr><td>Transponder, published coordinates, propagation and random pulse interference, combined</td><td>±185 m (0.1 NM)</td></tr>
<tr><td>Interrogator</td><td>±315 m (0.17 NM) or 0.25% of range, whichever is greater</td></tr>
</table></div>
<p>Independent errors are combined by <strong>root-sum-square (RSS)</strong> rather than by adding:</p>
<div class="formula">total = √( ground² + air² ) = √( 0.100² + 0.170² ) ≈ 0.197 NM   (365 m)</div>
<div data-diagram="errorBudget"></div>
<p>The 0.25% term takes over from the fixed 0.17 NM at 68 NM. With current standards, the aircraft is the larger contributor.</p>
<div class="callout"><span class="callout-title">Surveyed position is part of the budget</span><p>For DME/DME navigation, a wrong published antenna coordinate causes a position error just as a wrong delay does. Annex 10 guidance is to survey and publish the DME position separately if it is more than 30 m (100 ft) from a collocated VOR.</p></div>
<p class="src">Source: ICAO Annex 10 Vol I, 3.5.4.5 and 3.5.5.4; Attachment C 7.2.3.3. RSS is valid only for independent errors.</p>` },
    { id: 'monitor', title: 'Monitoring and executive action', minutes: 14, html: `
<p>Nothing in the aircraft can detect a wrong ground delay. The <strong>monitor</strong> exists to catch it. It acts as an interrogator at the station: it generates test interrogations, examines the replies, and compares them with limits.</p>
<h2>Two kinds of response</h2>
<div class="table-scroll"><table>
<tr><th>Parameter</th><th>Limit</th><th>Action</th></tr>
<tr><td>Reply delay</td><td>differs by 1 µs or more</td><td rowspan="2"><strong>Executive</strong> (standard): alert, switch off, bring up standby</td></tr>
<tr><td>Reply delay, with a landing aid</td><td>differs by 0.5 µs or more</td></tr>
<tr><td>Reply pulse spacing</td><td>differs by 1 µs or more</td><td><strong>Executive</strong> (recommended)</td></tr>
<tr><td>Transmit power</td><td>falls by 3 dB or more</td><td><strong>Indication</strong> at control point (recommended)</td></tr>
<tr><td>Receiver sensitivity</td><td>falls by 6 dB or more, other than from load limiting</td><td><strong>Indication</strong> at control point (recommended)</td></tr>
</table></div>
<p>Delay and spacing faults can give the pilot <em>wrong</em> information, so they demand executive action. Low power or sensitivity reduces range or availability but does not itself make distance wrong, so an indication is enough. Manufacturers and the FAA may set more executive parameters.</p>
<h2>Persistence</h2>
<p>A fault may persist briefly before the monitor acts, to ride through transients. This time is to be as low as practicable and must not exceed <strong>10 seconds</strong>. The monitor may trigger the transponder no more than 120 times per second, so as not to consume capacity.</p>
<div data-diagram="monitorSim"></div>
<div class="callout key"><span class="callout-title">Integrity and continuity</span><p>Tight limits and short delays improve <strong>integrity</strong> (no wrong guidance). They also raise the risk of unnecessary shutdowns, which hurts <strong>continuity</strong>. Monitor design balances the two.</p></div>
<p class="src">Source: ICAO Annex 10 Vol I, 3.5.4.7. FAA equipment uses limits from its own technical instructions and maintenance handbook.</p>` },
    { id: 'inspect', title: 'Ground checks and flight inspection', minutes: 10, html: `
<h2>On the ground</h2>
<p>Periodic checks use a calibrated test interrogator, a peak power meter, and the monitor's own readings. Typical measurements:</p>
<ul>
<li><strong>Reply delay</strong>, at several input levels, to confirm that delay does not change with signal strength</li>
<li><strong>Pulse parameters</strong>: rise, width, decay, spacing, and pair balance</li>
<li><strong>Peak power and spectrum</strong></li>
<li><strong>Sensitivity</strong>: the input level that gives 70% reply efficiency</li>
<li><strong>Decoder</strong> acceptance and rejection, and dead time</li>
<li><strong>Monitor</strong>: insert a known fault and verify that each alarm trips at its limit and within its time</li>
</ul>
<div class="callout warn"><span class="callout-title">Cable delay counts</span><p>Test leads add about 1.5 ns per foot (for typical cable at 66% velocity). A 100 ft lead is 0.15 µs, a third of the landing-aid limit. Normalize the setup before measuring delay.</p></div>
<h2>In flight</h2>
<p>Ground tests cannot show terrain shadowing, lobing or multipath. Flight inspection compares the indicated slant range with a reference position (slant range computed, not ground distance) and evaluates:</p>
<ul>
<li>range accuracy</li>
<li>coverage: signal strength and unlocks on orbits and radials</li>
<li>identification and its synchronization with the VOR or ILS</li>
<li>false locks and interference</li>
</ul>
<p>Reading the result: a <strong>constant</strong> error in all directions suggests reply delay or a wrong station coordinate datum. An error in <strong>one sector</strong> suggests multipath. An error that <strong>varies sinusoidally around an orbit</strong> suggests a horizontal position error in the published coordinates.</p>
<p class="src">For procedures and tolerances use Order 8200.1 (U.S. Standard Flight Inspection Manual), ICAO Doc 8071, and the equipment technical instruction book. These were not available for review when this lesson was written.</p>` },
  ],
  quiz: [
    { q: 'What is the interrogator error limit at 100 NM?', options: ['0.10 NM', '0.17 NM', '0.25 NM', '1.25 NM'], answer: 2, explain: '0.25% of 100 NM is 0.25 NM, which is greater than 0.17 NM.' },
    { q: 'Independent 95% errors of 0.3 NM and 0.4 NM combine by RSS to:', options: ['0.1 NM', '0.35 NM', '0.5 NM', '0.7 NM'], answer: 2, explain: '√(0.09 + 0.16) = 0.5 NM.' },
    { q: 'For a DME with a landing aid, executive action occurs when reply delay differs by:', options: ['0.25 µs or more', '0.5 µs or more', '1 µs or more', '2 µs or more'], answer: 1, explain: '0.5 µs (75 m) with a landing aid, 1 µs otherwise.' },
    { q: 'Under the Annex 10 recommendations, a 3 dB fall in transmit power calls for:', options: ['immediate shutdown', 'transfer to standby', 'an indication at a control point', 'no response'], answer: 2, explain: 'Power loss reduces range, not accuracy, so an indication is recommended rather than executive action.' },
    { q: 'What is the longest time a monitored fault may persist before action?', options: ['1 s', '4 s', '10 s', '40 s'], answer: 2, explain: 'As low as practicable, and never more than 10 s.' },
    { q: 'Why does a wrong delay demand executive action?', options: ['It overloads the transmitter', 'The aircraft cannot detect it', 'It stops the ident', 'It raises squitter'], answer: 1, explain: 'A delay error produces believable but wrong distance in every aircraft.' },
    { q: 'Flight inspection finds range error that varies sinusoidally around an orbit. What is the likely cause?', options: ['A reply delay offset', 'Low transmitter power', 'A horizontal error in published coordinates', 'Excessive squitter'], answer: 2, explain: 'A displaced reference point makes the error positive on one side and negative on the other. A delay offset would be constant.' },
    { q: 'You measure reply delay through an extra 100 ft of cable (66% velocity) without correction. The error is about:', options: ['0.015 µs', '0.15 µs', '1.5 µs', '15 µs'], answer: 1, explain: 'About 1.5 ns/ft × 100 ft = 0.15 µs.' },
  ],
});
