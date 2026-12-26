import { INTERVALS } from "../config.js";
import { getSum } from "../utils/amounts.js";
import { getAxisTop } from "../utils/chart-scale.js";
import { formatPeriod, getPeriodLabels } from "../utils/format-date.js";
import { formatMoney, formatRoundMoney } from "../utils/format-money.js";
import { formatCount } from "../utils/format-number.js";
import { getPeriods } from "./calculate-spending.js";
import { getRangeName } from "./select-purchases.js";

const DENSE_COUNT = 12;
const LABEL_STEPS = { weeks: 8, months: 1, quarters: 1, years: 2 };

/**
 * @typedef {import("./select-purchases.js").Selection} Selection
 */

/**
 * Checks whether the chart compares one selected year with all others.
 * @param {Selection} selection - Selected purchases.
 * @param {string} interval - Kind of period.
 * @returns {boolean} True if all years are shown.
 */
function isYearComparison({ filter }, interval) {
	return interval === "years" && /^\d+$/.test(filter.period);
}

/**
 * Calculates the periods of the trend chart. A selected year is shown completely.
 * @param {Selection} selection - Selected purchases.
 * @param {string} interval - Kind of period.
 * @returns {object[]} Periods.
 */
function getTrendPeriods(selection, interval) {
	const { items, all, range, covered, filter } = selection;
	if (isYearComparison(selection, interval)) {
		return getPeriods(all, interval);
	}
	return getPeriods(items, interval, /^\d+$/.test(filter.period) ? range : covered);
}

/**
 * Describes one period.
 * @param {{start: number, net: number, orderCount: number}} period - Period.
 * @param {string} interval - Kind of period.
 * @param {string} currency - Currency code.
 * @returns {string[]} Name, spending and number of orders.
 */
function getPeriodCells({ start, net, orderCount }, interval, currency) {
	const orders = formatCount(orderCount, "Bestellung", "Bestellungen");
	return [formatPeriod(interval, start), formatMoney(net, currency), orders];
}

/**
 * Summarizes the trend. The average ignores the time before the first and after the last purchase.
 * @param {Selection} selection - Selected purchases.
 * @param {object[]} periods - Periods of the chart.
 * @param {{id: string, unit: string}} interval - Kind of period.
 * @returns {string} Average and highest period.
 */
function getTrendSummary(selection, periods, { id, unit }) {
	const { currency } = selection.filter;
	const covered = isYearComparison(selection, id) ? undefined : selection.covered;
	const count = covered ? getPeriods([], id, covered).length : periods.length;
	const highest = periods.reduce((a, b) => (b.net > a.net ? b : a));
	const [name, value] = getPeriodCells(highest, id, currency);
	const average = formatMoney(Math.round(getSum(periods, "net") / count), currency);
	return `Ø pro ${unit} ${average} · am höchsten: ${name} mit ${value}`;
}

/**
 * Converts periods to bars.
 * @param {object[]} periods - Periods of the chart.
 * @param {Selection} selection - Selected purchases.
 * @param {string} interval - Kind of period.
 * @returns {object[]} Bars with heights from -1 to 1.
 */
function getTrendBars(periods, selection, interval) {
	const top = getAxisTop(periods.map(({ net }) => net));
	const starts = periods.map(({ start }) => start);
	const isDense = periods.length > DENSE_COUNT;
	const labels = getPeriodLabels(interval, starts, isDense ? LABEL_STEPS[interval] : 1);
	const { period, currency } = selection.filter;
	return periods.map((item, index) => ({
		ratio: item.net / top,
		label: labels[index],
		detail: getPeriodCells(item, interval, currency).join(" · "),
		isSoft: isYearComparison(selection, interval) && formatPeriod(interval, item.start) !== period,
	}));
}

/**
 * Builds the axis. Negative periods add a mirrored lower half.
 * @param {object[]} periods - Periods of the chart.
 * @param {string} currency - Currency code.
 * @returns {string[]} Three labels from top to bottom.
 */
function getTrendAxis(periods, currency) {
	const top = getAxisTop(periods.map(({ net }) => net));
	const hasNegative = periods.some(({ net }) => net < 0);
	const values = hasNegative ? [top, 0, -top] : [top, top / 2, 0];
	return values.map((value) => formatRoundMoney(value, currency));
}

/**
 * Builds the trend chart.
 * @param {Selection} selection - Selected purchases, at least one.
 * @param {string} intervalId - Kind of period.
 * @returns {object} Title, bars, axis, texts and table.
 */
export function getTrend(selection, intervalId) {
	const interval = INTERVALS.find(({ id }) => id === intervalId);
	const { currency } = selection.filter;
	const periods = getTrendPeriods(selection, intervalId);
	const name = isYearComparison(selection, intervalId) ? "" : getRangeName(selection);
	const title = [interval.title, name].filter(Boolean).join(" · ");
	const summary = getTrendSummary(selection, periods, interval);
	const columns = [interval.unit, "Ausgaben", "Bestellungen"];
	const rows = periods.map((period) => getPeriodCells(period, intervalId, currency));
	const description = `Säulendiagramm: ${title}. ${summary}.`;
	const bars = getTrendBars(periods, selection, intervalId);
	const axis = getTrendAxis(periods, currency);
	return { title, summary, description, bars, axis, table: { caption: title, columns, rows } };
}
