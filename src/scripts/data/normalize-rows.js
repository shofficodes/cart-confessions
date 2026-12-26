import { parseAmount, parseQuantity } from "../utils/parse-amount.js";
import { parseDate } from "../utils/parse-date.js";

const MISSING_VALUE = /^(not available|not applicable|n\/a|null)?$/i;

/** Converts cell texts. Every function returns null for missing or invalid values. */
const PARSERS = {
	amount: parseAmount,
	code: (text) => text?.toUpperCase() ?? null,
	date: parseDate,
	firstDate: (text) => parseDate(text?.split(" and ")[0] ?? null),
	isCancelled: (text) => /^cancell?ed$/i.test(text ?? ""),
	isCompleted: (text) => /^(completed)?$/i.test(text ?? ""),
	name: (text) => text ?? "",
	quantity: parseQuantity,
	text: (text) => text,
};

const RECORD_TYPES = {
	orders: {
		required: ["orderId", "orderedAt", "currency", "total"],
		fields: {
			orderId: "text",
			orderedAt: "date",
			shippedAt: "firstDate",
			productName: "name",
			asin: "text",
			department: "text",
			quantity: "quantity",
			currency: "code",
			unitPrice: "amount",
			unitTax: "amount",
			shipping: "amount",
			discount: "amount",
			total: "amount",
			isCancelled: "isCancelled",
			website: "text",
		},
	},
	digitalRows: {
		required: ["orderId", "orderedAt", "currency", "amount"],
		fields: {
			orderId: "text",
			itemId: "text",
			orderedAt: "date",
			productName: "name",
			asin: "text",
			quantity: "quantity",
			currency: "code",
			amount: "amount",
			isCancelled: "isCancelled",
		},
	},
	refunds: {
		required: ["orderId", "refundedAt", "currency", "amount"],
		fields: {
			orderId: "text",
			refundedAt: "date",
			currency: "code",
			amount: "amount",
			quantity: "quantity",
			reason: "text",
			isCompleted: "isCompleted",
			website: "text",
		},
	},
};

/**
 * Converts a CSV row to a record. Only the columns named in the layout are read.
 * @param {string[]} cells - Cells of the row.
 * @param {{type: string, positions: Record<string, number>}} layout - Recognized file layout.
 * @param {string} decimalMark - Decimal separator for ambiguous amounts.
 * @returns {object|null} Record, null if a required value is missing or invalid.
 */
export function normalizeRow(cells, { type, positions }, decimalMark) {
	const { required, fields } = RECORD_TYPES[type];
	const record = {};
	for (const [field, parser] of Object.entries(fields)) {
		const text = (cells[positions[field]] ?? "").trim();
		record[field] = PARSERS[parser](MISSING_VALUE.test(text) ? null : text, decimalMark);
	}
	return required.every((field) => record[field] !== null) ? record : null;
}
