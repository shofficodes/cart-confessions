const PENDING_NOTE =
	"Berechnungen und Diagramme folgen in einem der nächsten Entwicklungsschritte.";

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
 * Formats the years covered by the orders.
 * @param {{orderedAt: number}[]} orders - Order items, at least one.
 * @returns {string} Text such as "2012 bis 2026".
 */
function formatYears(orders) {
	const years = orders.map(({ orderedAt }) => new Date(orderedAt).getFullYear());
	const first = years.reduce((a, b) => Math.min(a, b));
	const last = years.reduce((a, b) => Math.max(a, b));
	return first === last ? `${first}` : `${first} bis ${last}`;
}

/**
 * Summarizes an import in plain German, without any product or order data.
 * @param {{orders: object[], refunds: object[], skippedRows: number}} result - Import result.
 * @returns {string} Text for the process view.
 */
export function formatImportSummary({ orders, refunds, skippedRows }) {
	const orderCount = new Set(orders.map(({ orderId }) => orderId)).size;
	const items = formatCount(orders.length, "Position", "Positionen");
	const total = formatCount(orderCount, "Bestellung", "Bestellungen");
	const refundCount = formatCount(refunds.length, "Erstattung", "Erstattungen");
	const skipped = formatCount(skippedRows, "unvollständige Zeile", "unvollständige Zeilen");
	return [
		`${items} aus ${total} (${formatYears(orders)}) und ${refundCount} gefunden.`,
		skippedRows > 0 ? `${skipped} übersprungen.` : "",
		PENDING_NOTE,
	]
		.filter(Boolean)
		.join(" ");
}
