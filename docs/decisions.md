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
| 2026-12-26 | `Total Amount` is the only source for the value of an item | It is the amount that Amazon states as charged. A calculation from unit price, shipping and discount differs for a third of the examined items. |
| 2026-12-26 | Refunds reduce the spending at the time of the order | A month shows what its purchases finally cost. Otherwise returns create negative months. |
| 2026-12-26 | Digital orders count as spending and are shown separately | They cost money like all other orders. The separate figure keeps the total comparable with the order history. |
| 2026-12-26 | Few but reliable keywords for categories | A missing category is visible, a wrong one is not. |
| 2026-12-26 | Exact values in a text line below the chart instead of a floating tooltip | Works with mouse and touch, needs no inline styles and covers nothing. |
| 2026-12-26 | Every chart has a text alternative, larger ones also a table | Screen readers and keyboard users get the same values. |
| 2026-12-26 | Long charts scroll sideways and start with the most recent period | Ten years of weeks do not fit on a phone. |
| 2026-12-26 | The dashboard opens directly after the import | The progress view has nothing more to show. "Back" leads to the start view. |
| 2026-12-26 | Custom range, currency filter and balance line added to the design | The design only contains years. Several currencies must not be mixed, and the balance line shows how the total is calculated. |
| 2026-12-26 | Own writer for Excel files instead of ExcelJS or SheetJS | An `.xlsx` file is a ZIP archive with XML files, and browsers compress natively (`CompressionStream`, same minimum versions as the import). The export needs few features. The usual libraries weigh several hundred kilobytes, and the free edition of SheetJS writes no cell styles. |
| 2026-12-26 | Fixed values instead of formulas in the workbook | The totals match the dashboard in every program, and the file works without a security warning. |
| 2026-12-26 | Columns "Bestellwert" and "Erstattet" added to the order sheet | The design contains only the total. With both columns every row shows how its total is calculated. |
| 2026-12-26 | Cancelled items only on their own sheet | They cost nothing. The order sheet adds up to the spending without a filter. |
| 2026-12-26 | Sheets "Übersicht" and "Wochentage" and a currency choice added to the design | The overview explains the totals. Several currencies must not be mixed. |
| 2026-12-26 | No service worker | The loaded page already works offline. A service worker would only add offline reloads, but also a cache that can deliver outdated versions. |
| 2026-12-26 | Data is deleted without a confirmation | Nothing is lost: the original file is still on the device and can be chosen again. |
| 2026-12-26 | Results per list are cached (`getCached`) | Key figures, charts and rankings need the same orders. Reusing them made filter changes about three times faster with 100,000 items. The cache ends with its list. |
| 2026-12-26 | Voluntary support through a Stripe Payment Link | It needs no backend, no key and no script. The app only contains a normal link, so the Content Security Policy stays unchanged. |
| 2026-12-26 | One button to Stripe instead of the four payment buttons of the design | A Payment Link shows the payment methods on its own page. Buttons for a certain method would promise something the link cannot do. |
| 2026-12-26 | "Trinkgeld" instead of "Spende" | Stripe requires a specific charitable purpose for donations and a provided good or service for tips. The app offers a service. |
| 2026-12-27 | Name "Cart Confessions" instead of "Amazon Data Converter" | "Amazon" is a trademark and should not be part of the project name or the address. The texts still name Amazon where they describe which export the app reads. |
| 2026-12-27 | Tips between 3 € and 100 € | Fees take a large share of smaller amounts. The upper limit keeps typing errors and disputes small. |
| 2026-12-27 | GitHub Pages publishes the branch directly, with an empty `.nojekyll` file | The app has no build step. The file tells GitHub to deliver all files unchanged. |
| 2026-12-29 | Buttons for more entries in categories and rankings, not part of the design | The dashboard answers more questions without an export. Rankings grow by ten entries, so the page stays fast and readable with long lists. |
| 2026-12-29 | Largest orders open in a dialog, not part of the design | The dashboard keeps its state and position. The order is removed from the page when the dialog closes. |
| 2026-12-29 | Folders through `webkitdirectory` and drag-and-drop instead of `showDirectoryPicker` | Works in Chrome, Edge, Firefox and Safari. Some browsers ask about an "upload", so the start view explains this question. |
| 2026-12-29 | All orders and items as views inside the app instead of a new browser tab | The data only exists in the memory of the open page. A new tab would start empty or need browser storage. |
| 2026-12-29 | Search ignores order IDs for words with fewer than 7 characters | Short numbers such as "100" appear in many order IDs and would hide the matching products. |
| 2026-12-29 | Detailed instructions in a dialog, not part of the design | The start view stays short, and inexperienced visitors get one action per step. A direct link avoids the long way through the account. Labels of Amazon are only quoted where a source confirms them, because they change. |
