import { formatMonth } from "../utils/format-date.js";
import { formatMoney } from "../utils/format-money.js";
import { getSelectionName } from "./build-charts.js";
import { getPeriods } from "./calculate-spending.js";
import { getSelection } from "./select-purchases.js";

/**
 * Lists the months by spending.
 * @param {object[]} purchases - All purchases in chronological order.
 * @param {import("./select-purchases.js").Filter} filter - Period and currency.
 * @returns {{caption: string, columns: string[], rows: string[][]}} Table, the most expensive month
 * first. Months without spending are left out.
 */
export function getMonthTable(purchases, filter) {
	const selection = getSelection(purchases, filter);
	const months = getPeriods(selection.items, "months")
		.filter(({ net }) => net > 0)
		.sort((a, b) => b.net - a.net);
	return {
		caption: getSelectionName(selection),
		columns: ["Monat", "Ausgaben", "Bestellungen"],
		rows: months.map(({ start, net, orderCount }) => [
			...[formatMonth(start), formatMoney(net, filter.currency)],
			orderCount.toLocaleString("de-DE"),
		]),
	};
}
