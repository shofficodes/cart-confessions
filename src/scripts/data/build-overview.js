import { ALL_YEARS } from "../config.js";
import { formatDay } from "../utils/format-date.js";
import { getTotals } from "./calculate-spending.js";
import { getRangeName } from "./select-purchases.js";

const COLUMNS = [
	{ title: "", type: "text", width: 40 },
	{ title: "", type: "text", width: 34 },
];

const NOTES = [
	"Stornierte Artikel zählen nicht. Erstattungen mindern die Ausgaben zum Datum der Bestellung.",
	"Alle Beträge enthalten Steuern und Rabatte, so wie Amazon sie als Gesamtbetrag ausweist.",
	"Der Einzelpreis ist der Bestellwert geteilt durch die Menge.",
	"Tage, Wochen und Uhrzeiten richten sich nach der Zeitzone deines Geräts.",
	"Jahre werden mit denselben Tagen des Vorjahres verglichen.",
	"Kategorien ohne Angabe von Amazon sind anhand des Artikelnamens geschätzt.",
];

/**
 * Creates a text cell with its own style.
 * @param {string} value - Text.
 * @param {string} style - Name of the style.
 * @returns {{value: string, type: string, style: string}} Cell.
 */
function getText(value, style) {
	return { value, type: "text", style };
}

/**
 * Names the period and its first and last purchase.
 * @param {import("./select-purchases.js").Selection} selection - Selected purchases.
 * @returns {string[][]} Rows.
 */
function getPeriodRows(selection) {
	const { items, filter } = selection;
	const days = [items[0], items.at(-1)].map(({ orderedAt }) => formatDay(orderedAt));
	const name = filter.period === ALL_YEARS ? "Alle Jahre" : getRangeName(selection);
	return [
		["Zeitraum", name || "Alle Jahre"],
		["Erster und letzter Eintrag", days.join(" bis ")],
		["Währung", filter.currency],
		["Erstellt am", { value: Date.now(), type: "date" }],
	];
}

/**
 * Shows step by step how the spending is calculated.
 * @param {object} totals - Key figures.
 * @returns {object[][]} Rows.
 */
function getBalanceRows({ ordered, cancelled, refunded, net, digitalNet }) {
	const money = (value) => ({ value, type: "money" });
	return [
		["Bestellwert", money(ordered)],
		["abzüglich Stornos", money(-cancelled || 0)],
		["abzüglich Erstattungen", money(-refunded || 0)],
		[getText("Ausgaben", "total"), { value: net, type: "money", style: "moneyTotal" }],
		["davon digitale Bestellungen", money(digitalNet)],
	];
}

/**
 * Lists numbers and averages of orders.
 * @param {object} totals - Key figures.
 * @returns {object[][]} Rows.
 */
function getOrderRows({ orderCount, itemCount, averageOrder, medianOrder }) {
	return [
		["Bestellungen", { value: orderCount, type: "count" }],
		["Artikel", { value: itemCount, type: "count" }],
		["Ø pro Bestellung", { value: averageOrder, type: "money" }],
		["Median pro Bestellung", { value: medianOrder, type: "money" }],
	];
}

/**
 * Combines rows below a heading.
 * @param {string} title - Heading.
 * @param {object[][]} rows - Rows.
 * @param {string} [style] - Style of the heading.
 * @returns {object[][]} Rows with heading and an empty row at the end.
 */
function getSection(title, rows, style = "section") {
	return [[getText(title, style)], ...rows, []];
}

/**
 * Builds the first sheet with the key figures and the rules behind them.
 * @param {import("./select-purchases.js").Selection} selection - At least one purchase.
 * @returns {{columns: object[], rows: object[][], isPlain: boolean}} Sheet without heading row.
 */
export function getOverview(selection) {
	const totals = getTotals(selection.items);
	const rows = [
		...getSection("Amazon-Ausgaben", getPeriodRows(selection), "title"),
		...getSection("Rechenweg", getBalanceRows(totals)),
		...getSection("Kennzahlen", getOrderRows(totals)),
		...getSection(
			"Hinweise",
			NOTES.map((note) => [note]),
		),
	];
	return { columns: COLUMNS, rows, isPlain: true };
}
