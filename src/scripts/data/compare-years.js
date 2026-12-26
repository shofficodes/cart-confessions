import { getSum } from "../utils/amounts.js";
import { getYearRange } from "../utils/periods.js";
import { getFilteredPurchases } from "./calculate-spending.js";

/**
 * Moves a day to the previous year.
 * @param {number} time - Milliseconds since 1970.
 * @param {number} dayOffset - Days to add.
 * @returns {number} Start of the day.
 */
function getPreviousDay(time, dayOffset) {
	const date = new Date(time);
	return new Date(date.getFullYear() - 1, date.getMonth(), date.getDate() + dayOffset).getTime();
}

/**
 * Compares the net spending of a year with the previous year. Both sides cover the same days: the
 * last year in the export is usually incomplete, and a custom range can cut a year.
 * @param {import("./select-purchases.js").Selection} selection - Selected purchases.
 * @param {number} year - Calendar year within the selection.
 * @returns {{change: number|null, isPartial: boolean}} Relative change, null without spending in
 * the previous year. "isPartial" marks the last year in the export.
 */
export function getYearChange({ items, all, range, filter: { currency } }, year) {
	const { from, to } = getYearRange(year);
	const lastPurchase = all.at(-1).orderedAt;
	const previousRange = {
		from: getPreviousDay(Math.max(from, range.from), 0),
		to: getPreviousDay(Math.min(to, range.to, lastPurchase), 1) - 1,
	};
	const net = getSum(getFilteredPurchases(items, { currency, from, to }), "net");
	const previousNet = getSum(getFilteredPurchases(all, { currency, ...previousRange }), "net");
	return {
		change: previousNet > 0 ? net / previousNet - 1 : null,
		isPartial: new Date(lastPurchase).getFullYear() === year,
	};
}
