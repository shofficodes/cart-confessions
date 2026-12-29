import { UNNAMED_PRODUCT } from "../config.js";
import { getSum } from "../utils/amounts.js";
import { formatDay } from "../utils/format-date.js";
import { formatMoney } from "../utils/format-money.js";
import { formatCount } from "../utils/format-number.js";

/**
 * Describes an item.
 * @param {import("./build-purchases.js").Purchase} item - Item of an order.
 * @returns {(string|false)[]} Category and, if they apply, number of pieces, cancellation, refund.
 */
export function getItemNotes({ category, quantity, isCancelled, refunded, currency }) {
	return [
		category,
		quantity > 1 && `${quantity} Stück`,
		isCancelled && "storniert",
		refunded > 0 && `${formatMoney(refunded, currency)} erstattet`,
	];
}

/**
 * Formats an item of the order. The value is the original one, refunds are named below.
 * @param {import("./build-purchases.js").Purchase} item - Item of the order.
 * @returns {{name: string, value: string, detail: string}} List entry.
 */
function getItemEntry(item) {
	return {
		name: item.productName || UNNAMED_PRODUCT,
		value: formatMoney(item.ordered, item.currency),
		detail: getItemNotes(item).filter(Boolean).join(" · "),
	};
}

/**
 * Shows how the cost of the order is calculated.
 * @param {object[]} items - Items of the order.
 * @param {string} currency - Currency code.
 * @returns {{label: string, value: string}[]} Sums, without cancellations and refunds of zero.
 */
function getSums(items, currency) {
	const cancelled = getSum(
		items.filter(({ isCancelled }) => isCancelled),
		"ordered",
	);
	const refunded = getSum(items, "refunded");
	return [
		{ label: "Bestellwert", value: getSum(items, "ordered") },
		...(cancelled > 0 ? [{ label: "Storniert", value: -cancelled }] : []),
		...(refunded > 0 ? [{ label: "Erstattet", value: -refunded }] : []),
		{ label: "Ausgegeben", value: getSum(items, "net") },
	].map(({ label, value }) => ({ label, value: formatMoney(value, currency) }));
}

/**
 * Builds the overview of an order.
 * @param {object[]} purchases - All purchases in chronological order.
 * @param {string} orderId - Order that is part of the purchases.
 * @param {string} currency - Currency code.
 * @returns {{title: string, summary: string, entries: object[], sums: object[]}} Formatted order.
 */
export function getOrderDetails(purchases, orderId, currency) {
	const items = purchases.filter(
		(item) => item.orderId === orderId && item.currency === currency && !item.isRefundOnly,
	);
	const count = getSum(items, "quantity");
	const content = count > 0 ? formatCount(count, "Artikel", "Artikel") : "Storniert";
	return {
		title: `Bestellung vom ${formatDay(items[0].orderedAt)}`,
		summary: `${content} · Bestellnummer ${orderId}`,
		sums: getSums(items, currency),
		entries: items.sort((a, b) => b.ordered - a.ordered).map(getItemEntry),
	};
}
