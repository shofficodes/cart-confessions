import { ALL_YEARS } from "../config.js";
import { formatMonth } from "../utils/format-date.js";
import { formatMoney } from "../utils/format-money.js";
import { formatCount, formatDecimal, formatPercent } from "../utils/format-number.js";
import { getPeriods, getTotals } from "./calculate-spending.js";
import { getYearChange } from "./compare-years.js";
import { getRangeName } from "./select-purchases.js";

const SHORT_MONTH_LENGTH = 3;
const ORDERS_ACTION = { href: "#orders", text: "Alle Bestellungen anzeigen" };
const ITEMS_ACTION = { href: "#items", text: "Alle Artikel anzeigen" };
const MONTHS_ACTION = { dialog: "months", text: "Teuerste Monate anzeigen" };

/**
 * @typedef {import("./select-purchases.js").Selection} Selection
 */

/**
 * Compares a year with the previous one.
 * @param {Selection} selection - Purchases of one year.
 * @returns {string} Text such as "+17,6 % zum Vorjahr".
 */
function getComparison(selection) {
	const { change, isPartial } = getYearChange(selection, Number(selection.filter.period));
	if (change === null) {
		return "Kein Vergleich zum Vorjahr";
	}
	const sign = change > 0 ? "+" : "";
	return `${sign}${formatPercent(change)} zum ${isPartial ? "Vorjahreszeitraum" : "Vorjahr"}`;
}

/**
 * Describes the net spending.
 * @param {Selection} selection - Selected purchases.
 * @returns {{label: string, detail: string}} Texts of the first key figure.
 */
function getSpendingTexts(selection) {
	const { all, filter } = selection;
	if (filter.period === ALL_YEARS) {
		return { label: "Ausgaben gesamt", detail: `seit ${formatMonth(all[0].orderedAt)}` };
	}
	return /^\d+$/.test(filter.period)
		? { label: `Ausgaben ${filter.period}`, detail: getComparison(selection) }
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
	return { label, value, detail: formatMoney(net, filter.currency), action: MONTHS_ACTION };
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
 * @returns {{label: string, value: string, detail: string, action?: object}[]} Four key figures.
 */
function getOrderFigures(items, monthCount, format) {
	const { orderCount, itemCount, averageOrder, medianOrder, refunded } = getTotals(items);
	const perOrder = formatDecimal(itemCount / (orderCount || 1));
	const perMonth = formatDecimal(orderCount / monthCount);
	const refundedOrders = formatCount(getRefundedOrderCount(items), "Bestellung", "Bestellungen");
	return [
		["Bestellungen", orderCount, `ca. ${perMonth} pro Monat`, ORDERS_ACTION],
		["Artikel", itemCount, `${perOrder} pro Bestellung`, ITEMS_ACTION],
		["Ø pro Bestellung", format(averageOrder), `Median ${format(medianOrder)}`],
		["Erstattet", format(refunded), `bei ${refundedOrders}`],
	].map(([label, value, detail, action]) => {
		return { label, value: value.toLocaleString("de-DE"), detail, action };
	});
}

/**
 * Formats the key figures.
 * @param {Selection} selection - Selected purchases, at least one.
 * @returns {{label: string, value: string, detail: string, action?: object}[]} Six key figures.
 */
export function getFigures(selection) {
	const { items, covered, filter } = selection;
	const { net } = getTotals(items);
	const format = (cents) => formatMoney(cents, filter.currency);
	const months = getPeriods(items, "months", covered);
	return [
		{ value: format(net), ...getSpendingTexts(selection) },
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
