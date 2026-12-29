import { ALL_YEARS, CUSTOM_RANGE } from "../config.js";
import { formatDay, formatDateField } from "../utils/format-date.js";
import { getYearRange } from "../utils/periods.js";
import { getFilteredPurchases } from "./calculate-spending.js";

/**
 * @typedef {object} Filter
 * @property {string} period - ALL_YEARS, a year or CUSTOM_RANGE.
 * @property {string} from - First day of a custom range as "2025-12-31" or empty.
 * @property {string} to - Last day of a custom range or empty.
 * @property {string} currency - Currency code.
 */

/**
 * @typedef {object} Selection
 * @property {object[]} items - Purchases that match the filter.
 * @property {object[]} all - All purchases in the selected currency.
 * @property {{from: number, to: number}} range - Selected time, infinite for all years.
 * @property {{from: number, to: number}} covered - Part of the range between the first and the
 * last purchase.
 * @property {Filter} filter - Applied filter.
 */

/**
 * Reads the value of a date field as local time.
 * @param {string} text - Date such as "2025-12-31".
 * @param {number} dayOffset - Days to add.
 * @returns {number} Start of the day in milliseconds since 1970.
 */
function getDayStart(text, dayOffset) {
	const [year, month, day] = text.split("-").map(Number);
	return new Date(year, month - 1, day + dayOffset).getTime();
}

/**
 * Returns the selected time including both ends.
 * @param {Filter} filter - Filter of the dashboard or export.
 * @returns {{from: number, to: number}} Range. Open ends are infinite.
 */
export function getFilterRange({ period, from, to }) {
	if (period === CUSTOM_RANGE) {
		return {
			from: from ? getDayStart(from, 0) : -Infinity,
			to: to ? getDayStart(to, 1) - 1 : Infinity,
		};
	}
	return period === ALL_YEARS ? { from: -Infinity, to: Infinity } : getYearRange(Number(period));
}

/**
 * Applies the filter. Dashboard and export use the same selection. Lists are reused where possible,
 * so that cached results stay valid.
 * @param {object[]} purchases - All purchases in chronological order.
 * @param {Filter} filter - Filter of the dashboard or export.
 * @returns {Selection} Matching purchases and their time range.
 */
export function getSelection(purchases, filter) {
	const { currency } = filter;
	const range = getFilterRange(filter);
	const isSingleCurrency = purchases.every((purchase) => purchase.currency === currency);
	const all = isSingleCurrency ? purchases : getFilteredPurchases(purchases, { currency });
	const items =
		filter.period === ALL_YEARS ? all : getFilteredPurchases(all, { currency, ...range });
	const covered = {
		from: Math.max(range.from, all[0]?.orderedAt ?? Infinity),
		to: Math.min(range.to, all.at(-1)?.orderedAt ?? -Infinity),
	};
	return { items, all, range, covered, filter };
}

/**
 * Names the selected time.
 * @param {Selection} selection - Selected purchases.
 * @returns {string} Text such as "2025" or "01.03.2025 bis 31.03.2025", empty for all years.
 */
export function getRangeName({ filter, range }) {
	if (filter.period !== CUSTOM_RANGE) {
		return filter.period === ALL_YEARS ? "" : filter.period;
	}
	const from = filter.from ? formatDay(range.from) : "";
	const to = filter.to ? formatDay(range.to) : "";
	if (from && to) {
		return from === to ? from : `${from} bis ${to}`;
	}
	return from ? `ab ${from}` : to && `bis ${to}`;
}

/**
 * Converts the current period to the values of the date fields.
 * @param {object[]} purchases - All purchases in chronological order.
 * @param {Filter} filter - Current filter.
 * @returns {{from: string, to: string}} First and last day.
 */
export function getDateFields(purchases, filter) {
	const { from, to } = getFilterRange(filter);
	return {
		from: formatDateField(Math.max(from, purchases[0].orderedAt)),
		to: formatDateField(Math.min(to, purchases.at(-1).orderedAt)),
	};
}
