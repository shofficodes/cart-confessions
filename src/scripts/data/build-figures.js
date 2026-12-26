import { ALL_YEARS } from "../config.js";
import { formatMonth } from "../utils/format-date.js";
import { formatMoney } from "../utils/format-money.js";
import { formatCount, formatDecimal, formatPercent } from "../utils/format-number.js";
import { getYearRange } from "../utils/periods.js";
import { getFilteredPurchases, getPeriods, getTotals } from "./calculate-spending.js";
import { getRangeName } from "./select-purchases.js";

const SHORT_MONTH_LENGTH = 3;

/**
 * @typedef {import("./select-purchases.js").Selection} Selection
 */

/**
 * Returns the time to compare a year with. The last year in the export is usually incomplete, so
 * the previous year ends on the same day.
 * @param {number} year - Selected year.
 * @param {number} lastPurchase - Time of the last purchase in the export.
 * @returns {{from: number, to: number, isPartial: boolean}} Range in the previous year.
 */
function getPreviousRange(year, lastPurchase) {
	const last = new Date(lastPurchase);
	const previous = getYearRange(year - 1);
	if (last.getFullYear() !== year) {
		return { ...previous, isPartial: false };
	}
	const nextDay = new Date(year - 1, last.getMonth(), last.getDate() + 1).getTime();
	return { from: previous.from, to: nextDay - 1, isPartial: true };
}

/**
 * Compares a year with the previous one.
 * @param {Selection} selection - Purchases of one year.
 * @param {number} net - Net spending of the year.
 * @returns {string} Text such as "+17,6 % zum Vorjahr".
 */
function getComparison({ all, filter }, net) {
	const year = Number(filter.period);
	const { isPartial, ...range } = getPreviousRange(year, all.at(-1).orderedAt);
	const previous = getFilteredPurchases(all, { currency: filter.currency, ...range });
	const previousNet = getTotals(previous).net;
	if (previousNet <= 0) {
		return "Kein Vergleich zum Vorjahr";
	}
	const change = net / previousNet - 1;
	const sign = change > 0 ? "+" : "";
	return `${sign}${formatPercent(change)} zum ${isPartial ? "Vorjahreszeitraum" : "Vorjahr"}`;
}

/**
 * Describes the net spending.
 * @param {Selection} selection - Selected purchases.
 * @param {number} net - Net spending.
 * @returns {{label: string, detail: string}} Texts of the first key figure.
 */
function getSpendingTexts(selection, net) {
	const { all, filter } = selection;
	if (filter.period === ALL_YEARS) {
		return { label: "Ausgaben gesamt", detail: `seit ${formatMonth(all[0].orderedAt)}` };
	}
	return /^\d+$/.test(filter.period)
		? { label: `Ausgaben ${filter.period}`, detail: getComparison(selection, net) }
		: { label: "Ausgaben im Zeitraum", detail: getRangeName(selection) || "ohne Grenzen" };
}

/**
 * Finds the month with the highest spending.
 * @param {{start: number, net: number}[]} months - Spending per month.
 * @param {Selection} selection - Selected purchases.
 * @returns {{label: string, value: string, detail: string}} Key figure.
 */
function getHighestMonth(months, { filter }) {
	const { start, net } = months.reduce((a, b) => (b.net > a.net ? b : a));
	const label = "Teuerster Monat";
	if (net <= 0) {
		return { label, value: "–", detail: "Keine Ausgaben" };
	}
	const [month, year] = formatMonth(start).split(" ");
	const isYear = filter.period === year;
	const value = isYear ? month : `${month.slice(0, SHORT_MONTH_LENGTH)} ${year}`;
	return { label, value, detail: formatMoney(net, filter.currency) };
}

/**
 * Counts the orders with a refund.
 * @param {object[]} items - Selected purchases.
 * @returns {number} Number of orders.
 */
function getRefundedOrderCount(items) {
	return new Set(items.filter(({ refunded }) => refunded > 0).map(({ orderId }) => orderId)).size;
}

/**
 * Formats the figures about orders, items and refunds.
 * @param {object[]} items - Selected purchases.
 * @param {number} monthCount - Months between the first and the last purchase.
 * @param {(cents: number) => string} format - Formats an amount.
 * @returns {{label: string, value: string, detail: string}[]} Four key figures.
 */
function getOrderFigures(items, monthCount, format) {
	const { orderCount, itemCount, averageOrder, medianOrder, refunded } = getTotals(items);
	const perOrder = formatDecimal(itemCount / (orderCount || 1));
	const refundedOrders = formatCount(getRefundedOrderCount(items), "Bestellung", "Bestellungen");
	return [
		["Bestellungen", orderCount, `ca. ${formatDecimal(orderCount / monthCount)} pro Monat`],
		["Artikel", itemCount, `${perOrder} pro Bestellung`],
		["Ø pro Bestellung", format(averageOrder), `Median ${format(medianOrder)}`],
		["Erstattet", format(refunded), `bei ${refundedOrders}`],
	].map(([label, value, detail]) => ({ label, value: value.toLocaleString("de-DE"), detail }));
}

/**
 * Formats the key figures.
 * @param {Selection} selection - Selected purchases, at least one.
 * @returns {{label: string, value: string, detail: string}[]} Six key figures.
 */
export function getFigures(selection) {
	const { items, covered, filter } = selection;
	const { net } = getTotals(items);
	const format = (cents) => formatMoney(cents, filter.currency);
	const months = getPeriods(items, "months", covered);
	return [
		{ value: format(net), ...getSpendingTexts(selection, net) },
		...getOrderFigures(items, months.length, format),
		getHighestMonth(months, selection),
	];
}

/**
 * Explains how the net spending is calculated.
 * @param {Selection} selection - Selected purchases.
 * @returns {string} Sentence with order value, cancellations, refunds and digital orders.
 */
export function getBalance({ items, filter }) {
	const { ordered, cancelled, refunded, net, digitalNet } = getTotals(items);
	const format = (cents) => formatMoney(cents, filter.currency);
	return [
		`Bestellwert ${format(ordered)} − Stornos ${format(cancelled)}`,
		`− Erstattungen ${format(refunded)} = ${format(net)}`,
		digitalNet === 0 ? "" : `(davon digital ${format(digitalNet)})`,
	]
		.filter(Boolean)
		.join(" ");
}
