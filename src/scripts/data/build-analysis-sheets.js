import { UNNAMED_PRODUCT } from "../config.js";
import { getSum } from "../utils/amounts.js";
import { formatPeriod, getWeekNumber } from "../utils/format-date.js";
import { getWeekday } from "../utils/periods.js";
import {
	getCategories,
	getOrders,
	getOrderTimes,
	getPeriods,
	getRankings,
	getWeekdays,
} from "./calculate-spending.js";
import { DAY_NAMES } from "./build-charts.js";
import { getYearChange } from "./compare-years.js";

const RANKING_LENGTH = 20;
const DAYS_AFTER_MONDAY = 6;

const SPENDING = { title: "Ausgaben", type: "money", width: 16 };
const ORDER_COUNT = { title: "Bestellungen", type: "count", width: 15 };
const AVERAGE = { title: "Ø pro Bestellung", type: "money", width: 19 };

const CATEGORY_COLUMNS = [
	{ title: "Kategorie", type: "text", width: 30 },
	SPENDING,
	{ title: "Anteil", type: "percent", width: 12 },
	{ title: "Artikel", type: "count", width: 12 },
	{ title: "davon Kategorie geschätzt", type: "money", width: 29 },
];

const RANKING_COLUMNS = [
	{ title: "Liste", type: "text", width: 22 },
	{ title: "Platz", type: "count", width: 9 },
	{ title: "Artikel", type: "text", width: 60 },
	{ title: "Kategorie", type: "text", width: 26 },
	{ title: "Bestelldatum", type: "date", width: 15 },
	{ title: "Menge", type: "count", width: 10 },
	{ title: "Höchster Einzelpreis", type: "money", width: 23 },
	SPENDING,
];

/**
 * @typedef {import("./select-purchases.js").Selection} Selection
 * @typedef {{columns: import("../utils/table-types.js").Column[], rows: any[][]}} Table
 */

/**
 * Calculates the periods like the trend chart of the dashboard.
 * @param {Selection} selection - Selected purchases.
 * @param {string} interval - Kind of period.
 * @returns {object[]} Periods. A selected year is complete.
 */
function getSelectedPeriods({ items, range, covered, filter }, interval) {
	return getPeriods(items, interval, /^\d+$/.test(filter.period) ? range : covered);
}

/**
 * Returns spending, number of orders and their average.
 * @param {{net: number, orderCount: number}} period - Period.
 * @returns {(number|null)[]} Values. Without orders there is no average.
 */
function getPeriodCells({ net, orderCount }) {
	return [net, orderCount, orderCount > 0 ? Math.round(net / orderCount) : null];
}

/**
 * Lists the months.
 * @param {Selection} selection - Selected purchases.
 * @returns {Table} Table.
 */
export function getMonthTable(selection) {
	return {
		columns: [{ title: "Monat", type: "month", width: 18 }, SPENDING, ORDER_COUNT, AVERAGE],
		rows: getSelectedPeriods(selection, "months").map((period) => [
			...[period.start, ...getPeriodCells(period)],
		]),
	};
}

/**
 * Lists the quarters.
 * @param {Selection} selection - Selected purchases.
 * @returns {Table} Table.
 */
export function getQuarterTable(selection) {
	return {
		columns: [{ title: "Quartal", type: "text", width: 14 }, SPENDING, ORDER_COUNT, AVERAGE],
		rows: getSelectedPeriods(selection, "quarters").map((period) => [
			...[formatPeriod("quarters", period.start), ...getPeriodCells(period)],
		]),
	};
}

/**
 * Returns the last day of a week.
 * @param {number} start - Monday.
 * @returns {number} Sunday.
 */
function getWeekEnd(start) {
	const date = new Date(start);
	return new Date(
		date.getFullYear(),
		date.getMonth(),
		date.getDate() + DAYS_AFTER_MONDAY,
	).getTime();
}

/**
 * Lists the calendar weeks.
 * @param {Selection} selection - Selected purchases.
 * @returns {Table} Table with number, first and last day of the week.
 */
export function getWeekTable(selection) {
	const columns = [
		{ title: "Woche", type: "text", width: 12 },
		{ title: "Von", type: "date", width: 12 },
		{ title: "Bis", type: "date", width: 12 },
	];
	const rows = getSelectedPeriods(selection, "weeks").map(({ start, net, orderCount }) => [
		...[`KW ${getWeekNumber(start)}`, start, getWeekEnd(start), net, orderCount],
	]);
	return { columns: [...columns, SPENDING, ORDER_COUNT], rows };
}

/**
 * Lists the years with their change. The first and last one can be incomplete.
 * @param {Selection} selection - Selected purchases.
 * @returns {Table} Table.
 */
export function getYearTable(selection) {
	const change = { title: "Veränderung zum Vorjahr", type: "percent", width: 27 };
	const columns = [{ title: "Jahr", type: "year", width: 10 }, SPENDING, ORDER_COUNT, AVERAGE];
	const rows = getPeriods(selection.items, "years", selection.covered).map((period) => {
		const year = new Date(period.start).getFullYear();
		const { change: value } = getYearChange(selection, year);
		return [year, ...getPeriodCells(period), value];
	});
	return { columns: [...columns, change], rows };
}

/**
 * Lists the categories.
 * @param {Selection} selection - Selected purchases.
 * @returns {Table} Table with the part that is based on the product name.
 */
export function getCategoryTable({ items }) {
	const categories = getCategories(items);
	const total = getSum(categories, "net");
	const rows = categories.map(({ category, net, itemCount, estimatedNet }) => [
		...[category, net, total > 0 ? net / total : null, itemCount, estimatedNet],
	]);
	return { columns: CATEGORY_COLUMNS, rows };
}

/**
 * Lists the weekdays.
 * @param {Selection} selection - Selected purchases.
 * @returns {Table} Table from Monday to Sunday.
 */
export function getWeekdayTable({ items }) {
	const counts = Array(DAY_NAMES.length).fill(0);
	getOrders(items).forEach(({ orderedAt }) => {
		counts[getWeekday(new Date(orderedAt))] += 1;
	});
	const rows = getWeekdays(items).map((net, day) => [
		...[DAY_NAMES[day], ...getPeriodCells({ net, orderCount: counts[day] })],
	]);
	const columns = [{ title: "Wochentag", type: "text", width: 16 }, SPENDING, ORDER_COUNT, AVERAGE];
	return { columns, rows };
}

/**
 * Counts the orders per hour and weekday.
 * @param {Selection} selection - Selected purchases.
 * @returns {Table} Table with 24 rows and one column per weekday.
 */
export function getTimeTable({ items }) {
	const days = getOrderTimes(items);
	const columns = [
		{ title: "Uhrzeit", type: "text", width: 16 },
		...[...DAY_NAMES, "Gesamt"].map((title) => ({ title, type: "count", width: 14 })),
	];
	const rows = days[0].map((_, hour) => {
		const counts = days.map((hours) => hours[hour]);
		const total = counts.reduce((sum, count) => sum + count, 0);
		return [`${hour} bis ${hour + 1} Uhr`, ...counts, total];
	});
	return { columns, rows };
}

/** Lists of the ranking sheet and the values that differ between them. */
const RANKINGS = [
	{
		id: "frequent",
		title: "Häufigste Artikel",
		getCells: ({ category, quantity, net }) => [category, null, quantity, null, net],
	},
	{
		id: "expensive",
		title: "Teuerste Artikel",
		getCells: ({ category, quantity, net, highestPrice }) => [
			...[category, null, quantity, highestPrice, net],
		],
	},
	{
		id: "largest",
		title: "Größte Bestellungen",
		getCells: ({ orderedAt, itemCount, net }) => [null, orderedAt, itemCount, null, net],
	},
];

/**
 * Lists frequent products, expensive products and large orders. An order shows the name of its most
 * expensive item.
 * @param {Selection} selection - Selected purchases.
 * @returns {Table} Table. The first column tells the lists apart and can be filtered.
 */
export function getRankingTable({ items }) {
	const rankings = getRankings(items, RANKING_LENGTH);
	const rows = RANKINGS.flatMap(({ id, title, getCells }) =>
		rankings[id].map((entry, index) => [
			...[title, index + 1, entry.productName || UNNAMED_PRODUCT, ...getCells(entry)],
		]),
	);
	return { columns: RANKING_COLUMNS, rows };
}
