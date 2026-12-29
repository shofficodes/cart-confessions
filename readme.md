# Cart Confessions

Turn your Amazon data export (ZIP) into clear spending insights and an Excel file.
Runs 100% in your browser: no server, no tracking, no data ever leaves your device.

![Dashboard with total spending, orders, refunds and a chart of the spending per month](docs/img/dashboard.png)

<details>
<summary>More screenshots</summary>

![Export form with a choice of format, period and sheets](docs/img/export.png)

<img src="docs/img/phone.png" width="300" alt="Dashboard on a phone">

</details>

All data in the screenshots is invented. The user interface is in German.

## Why

Amazon lets you request a copy of your personal data, but what you get is a ZIP with hundreds of raw CSV files. Amazon itself offers no real overview of your own spending: no totals across years, no monthly trends, no breakdown by category or time of day.

This tool reads that export and turns it into a readable overview.

## Features

- Responsive interface for phones (portrait and landscape), tablets, laptops and large monitors
- Import of orders, digital orders and refunds from the Amazon ZIP file, its unpacked folder or `Order History.csv`, with progress, cancellation and helpful error messages
- Net spending with correct handling of cancellations and refunds ([how it is calculated](docs/data-model.md#spending))
- Spending per week, month, quarter and year, with a year filter, a custom date range and a currency filter
- Spending by category, based on Amazon's department field plus keyword matching where it is missing
- Shopping times by hour and weekday, most frequent and most expensive items, largest orders, with more entries on request and the items of each order
- Lists of all orders and items with search, sorting and filters for time, amount and category, and a ranking of the most expensive months
- Every chart as text or table for screen readers
- **Excel export (.xlsx)** with an overview, all orders, refunds and one sheet per analysis ([contents](docs/data-model.md#export))
- **CSV export** of all orders with semicolons and decimal commas, as German spreadsheet programs expect
- Works offline once the page is loaded, as long as it stays open
- One click deletes all imported data
- Tested with up to 500,000 synthetic items ([measurements](docs/security.md#measured-performance))
- Both exports use the same filters and totals as the dashboard and contain no addresses, payment details or email addresses

## How to use it

1. **Request your data.** Go to Amazon's [request page](https://www.amazon.de/hz/privacy-central/data-requests/preview.html) or open "Mein Konto" > "Deine Daten verwalten" > "Deine Daten anfordern". The app explains every step for iPhone, iPad, Android, Windows and Mac. Amazon emails you a download link, which can take a few days.
2. **Download the export.** You do not have to unpack the ZIP file. If your browser already did, use the folder.
3. **Choose the file or folder** in the app or drop it there. Browsers may ask whether you want to "upload" the folder. This is their standard question, nothing leaves your device.
4. **Explore** the dashboard and filter by year, period or currency.
5. **Export** the result as Excel or CSV file.

## Supported files

| File | Content |
|---|---|
| ZIP file from Amazon | All files below. Other files in the ZIP are not opened |
| Unpacked folder | The same files, in any subfolder. Computers only, phones use the ZIP file |
| `Order History.csv` | Physical orders. Also with the older column names `Quantity` and `Total Owed` |
| `Digital Content Orders.csv` | Digital orders |
| `Refund Details.csv` | Refunds, only together with orders in one ZIP file or folder |

Files are recognized by their English column names, not by their path. The import was checked against one real export. Exports from other countries can differ and are untested.

## Voluntary support

The app is free. "Spend me a Coffee" opens a public Stripe Payment Link for a voluntary tip in a new tab. The link and its limits are set in [`src/scripts/config.js`](src/scripts/config.js): `SUPPORT_LIMITS` must match the limits of the Payment Link, and an empty `SUPPORT_LINK` switches payments off. Never put API keys in this repository.

## Privacy by design

Your Amazon export contains sensitive data such as addresses, payment details and order history. This project is built so that you do not have to trust it, because you can verify it yourself:

- **No backend.** The app is a static website. Your ZIP is opened and processed locally in your browser.
- **No external requests.** Fonts, icons and all code are part of this repository. Nothing is loaded from third-party servers, and there are no analytics, cookies or trackers.
- **Enforced by the browser.** A strict Content Security Policy (`connect-src 'none'`) blocks scripts from opening network connections.
- **No storage.** Imported data is kept in memory only and is gone when you delete it, close the page or reload it.
- **Fully readable source.** Every line of code that runs on the website is in this repository.

See [how to check this yourself](docs/security.md#check-it-yourself) and the [limits of the protection](docs/security.md#limits).

## Local development

There is no build step and nothing to install. The app uses JavaScript modules, so it needs a local web server. Start it inside this project folder and never in a parent folder that contains private data:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8000/>.

The tests need Node.js 22 or newer and use invented data only:

```sh
node --test "src/tests/*.test.js"
```

They cover file formats, damaged and manipulated files, cancellations, refunds, currencies, time zones, filters, both exports and the privacy rules. The expected values are calculated independently of the app.

## Browser support

Import and export need Chrome or Edge 103, Firefox 113, Safari 16.4 or newer.

Tested with Chromium 159, Firefox 162 and WebKitGTK 2.52 on Linux. WebKitGTK uses the same engine as Safari but does not replace a test on Apple devices.

## Known limitations

- Reloading or closing the page deletes the data, and you have to choose the file again. This is intended.
- Many categories are estimated from the product name and marked as such. Items without a match appear as "Nicht zugeordnet".
- Amounts are what Amazon lists as charged. Currencies are never converted.
- Exported files were checked with LibreOffice, but not with Microsoft Excel, Numbers or Google Sheets.
- Not tested on real phones, in Safari or with a screen reader.

## Project structure

```
index.html        the application, all views
assets/           fonts, icons, favicon, social media preview
docs/             changelog, decisions, data model, security, publishing, asset licenses
src/scripts/      main.js, components, data, templates, utils
src/tests/        automated tests with synthetic data
src/styles/       main.css, base, layout, components, pages, utilities
```

See the [changelog](docs/CHANGELOG.md), the [technical decisions](docs/decisions.md), the [data model](docs/data-model.md), [privacy and security](docs/security.md), [publishing](docs/publishing.md) and the [asset licenses](docs/asset-licenses.md).

## Deviations from the Rivusbuild conventions

- **One HTML file with hash routes** instead of pages in `src/statics/`: imported data lives in memory only, and loading another page would delete it.
- **Additional media queries** for phones in landscape orientation (`max-height: 500px`, compact step at 720 px wide) and component steps at 343, 360, 560, 680, 920 and 960 px: required by the design.
- **No `robots.txt`, `sitemap.xml` and `404.html`:** the app has one page in a subdirectory of `github.io`, where search engines ignore the first two. GitHub shows its own error page.
- **README in English only:** specified for this project.

## Tech

Plain HTML, CSS and JavaScript. No build step, no framework, no server and no third-party libraries. The only third-party files are the fonts [Inter and Space Grotesk](docs/asset-licenses.md) (SIL Open Font License 1.1).

## License

Source available under the [PolyForm Strict License 1.0.0](https://polyformproject.org/licenses/strict/1.0.0). You may read and verify the code and use it for noncommercial purposes. Modification and redistribution are not permitted.

This project is not affiliated with or endorsed by Amazon.
