# Data model

How the app reads an Amazon export. The columns were taken from a German export created in 2026.

## File detection

The app reads the first row of every CSV file and compares the column names. File and folder names are not relevant. Everything else in the ZIP or folder stays unread. ZIP files inside a folder are only read if it contains no CSV files.

| Type | Required columns | Usual path |
|---|---|---|
| Orders | Order ID, Order Date, Product Name, Original Quantity (or Quantity), Currency, Total Amount (or Total Owed) | `Your Amazon Orders/Order History.csv` |
| Digital orders | Order ID, Order Date, Digital Order Item ID, Transaction Amount, Price Currency Code | `Your Amazon Orders/Digital Content Orders.csv` |
| Refunds | Order ID, Refund Date, Refund Amount, Currency | `Your Returns & Refunds/Refund Details.csv` |

`Quantity` and `Total Owed` are names of older exports. They are covered by synthetic tests only.

## Order items

One record per row. An order with several products has several rows with the same order ID.

| Field | Column | Notes |
|---|---|---|
| `orderId` | Order ID | Required |
| `orderedAt` | Order Date | Required, milliseconds in UTC |
| `shippedAt` | Ship Date | First date if an item was sent in two parcels |
| `productName` | Product Name | |
| `asin` | ASIN | |
| `department` | Department | Often missing |
| `quantity` | Original Quantity | 0 for cancelled items |
| `currency` | Currency | Required |
| `unitPrice`, `unitTax` | Unit Price, Unit Price Tax | Per piece |
| `shipping`, `discount` | Shipping Charge, Total Discounts | Discounts are negative |
| `total` | Total Amount or Total Owed | Required |
| `isCancelled` | Order Status | True for "Cancelled" |
| `website` | Website | |

## Refunds

| Field | Column | Notes |
|---|---|---|
| `orderId` | Order ID | Required |
| `refundedAt` | Refund Date | Required, milliseconds in UTC |
| `currency` | Currency | Required |
| `amount` | Refund Amount | Required |
| `quantity` | Quantity | |
| `reason` | Reversal Reason | |
| `isCompleted` | Payment Status | True for "Completed" or a missing status |
| `website` | Website | |

## Rules

- Amounts are integers in hundredths of the currency. A third decimal place is rounded.
- "Not Available", "Not Applicable" and empty cells become `null`.
- Dates without time zone count as UTC. Dates with slashes are read as month/day/year.
- Rows without a required value are skipped and counted.
- Equal rows within one file are kept, because Amazon lists identical items one by one. Rows that another file already contained are dropped.
- Addresses, payment details, gift messages and tracking numbers are never copied into the data model.

## Spending

`getPurchases` turns the imported rows into purchases. `calculate-spending.js` derives every key figure and chart value from them, so all views share one definition:

**Net spending = order value − cancelled items − completed refunds**

- **Order value:** Amazon's `Total Amount` of an item is final. It already contains tax and discounts. Unit price, shipping and discount are never added to it. In the examined export the total did not include the listed shipping charge for about a third of the items, usually a few cents. Adding it would count money that Amazon does not list as charged.
- **Cancelled:** items with the status "Cancelled", and items with quantity 0 and total 0.
- **Refunds:** only completed refunds count. A return without a refund changes nothing.
- **Time of a refund:** a refund reduces the spending at the time of the order, not of the refund. This way a returned item does not appear as spending in one month and as income in another.
- **Assignment of a refund:** to the item with exactly the same value, otherwise to all items of the order in proportion to their value, without losing a cent.
- **Refund without a known order:** a separate negative entry at the refund date. Refunds of fully cancelled orders are ignored, because their value is already 0.
- **Digital orders:** they count as spending and are also shown separately. Amazon lists price and tax in separate rows, which are added up per item.
- **Number of orders:** orders with at least one item that was not cancelled.
- **Average and median order:** based on net spending per order.
- **Currencies:** always separate. Nothing is converted.
- **Time:** periods, weekdays and hours use the time zone of the browser. Weeks start on Monday.

## Dashboard

Dashboard and export use the same selection (`getSelection`): one currency and either all years, one calendar year or a custom range that includes both days.

- **Comparison with the previous year:** the last year in the export is usually incomplete. It is compared with the same part of the previous year, up to the day of the last purchase.
- **Averages per period:** only the time between the first and the last purchase counts, so months before the first order do not lower the average.
- **View by years:** with a selected year, the chart shows all years and highlights the selected one.
- **Running total:** always covers the complete order history in the selected currency.
- **Rounding:** charts show whole amounts, key figures and tables show cents. Calculations never use rounded values.
- **Negative periods:** the chart adds a mirrored lower half.

## Export

The export uses `getSelection` like the dashboard. The form starts with the period and currency of the dashboard. All sheets add up to the same net spending.

| Sheet | Content |
|---|---|
| Übersicht | Period, calculation of the net spending, key figures, rules |
| Bestellungen | One row per item that was not cancelled. The column "Gesamt" is order value − refund |
| Erstattungen und Stornos | Cancelled and refunded items with the deducted amount |
| Monate, Quartale, Wochen | Spending and orders per period, including periods without orders |
| Jahre | Spending, orders, average and change |
| Kategorien | Spending, share, number of items and the part with an estimated category |
| Wochentage, Einkaufszeiten | Spending and orders per weekday, orders per hour and weekday |
| Top-Listen | Up to 20 most frequent items, most expensive items and largest orders |

- **Unit price:** order value divided by quantity, rounded to cents.
- **Change of a year:** always compares the same days. For the last year and for a custom range that cuts a year, the previous year is cut in the same way.
- **CSV:** the rows of the sheet "Bestellungen" plus the currency. UTF-8 with byte order mark, semicolons, decimal commas, dates as DD.MM.YYYY.
- **Excel:** amounts, dates and shares are real numbers with a format. Dates are local days without time.
- **Formulas:** the export contains none. Imported texts that start with `=`, `+`, `-`, `@`, a tab or a line break stay text: Excel cells get the attribute "quote prefix", CSV cells start with an apostrophe. Numbers are not changed, so negative amounts stay numbers.
- **Not exported:** addresses, payment details, email addresses and the name of the imported file.

## Lists of orders and items

- A row is an order or one item of the export. The status "Alle ohne Stornos" shows the same number of orders and items as the key figures of the dashboard.
- **Amount:** net value after refunds. Cancelled items show their original value.
- **Search:** all words have to occur in the product names or categories of the row. Words with at least 7 characters are also compared with the order ID.
- Refunds without a matching order are not listed. They only reduce the spending of the dashboard, so the sums can differ.

## Categories

1. Amazon's department (`DEPARTMENT_CATEGORIES`)
2. Books by their ISBN, digital orders by their file
3. Keywords in the product name (`KEYWORD_RULES`), marked as estimated
4. "Nicht zugeordnet"

To extend the rules, edit `src/scripts/data/category-rules.js`. In the examined export 78% of the keyword estimates matched Amazon's department. The rules were adjusted with the same data, so other exports can be less accurate.

## Limits

| Limit | Value |
|---|---|
| Unpacked size of the relevant files | 256 MiB |
| Compression ratio of files above 1 MiB | 200:1 |
| ZIP directory | 32 MiB |
| Rows per Excel sheet | 1,048,576 |
| Characters per Excel cell | 32,767, longer texts are cut |
