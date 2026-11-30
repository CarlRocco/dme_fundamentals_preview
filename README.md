# DME Fundamentals: course site

A self-paced course on Distance Measuring Equipment theory for FAA engineers and technicians. Plain HTML, CSS and JavaScript with no build step and no dependencies. It is a sibling of `ils_fundamentals` and shares its course engine design.

## Run it

```
python -m http.server 8124
```

Then open http://localhost:8124. Run the checks with `node tests/check.js`.

## Structure

| Path | Purpose |
|---|---|
| `js/app.js` | Router, progress (localStorage), lessons, quizzes, exam, certificate |
| `js/util.js` | DOM/SVG helpers, controls, canvas charts |
| `js/model.js` | All DME math, with no DOM, so it can be tested |
| `js/diagrams/*.js` | Interactive diagrams |
| `js/content/moduleN.js` | Lessons and quiz questions |
| `tests/check.js` | Checks math against published values, and content structure |

To add content, follow the pattern in any `moduleN.js`. A diagram is placed with `<div data-diagram="name"></div>`. Quiz options are shuffled at display time, so do not write options that refer to position ("all of the above").

## Sources and review status

Read directly while writing the course:

- **ICAO Annex 10 Vol I, 8th ed. (July 2023)**, 3.5 and Attachment C 7: most numeric values (copy published by the Swiss regulator FOCA)
- **AIM 1-1-8**, via a third-party copy (faraim.org): service volumes
- Rohde & Schwarz 1GP74; EUROCAE WG-107 ED-57 briefing (Oct 2025)

**Not read** (faa.gov refused automated access). An SME should check the course against these before formal use:

- Order 6820.14 (DME siting), Order 8200.1 (flight inspection), and DME maintenance handbook and equipment instruction books. FAA monitor limits may differ from Annex 10.
- AC 90-100A and ICAO Doc 9613: the DME/DME error formula and 30°–150° limits (Module 7) are from general knowledge
- NextGen DME station count (Module 7), from a search summary of a 2024 FAA briefing
- Also from general knowledge: SDES/LDES behavior, avionics memory, TACAN power, flight inspection interpretation, vertical lobing model

Progress is stored per browser. There is no server or LMS integration.
