import { UNNAMED_PRODUCT } from "../config.js";

/**
 * @typedef {import("./build-purchases.js").Purchase} Purchase
 * @typedef {import("./select-purchases.js").Selection} Selection
 * @typedef {import("../utils/table-types.js").Column} Column
 */

/** Columns of the order sheet and the CSV file. No address, payment or contact data. */
export const ORDER_COLUMNS = [
	{ title: "Datum", type: "date", width: 12 },
	{ title: "Bestellnummer", type: "text", width: 23 },
	{ title: "Artikel", type: "text", width: 60 },
	{ title: "Kategorie", type: "text", width: 26 },
	{ title: "Menge", type: "count", width: 10 },
	{ title: "Einzelpreis", type: "money", width: 15 },
	{ title: "Bestellwert", type: "money", width: 15 },
	{ title: "Erstattet", type: "money", width: 14 },
	{ title: "Gesamt", type: "money", width: 14 },
	{ title: "Status", type: "text", width: 28 },
];

/** Columns of the CSV file. */
export const CSV_COLUMNS = [...ORDER_COLUMNS, { title: "Währung", type: "text", width: 10 }];

const REFUND_COLUMNS = [
	...ORDER_COLUMNS.slice(0, 4),
	{ title: "Art", type: "text", width: 28 },
	{ title: "Bestellwert", type: "money", width: 15 },
	{ title: "Abgezogen", type: "money", width: 15 },
];

/**
 * Describes how much of an item was refunded.
 * @param {Purchase} purchase - Purchase.
 * @returns {string} Status, empty without a refund.
 */
function getRefundStatus({ isRefundOnly, refunded, ordered }) {
	if (isRefundOnly) {
		return "Erstattung ohne Bestellung";
	}
	if (refunded === 0) {
		return "";
	}
	return refunded < ordered ? "Teilweise erstattet" : "Erstattet";
}

/**
 * Returns the cells that describe an item.
 * @param {Purchase} purchase - Purchase.
 * @returns {(string|number)[]} Date, order number, product and category.
 */
function getItemCells({ orderedAt, orderId, productName, category }) {
	return [orderedAt, orderId, productName || UNNAMED_PRODUCT, category];
}

/**
 * Lists all items that were not cancelled, so that the column "Gesamt" adds up to the spending in
 * the dashboard.
 * @param {Selection} selection - Selected purchases.
 * @returns {{columns: Column[], rows: (string|number|null)[][]}} Table.
 */
export function getOrderTable({ items }) {
	const rows = items
		.filter(({ isCancelled }) => !isCancelled)
		.map((purchase) => {
			const { quantity, ordered, refunded, net } = purchase;
			const price = quantity > 0 ? Math.round(ordered / quantity) : null;
			const status = getRefundStatus(purchase) || "Bestellt";
			return [...getItemCells(purchase), quantity, price, ordered, refunded, net, status];
		});
	return { columns: ORDER_COLUMNS, rows };
}

/**
 * Lists cancelled and refunded items.
 * @param {Selection} selection - Selected purchases.
 * @returns {{columns: Column[], rows: (string|number)[][]}} Table.
 */
export function getRefundTable({ items }) {
	const rows = items
		.filter(({ isCancelled, refunded }) => isCancelled || refunded !== 0)
		.map((purchase) => {
			const { isCancelled, ordered, refunded } = purchase;
			const kind = isCancelled ? "Storniert" : getRefundStatus(purchase);
			return [...getItemCells(purchase), kind, ordered, isCancelled ? ordered : refunded];
		});
	return { columns: REFUND_COLUMNS, rows };
}

/**
 * Lists the orders for a CSV file. The currency gets its own column because amounts are plain
 * numbers there.
 * @param {Selection} selection - Selected purchases.
 * @returns {{columns: Column[], rows: (string|number|null)[][]}} Table.
 */
export function getCsvTable(selection) {
	const { rows } = getOrderTable(selection);
	const { currency } = selection.filter;
	return { columns: CSV_COLUMNS, rows: rows.map((row) => [...row, currency]) };
}
