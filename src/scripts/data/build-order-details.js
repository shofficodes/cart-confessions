import { UNNAMED_PRODUCT } from "../config.js";
import { getSum } from "../utils/amounts.js";
import { formatDay } from "../utils/format-date.js";
import { formatMoney } from "../utils/format-money.js";
import { formatCount } from "../utils/format-number.js";
import { getRankings } from "./calculate-spending.js";
import { getSelection } from "./select-purchases.js";

/**
 * Formats an item of the order. The value is the original one, refunds are named below.
 * @param {import("./build-purchases.js").Purchase} item - Item of the order.
 * @returns {{name: string, value: string, detail: string}} List entry.
 */
function getItemEntry({ productName, ordered, currency, refunded, ...item }) {
	const detail = [
		item.category,
		item.quantity > 1 && `${item.quantity} Stück`,
		item.isCancelled && "storniert",
		refunded > 0 && `${formatMoney(refunded, currency)} erstattet`,
	];
	return {
		name: productName || UNNAMED_PRODUCT,
		value: formatMoney(ordered, currency),
		detail: detail.filter(Boolean).join(" · "),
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
 * Builds the overview of one of the largest orders.
 * @param {object[]} purchases - All purchases in chronological order.
 * @param {import("./select-purchases.js").Filter} filter - Period and currency.
 * @param {number} index - Position in the ranking of the largest orders.
 * @returns {{title: string, summary: string, entries: object[], sums: object[]}} Formatted order.
 */
export function getOrderDetails(purchases, filter, index) {
	const { items } = getSelection(purchases, filter);
	const { orderId, orderedAt, itemCount } = getRankings(items, index + 1).largest[index];
	const orderItems = items.filter((item) => item.orderId === orderId);
	return {
		title: `Bestellung vom ${formatDay(orderedAt)}`,
		summary: `${formatCount(itemCount, "Artikel", "Artikel")} · Bestellnummer ${orderId}`,
		entries: orderItems.sort((a, b) => b.ordered - a.ordered).map(getItemEntry),
		sums: getSums(orderItems, filter.currency),
	};
}
