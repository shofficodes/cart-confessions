import { getMedian, getSum } from "../utils/amounts.js";
import { getCached } from "../utils/cache.js";
import { getGroups } from "../utils/group-by.js";
import { getPeriodStarts, getWeekday } from "../utils/periods.js";

const WEEKDAY_COUNT = 7;
const HOUR_COUNT = 24;
const RANKING_LENGTH = 5;

/**
 * @typedef {import("./build-purchases.js").Purchase} Purchase
 */

/**
 * Selects the purchases for all calculations of a view or export.
 * @param {Purchase[]} purchases - All purchases.
 * @param {{currency: string, from?: number, to?: number}} filter - Currency and time range.
 * @returns {Purchase[]} Matching purchases.
 */
export function getFilteredPurchases(purchases, { currency, from = -Infinity, to = Infinity }) {
	return purchases.filter(
		(item) => item.currency === currency && item.orderedAt >= from && item.orderedAt <= to,
	);
}

/**
 * Lists the currencies. Amounts in different currencies are never added up.
 * @param {Purchase[]} purchases - All purchases.
 * @returns {string[]} Currency codes, the most frequent first.
 */
export function getCurrencies(purchases) {
	const groups = [...getGroups(purchases, ({ currency }) => currency)];
	return groups.sort((a, b) => b[1].length - a[1].length).map(([currency]) => currency);
}

/**
 * Lists the years with purchases.
 * @param {Purchase[]} purchases - All purchases.
 * @returns {number[]} Years, the most recent first.
 */
export function getYears(purchases) {
	const years = purchases.map(({ orderedAt }) => new Date(orderedAt).getFullYear());
	return [...new Set(years)].sort((a, b) => b - a);
}

/**
 * Combines the items of each order. Cancelled orders do not count.
 * @param {Purchase[]} purchases - Filtered purchases.
 * @returns {{orderId: string, orderedAt: number, net: number, itemCount: number,
 * productName: string}[]} Orders with the name of their most expensive item.
 */
export const getOrders = getCached((purchases) => {
	const items = purchases.filter(({ isCancelled, isRefundOnly }) => !isCancelled && !isRefundOnly);
	return [...getGroups(items, ({ orderId }) => orderId)].map(([orderId, orderItems]) => ({
		orderId,
		orderedAt: orderItems[0].orderedAt,
		net: getSum(orderItems, "net"),
		itemCount: getSum(orderItems, "quantity"),
		productName: orderItems.reduce((a, b) => (b.net > a.net ? b : a)).productName,
	}));
});

/**
 * Adds up a field of selected purchases.
 * @param {Purchase[]} purchases - Filtered purchases.
 * @param {string} field - Name of a field with integers.
 * @param {string} flag - Name of a boolean field that must be true.
 * @returns {number} Sum.
 */
function getSumOf(purchases, field, flag) {
	return getSum(
		purchases.filter((item) => item[flag]),
		field,
	);
}

/**
 * Calculates the key figures. Net spending is the order value minus cancelled items and refunds.
 * @param {Purchase[]} purchases - Filtered purchases.
 * @returns {object} Amounts in cents and numbers of orders and pieces.
 */
export const getTotals = getCached((purchases) => {
	const orders = getOrders(purchases);
	const fields = ["ordered", "refunded", "net"].map((field) => [field, getSum(purchases, field)]);
	const sums = Object.fromEntries(fields);
	return {
		...sums,
		cancelled: getSumOf(purchases, "ordered", "isCancelled"),
		digitalNet: getSumOf(purchases, "net", "isDigital"),
		orderCount: orders.length,
		itemCount: getSum(purchases, "quantity"),
		averageOrder: Math.round(sums.net / (orders.length || 1)),
		medianOrder: getMedian(orders.map(({ net }) => net)),
	};
});

/**
 * Returns the time from the first to the last purchase.
 * @param {Purchase[]} purchases - Purchases in chronological order.
 * @returns {{from: number, to: number}} Range. It is empty without purchases.
 */
function getCoveredRange(purchases) {
	return { from: purchases[0]?.orderedAt ?? 0, to: purchases.at(-1)?.orderedAt ?? -Infinity };
}

/**
 * Adds up values per period in a single pass.
 * @param {number[]} starts - Start of every period, ascending.
 * @param {{orderedAt: number}[]} records - Records in chronological order within the periods.
 * @param {(record: object) => number} getValue - Returns the value to add.
 * @returns {number[]} Sum per period.
 */
function getPeriodSums(starts, records, getValue) {
	const sums = Array(starts.length).fill(0);
	let index = 0;
	records.forEach((record) => {
		while (record.orderedAt >= starts[index + 1]) {
			index += 1;
		}
		sums[index] += getValue(record);
	});
	return sums;
}

/**
 * Calculates the spending per period, including periods without purchases.
 * @param {Purchase[]} purchases - Filtered purchases in chronological order.
 * @param {"weeks"|"months"|"quarters"|"years"} interval - Kind of period.
 * @param {{from: number, to: number}} [range] - Range to cover, by default first to last purchase.
 * @returns {{start: number, net: number, orderCount: number, cumulated: number}[]} Periods.
 */
export function getPeriods(purchases, interval, { from, to } = getCoveredRange(purchases)) {
	const starts = getPeriodStarts(interval, from, to);
	const nets = getPeriodSums(starts, purchases, ({ net }) => net);
	const orderCounts = getPeriodSums(starts, getOrders(purchases), () => 1);
	let cumulated = 0;
	return starts.map((start, index) => {
		cumulated += nets[index];
		return { start, net: nets[index], orderCount: orderCounts[index], cumulated };
	});
}

/**
 * Calculates the spending per category.
 * @param {Purchase[]} purchases - Filtered purchases.
 * @returns {{category: string, net: number, itemCount: number, estimatedNet: number}[]}
 * Categories, the highest spending first. "estimatedNet" is the part based on keywords.
 */
export function getCategories(purchases) {
	return [...getGroups(purchases, ({ category }) => category)]
		.map(([category, items]) => ({
			category,
			net: getSum(items, "net"),
			itemCount: getSum(items, "quantity"),
			estimatedNet: getSumOf(items, "net", "isEstimated"),
		}))
		.filter(({ net, itemCount }) => net !== 0 || itemCount > 0)
		.sort((a, b) => b.net - a.net);
}

/**
 * Calculates the spending per weekday.
 * @param {Purchase[]} purchases - Filtered purchases.
 * @returns {number[]} Net spending in cents from Monday to Sunday.
 */
export function getWeekdays(purchases) {
	const days = Array(WEEKDAY_COUNT).fill(0);
	purchases.forEach(({ orderedAt, net }) => {
		days[getWeekday(new Date(orderedAt))] += net;
	});
	return days;
}

/**
 * Counts orders per weekday and hour, in the time zone of the browser.
 * @param {Purchase[]} purchases - Filtered purchases.
 * @returns {number[][]} Number of orders, 24 hours for each day from Monday to Sunday.
 */
export function getOrderTimes(purchases) {
	const days = Array.from({ length: WEEKDAY_COUNT }, () => Array(HOUR_COUNT).fill(0));
	getOrders(purchases).forEach(({ orderedAt }) => {
		const date = new Date(orderedAt);
		days[getWeekday(date)][date.getHours()] += 1;
	});
	return days;
}

/**
 * Combines purchases of the same product.
 * @param {Purchase[]} purchases - Filtered purchases.
 * @returns {{productName: string, category: string, quantity: number, net: number,
 * highestPrice: number}[]} Products. The price per piece ignores fully refunded items.
 */
function getProducts(purchases) {
	const items = purchases.filter(({ quantity }) => quantity > 0);
	const groups = getGroups(items, ({ asin, productName }) => asin ?? productName);
	return [...groups.values()].map((group) => ({
		productName: group.at(-1).productName,
		category: group.at(-1).category,
		quantity: getSum(group, "quantity"),
		net: getSum(group, "net"),
		highestPrice: group
			.filter(({ net }) => net > 0)
			.reduce((highest, item) => Math.max(highest, Math.round(item.ordered / item.quantity)), 0),
	}));
}

/**
 * Finds frequent products, expensive products and large orders.
 * @param {Purchase[]} purchases - Filtered purchases.
 * @param {number} [length] - Maximum number of entries per ranking.
 * @returns {{frequent: object[], expensive: object[], largest: object[]}} Rankings.
 */
export function getRankings(purchases, length = RANKING_LENGTH) {
	const products = getProducts(purchases);
	const getTop = (records, field, minimum) =>
		records
			.filter((record) => record[field] > minimum)
			.sort((a, b) => b[field] - a[field])
			.slice(0, length);
	return {
		frequent: getTop(products, "quantity", 1),
		expensive: getTop(products, "highestPrice", 0),
		largest: getTop(getOrders(purchases), "net", 0),
	};
}
