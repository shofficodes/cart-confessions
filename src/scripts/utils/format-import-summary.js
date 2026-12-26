import { formatMoney } from "./format-money.js";

const PENDING_NOTE = "Die Diagramme folgen im nächsten Entwicklungsschritt.";

/**
 * Formats a number with its noun.
 * @param {number} count - Number.
 * @param {string} singular - Noun for one.
 * @param {string} plural - Noun for all other numbers.
 * @returns {string} Text such as "1.400 Artikel".
 */
function formatCount(count, singular, plural) {
	return `${count.toLocaleString("de-DE")} ${count === 1 ? singular : plural}`;
}

/**
 * Formats the spending in one currency.
 * @param {{currency: string, totals: object}} spending - Totals of one currency.
 * @returns {string} Sentence with the net spending and its parts.
 */
function formatSpending({ currency, totals }) {
	const format = (cents) => formatMoney(cents, currency);
	const orders = formatCount(totals.orderCount, "Bestellung", "Bestellungen");
	return [
		`${format(totals.net)} für ${orders}:`,
		`Bestellwert ${format(totals.ordered)},`,
		`abzüglich Stornos ${format(totals.cancelled)}`,
		`und Erstattungen ${format(totals.refunded)}.`,
		totals.digitalNet > 0 ? `Davon digital ${format(totals.digitalNet)}.` : "",
	]
		.filter(Boolean)
		.join(" ");
}

/**
 * Summarizes an import in plain German, without any product or order data.
 * @param {{spending: object[], skippedRows: number}} result - Totals per currency and the number
 * of rows that could not be read.
 * @returns {string} Text for the process view.
 */
export function formatImportSummary({ spending, skippedRows }) {
	const skipped = formatCount(skippedRows, "unvollständige Zeile", "unvollständige Zeilen");
	return [
		...spending.map(formatSpending),
		skippedRows > 0 ? `${skipped} übersprungen.` : "",
		PENDING_NOTE,
	]
		.filter(Boolean)
		.join(" ");
}
