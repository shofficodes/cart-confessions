# Decisions

| Date | Decision | Reason |
|---|---|---|
| 2026-12-26 | One `index.html` with hash routes instead of one HTML file per page | Imported data lives in memory only. Loading another page would delete it. |
| 2026-12-26 | Charts as own SVG templates, no chart library | The design needs four simple chart types. No dependency, no inline styles, compatible with the strict Content Security Policy. |
| 2026-12-26 | Bar geometry in SVG percentages | Bars scale with the layout without recalculation in JavaScript. |
| 2026-12-26 | Phones in landscape use the same HTML as swipeable panes (CSS scroll snap) | The design shows separate screens for this format. One markup avoids duplicated content. |
| 2026-12-26 | Quarters, number of items and top lists added to the design | The README announces them, the design does not contain them. They use existing components. |
| 2026-12-26 | Footer with legal links on every view | The design shows it on the start view only. Privacy notice and imprint must be reachable from everywhere. |
| 2026-12-26 | Own readers for ZIP and CSV instead of fflate and Papa Parse | Browsers unpack ZIP content natively (`DecompressionStream`). Reading the ZIP directory first means that only the needed files are opened. Both readers are small, work on streams and add no dependency. |
| 2026-12-26 | Import on the main thread in small parts instead of a web worker | The Content Security Policy of the page does not apply to a worker loaded from a file. 100,000 rows cause no long task in Chromium. |
| 2026-12-26 | Tests in `src/tests/` with the test runner of Node.js | No packages to install, not needed to run the app. |
