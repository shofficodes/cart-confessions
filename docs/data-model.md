# Data model

How the app reads an Amazon export. The columns were taken from a German export created in 2026.

## File detection

The app reads the first row of every CSV file and compares the column names. File and folder names are not relevant. Everything else in the ZIP stays unread.

| Type | Required columns | Usual path |
|---|---|---|
| Orders | Order ID, Order Date, Product Name, Original Quantity (or Quantity), Currency, Total Amount (or Total Owed) | `Your Amazon Orders/Order History.csv` |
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

## Limits

| Limit | Value |
|---|---|
| Unpacked size of the relevant files | 256 MiB |
| Compression ratio of files above 1 MiB | 200:1 |
| ZIP directory | 32 MiB |
