import { UNNAMED_PRODUCT } from "../config.js";
import { formatDay } from "../utils/format-date.js";
import { formatMoney } from "../utils/format-money.js";
import { formatCount } from "../utils/format-number.js";
import {
	getCategoryShares,
	getRunningTotal,
	getSelectionName,
	getTimes,
	getWeekdayChart,
} from "./build-charts.js";
import { getTrend } from "./build-trend.js";
import { getBalance, getFigures } from "./build-figures.js";
import { getRankings } from "./calculate-spending.js";
import { getSelection } from "./select-purchases.js";

/**
 * Creates a ranking entry.
 * @param {string} name - Product name, sometimes empty.
 * @param {string} value - Formatted value.
 * @param {string} detail - Second line.
 * @returns {{name: string, value: string, detail: string}} Entry.
 */
function getEntry(name, value, detail) {
	return { name: name || UNNAMED_PRODUCT, value, detail };
}

/** Convert the records of each ranking to entries. */
const ENTRY_GETTERS = {
	frequent: ({ productName, quantity, category }) =>
		getEntry(productName, `${quantity} ×`, category),
	expensive: ({ productName, highestPrice, category }, currency) =>
		getEntry(productName, formatMoney(highestPrice, currency), category),
	largest: ({ orderId, productName, net, orderedAt, itemCount }, currency) => {
		const detail = `${formatDay(orderedAt)} · ${formatCount(itemCount, "Artikel", "Artikel")}`;
		return { ...getEntry(productName, formatMoney(net, currency), detail), orderId, currency };
	},
};

/**
 * Prepares the complete rankings. Only the entries that are shown are formatted.
 * @param {import("./select-purchases.js").Selection} selection - Selected purchases.
 * @returns {Record<string, {total: number, getEntries: (length: number) => object[]}>} Rankings.
 */
function getRankingLists({ items, filter: { currency } }) {
	const rankings = Object.entries(getRankings(items, Infinity)).map(([name, records]) => {
		const getRecordEntry = (record) => ENTRY_GETTERS[name](record, currency);
		const getEntries = (length) => records.slice(0, length).map(getRecordEntry);
		return [name, { total: records.length, getEntries }];
	});
	return Object.fromEntries(rankings);
}

/**
 * Builds everything that depends on the selected period.
 * @param {import("./select-purchases.js").Selection} selection - At least one purchase.
 * @param {string} interval - Kind of period of the trend chart.
 * @returns {object} Formatted figures, charts and rankings.
 */
function getContent(selection, interval) {
	const figures = getFigures(selection);
	const [{ value: net }, { value: orders }] = figures;
	return {
		figures,
		balance: getBalance(selection),
		status: `${getSelectionName(selection)}: ${net}, ${orders} Bestellungen`,
		trend: getTrend(selection, interval),
		categories: getCategoryShares(selection),
		times: getTimes(selection),
		weekdays: getWeekdayChart(selection),
		rankings: getRankingLists(selection),
	};
}

/**
 * Builds the formatted content of the dashboard.
 * @param {object[]} purchases - All purchases in chronological order.
 * @param {import("./select-purchases.js").Filter} filter - Period and currency.
 * @param {string} interval - Kind of period of the trend chart.
 * @returns {object} Dashboard content. Without matching purchases only "isEmpty" and "total".
 */
export function getDashboard(purchases, filter, interval) {
	const selection = getSelection(purchases, filter);
	const isEmpty = selection.items.length === 0;
	const content = isEmpty ? {} : getContent(selection, interval);
	return { isEmpty, total: getRunningTotal(selection), ...content };
}
