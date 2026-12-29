import { ALL_YEARS } from "../config.js";
import { getSum } from "../utils/amounts.js";
import { getLevel } from "../utils/chart-scale.js";
import { formatPeriod } from "../utils/format-date.js";
import { formatMoney, formatRoundMoney } from "../utils/format-money.js";
import { formatCount, formatPercent } from "../utils/format-number.js";
import { getCategories, getOrderTimes, getPeriods, getWeekdays } from "./calculate-spending.js";
import { getRangeName } from "./select-purchases.js";

const DAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
export const DAY_NAMES = [
	"Montag",
	"Dienstag",
	"Mittwoch",
	"Donnerstag",
	"Freitag",
	"Samstag",
	"Sonntag",
];
const WEEKDAY_HEADROOM = 0.78;
const CATEGORY_LIMIT = 7;
const HOURS_PER_BLOCK = 3;

/**
 * @typedef {import("./select-purchases.js").Selection} Selection
 */

/**
 * Combines small categories so that the list stays short.
 * @param {object[]} categories - Categories, the highest spending first.
 * @returns {object[]} Categories, the last one stands for all others.
 */
function getShortCategories(categories) {
	if (categories.length <= CATEGORY_LIMIT + 1) {
		return categories;
	}
	const others = categories.slice(CATEGORY_LIMIT);
	const category = `${others.length} weitere Kategorien`;
	return [...categories.slice(0, CATEGORY_LIMIT), { category, net: getSum(others, "net") }];
}

/**
 * Lists the exact values of all categories.
 * @param {object[]} categories - All categories.
 * @param {(cents: number) => string} getShare - Formats a share of the total.
 * @param {string} currency - Currency code.
 * @returns {{caption: string, columns: string[], rows: string[][]}} Table.
 */
function getCategoryTable(categories, getShare, currency) {
	return {
		caption: "Ausgaben nach Kategorie",
		columns: ["Kategorie", "Ausgaben", "Anteil"],
		rows: categories.map(({ category, net }) => [
			...[category, formatMoney(net, currency), getShare(net)],
		]),
	};
}

/**
 * States how much of the spending has an estimated category.
 * @param {number} estimated - Net spending with estimated categories.
 * @param {(cents: number) => string} getShare - Formats a share of the total.
 * @returns {string} Note, empty without estimates.
 */
function getEstimateNote(estimated, getShare) {
	return estimated > 0
		? `Anhand des Artikelnamens geschätzt: ${getShare(estimated)} der Ausgaben.`
		: "";
}

/**
 * Formats categories for the list with bars. The longest bar stands for the highest value.
 * @param {object[]} categories - Categories.
 * @param {(cents: number) => string} getShare - Formats a share of the total.
 * @param {string} currency - Currency code.
 * @returns {{label: string, value: string, share: string, ratio: number}[]} List entries.
 */
function getShareEntries(categories, getShare, currency) {
	const highest = Math.max(1, ...categories.map(({ net }) => net));
	return categories.map(({ category, net }) => ({
		...{ label: category, value: formatRoundMoney(net, currency), share: getShare(net) },
		ratio: Math.max(0, net / highest),
	}));
}

/**
 * Builds the category lists.
 * @param {Selection} selection - Selected purchases.
 * @returns {object} Short list, list of all categories, note about estimates and table.
 */
export function getCategoryShares({ items, filter: { currency } }) {
	const categories = getCategories(items);
	const total = getSum(categories, "net");
	const getShare = (cents) => (total > 0 ? formatPercent(cents / total) : "–");
	return {
		list: getShareEntries(getShortCategories(categories), getShare, currency),
		allCategories: getShareEntries(categories, getShare, currency),
		note: getEstimateNote(getSum(categories, "estimatedNet"), getShare),
		table: getCategoryTable(categories, getShare, currency),
	};
}

/**
 * Combines hours to blocks for small screens.
 * @param {number[]} hours - Number of orders per hour.
 * @returns {number[]} Number of orders per block.
 */
function getBlocks(hours) {
	return Array.from({ length: hours.length / HOURS_PER_BLOCK }, (_, index) =>
		hours
			.slice(index * HOURS_PER_BLOCK, (index + 1) * HOURS_PER_BLOCK)
			.reduce((sum, count) => sum + count, 0),
	);
}

/**
 * Converts numbers of orders to heatmap rows.
 * @param {number[][]} days - Numbers of orders, one list per weekday.
 * @param {number} hourCount - Hours per cell.
 * @returns {{day: string, cells: {level: number, detail: string}[]}[]} Rows.
 */
function getHeatmapRows(days, hourCount) {
	const highest = Math.max(...days.flat());
	return days.map((counts, day) => ({
		day: DAYS[day],
		cells: counts.map((count, index) => {
			const time = `${index * hourCount} bis ${(index + 1) * hourCount} Uhr`;
			const orders = formatCount(count, "Bestellung", "Bestellungen");
			return {
				level: getLevel(count, highest),
				detail: `${DAY_NAMES[day]}, ${time} · ${orders}`,
			};
		}),
	}));
}

/**
 * Finds the two hours with the most orders.
 * @param {number[][]} days - Number of orders per weekday and hour.
 * @returns {string} Sentence for the user.
 */
function getBusiestTime(days) {
	const pairs = days.flatMap((hours, day) =>
		hours.slice(1).map((count, hour) => ({ day, hour, count: count + hours[hour] })),
	);
	const { day, hour, count } = pairs.reduce((a, b) => (b.count > a.count ? b : a));
	if (count === 0) {
		return "In diesem Zeitraum gibt es keine Bestellungen.";
	}
	const orders = formatCount(count, "Bestellung", "Bestellungen");
	const name = DAY_NAMES[day].toLowerCase();
	return `Am häufigsten bestellst du ${name}s zwischen ${hour} und ${hour + 2} Uhr (${orders}).`;
}

/**
 * Lists the numbers of orders per weekday and block.
 * @param {number[][]} blocks - Numbers of orders, one list per weekday.
 * @returns {{caption: string, columns: string[], rows: string[][]}} Table.
 */
function getTimeTable(blocks) {
	return {
		caption: "Bestellungen nach Wochentag und Uhrzeit",
		columns: ["Tag", ...blocks[0].map((_, index) => `ab ${index * HOURS_PER_BLOCK} Uhr`)],
		rows: blocks.map((counts, day) => [DAYS[day], ...counts.map(String)]),
	};
}

/**
 * Builds the heatmap of shopping times.
 * @param {Selection} selection - Selected purchases.
 * @returns {object} Rows for large and small screens, texts and table.
 */
export function getTimes({ items }) {
	const days = getOrderTimes(items);
	const blocks = days.map(getBlocks);
	const summary = getBusiestTime(days);
	return {
		summary,
		description: `Heatmap der Bestellungen nach Wochentag und Uhrzeit. ${summary}`,
		detailedRows: getHeatmapRows(days, 1),
		compactRows: getHeatmapRows(blocks, HOURS_PER_BLOCK),
		table: getTimeTable(blocks),
	};
}

/**
 * Builds the weekday chart.
 * @param {Selection} selection - Selected purchases.
 * @returns {{bars: object[], description: string}} Chart with the highest day highlighted.
 */
export function getWeekdayChart({ items, filter }) {
	const values = getWeekdays(items);
	const highest = Math.max(1, ...values);
	const texts = values.map((net, day) => `${DAY_NAMES[day]} ${formatMoney(net, filter.currency)}`);
	return {
		description: `Ausgaben nach Wochentag: ${texts.join(", ")}`,
		bars: values.map((net, day) => ({
			ratio: (Math.max(0, net) / highest) * WEEKDAY_HEADROOM,
			label: DAYS[day],
			value: formatRoundMoney(net, filter.currency),
			isSoft: net !== highest,
		})),
	};
}

/**
 * Builds the chart of the running total. It always covers the complete order history.
 * @param {Selection} selection - Selected purchases.
 * @returns {object} Total, line and labels.
 */
export function getRunningTotal({ all, filter }) {
	const months = getPeriods(all, "months");
	const values = [0, ...months.map(({ cumulated }) => cumulated)];
	const lowest = Math.min(...values);
	const height = Math.max(...values) - lowest || 1;
	const value = formatMoney(values.at(-1), filter.currency);
	const [from, to] = [months[0], months.at(-1)].map(({ start }) => formatPeriod("months", start));
	return {
		value,
		ratios: values.map((sum) => (sum - lowest) / height),
		labels: from === to ? [from] : [from, to],
		description: `Liniendiagramm der aufsummierten Ausgaben von ${from} bis ${to}: ${value}`,
	};
}

/**
 * Names the range for the status message.
 * @param {Selection} selection - Selected purchases.
 * @returns {string} Text such as "Alle Jahre".
 */
export function getSelectionName(selection) {
	return selection.filter.period === ALL_YEARS ? "Alle Jahre" : getRangeName(selection);
}
