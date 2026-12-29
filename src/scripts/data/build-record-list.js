import { UNNAMED_PRODUCT } from "../config.js";
import { getSum } from "../utils/amounts.js";
import { formatDay } from "../utils/format-date.js";
import { formatMoney } from "../utils/format-money.js";
import { formatCount } from "../utils/format-number.js";
import { getItemNotes } from "./build-order-details.js";
import { findRecords } from "./find-records.js";

/** Describe the content of a record. */
const NOTE_GETTERS = {
	orders: (items) => {
		const { currency, isCancelled } = items[0];
		const count = getSum(items, "quantity");
		const refunded = getSum(items, "refunded");
		return [
			count > 0 && formatCount(count, "Artikel", "Artikel"),
			isCancelled && "storniert",
			refunded > 0 && `${formatMoney(refunded, currency)} erstattet`,
		];
	},
	items: ([item]) => getItemNotes(item),
};

/** Count the records. The number of pieces matches the key figure of the dashboard. */
const COUNT_GETTERS = {
	orders: (records) => formatCount(records.length, "Bestellung", "Bestellungen"),
	items: (records) => {
		const pieces = records.reduce((sum, { items }) => sum + items[0].quantity, 0);
		const entries = formatCount(records.length, "Eintrag", "Einträge");
		return pieces > 0 ? `${formatCount(pieces, "Artikel", "Artikel")} · ${entries}` : entries;
	},
};

/**
 * Formats a record.
 * @param {{items: object[], match: object, value: number}} record - Search result.
 * @param {"orders"|"items"} kind - What the record stands for.
 * @returns {object} List entry that leads to its order.
 */
function getRecordEntry({ orderedAt, items, match, value }, kind) {
	const { orderId, currency, productName } = match;
	const others = items.length > 1 ? ` + ${items.length - 1} weitere` : "";
	const notes = NOTE_GETTERS[kind](items).filter(Boolean);
	return {
		...{ orderId, currency },
		name: `${productName || UNNAMED_PRODUCT}${others}`,
		value: formatMoney(value, currency),
		detail: [formatDay(orderedAt), ...notes].join(" · "),
	};
}

/**
 * Builds the list of orders or items.
 * @param {object[]} purchases - All purchases in chronological order.
 * @param {"orders"|"items"} kind - What a record stands for.
 * @param {import("./find-records.js").RecordFilter} filter - Filter of the list.
 * @returns {{total: number, status: string, getEntries: (length: number) => object[]}} List. Only
 * the entries that are shown are formatted.
 */
export function getRecordList(purchases, kind, filter) {
	const records = findRecords(purchases, kind, filter);
	const sum = formatMoney(getSum(records, "value"), filter.currency);
	return {
		total: records.length,
		status: `${COUNT_GETTERS[kind](records)} · zusammen ${sum}`,
		getEntries: (length) => records.slice(0, length).map((record) => getRecordEntry(record, kind)),
	};
}
