import { createZip } from "./create-zip.js";

export const ORDER_FILE = "All Data Categories/Your Amazon Orders/Order History.csv";
export const REFUND_FILE = "All Data Categories/Your Returns & Refunds/Refund Details.csv";

const ORDER_ROW = {
	ASIN: "B000000001",
	"Billing Address": "Musterweg 1, 12345 Musterstadt",
	Currency: "EUR",
	Department: "Not Available",
	"Order Date": "2025-03-01T18:30:00Z",
	"Order ID": "000-0000000-0000001",
	"Order Status": "Closed",
	"Original Quantity": "1",
	"Product Name": "Beispielartikel",
	"Ship Date": "2025-03-02T08:00:00Z",
	"Shipping Charge": "0",
	"Total Amount": "11.9",
	"Total Discounts": "0",
	"Unit Price": "10",
	"Unit Price Tax": "1.9",
	Website: "Amazon.de",
};

const REFUND_ROW = {
	"Creation Date": "2025-03-10T10:00:00Z",
	Currency: "EUR",
	"Order ID": "000-0000000-0000001",
	"Payment Status": "Completed",
	Quantity: "1",
	"Refund Amount": "11.9",
	"Refund Date": "2025-03-11T10:00:00.123Z",
	"Reversal Reason": "Customer return",
	Website: "Amazon.de",
};

/**
 * Writes rows as CSV with the quoting rules of RFC 4180.
 * @param {object[]} rows - Rows with the same keys.
 * @param {string} [delimiter] - Character between two cells.
 * @returns {string} CSV text with header.
 */
export function createCsv(rows, delimiter = ",") {
	const lines = [Object.keys(rows[0]), ...rows.map((row) => Object.values(row))];
	const quote = (value) => `"${String(value).replaceAll('"', '""')}"`;
	return `${lines.map((cells) => cells.map(quote).join(delimiter)).join("\n")}\n`;
}

/**
 * Creates an order history with invented data.
 * @param {object[]} changes - Values that differ from the default row, one object per row.
 * @param {string} [delimiter] - Character between two cells.
 * @returns {string} CSV text.
 */
export function createOrderCsv(changes, delimiter) {
	return createCsv(
		changes.map((change) => ({ ...ORDER_ROW, ...change })),
		delimiter,
	);
}

/**
 * Creates refund details with invented data.
 * @param {object[]} changes - Values that differ from the default row, one object per row.
 * @returns {string} CSV text.
 */
export function createRefundCsv(changes) {
	return createCsv(changes.map((change) => ({ ...REFUND_ROW, ...change })));
}

/**
 * Creates a file as the browser provides it.
 * @param {string|Buffer} content - File content.
 * @param {string} name - File name.
 * @returns {File} File object.
 */
export function createFile(content, name) {
	return new File([content], name);
}

/**
 * Creates an Amazon export as ZIP file.
 * @param {Record<string, string>} contents - Content per file path.
 * @returns {File} ZIP file.
 */
export function createExport(contents) {
	const files = Object.entries(contents).map(([name, content]) => ({ name, content }));
	return createFile(createZip(files), "export.zip");
}
