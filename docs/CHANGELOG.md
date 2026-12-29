# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.0.0] - 2026-12-27

### Added

- Responsive application layout with start, processing, error, dashboard, export and privacy views
- Pane navigation for phones in landscape orientation
- Step-by-step instructions for requesting the data on iPhone, iPad, Android, Windows and Mac, in the browser or the Amazon app
- File selection and drag-and-drop with a check of the file type
- Import of orders and refunds from an Amazon ZIP file, its unpacked folder or a single CSV file
- Import progress, cancellation and error messages with suggestions
- Protection against damaged, manipulated and extremely compressed ZIP files
- Import of digital orders
- Calculation of net spending with cancellations, refunds and separate currencies
- Analyses per week, month, quarter, year, weekday, hour and category, and rankings of items and orders
- Categories from Amazon's department, ISBN and keywords, with estimates marked
- Dashboard with key figures, trend, categories, shopping times, weekdays, running total and rankings
- More entries for categories and rankings directly on the dashboard
- Overview of each order with its items, cancellations and refunds
- Lists of all orders and all items with search, sorting and filters for time, amount, category and currency
- Table of the most expensive months
- Filters for year, custom date range and currency
- Exact values below the charts and as tables
- Automated tests with synthetic data
- Excel export with overview, orders, refunds, periods, categories, shopping times and rankings
- CSV export with semicolons and decimal commas for German spreadsheets
- Protection against formulas in imported texts
- Export form with period, currency, sheets and live summary
- Support dialog with suggested and custom amounts that opens a Stripe Payment Link
- Self-hosted fonts and icons
- Button that deletes all imported data from memory and page
- Guide for checking that the data stays on the device, and documented limits
- Content Security Policy that blocks scripts from opening network connections
- Preview image for links in social media and icon for the home screen

### Fixed

- Headings of the export form sat on the card border in WebKit
- Header wrapped and overflowed between 481 and 680 px
- A file chosen before the scripts had loaded was ignored
- Reloading the dashboard or the export led to an empty view instead of the start view
- Scrollbar covered the year filter on phones in landscape orientation
