import { ALL_YEARS, CUSTOM_RANGE, EXPORT_FILE_PREFIX, EXPORT_SHEETS } from "../config.js";
import { renderCsv } from "../utils/csv-writer.js";
import { getPauseHandler } from "../utils/pause.js";
import { createXlsxParts } from "../utils/xlsx-writer.js";
import {
	getCategoryTable,
	getMonthTable,
	getQuarterTable,
	getRankingTable,
	getTimeTable,
	getWeekdayTable,
	getWeekTable,
	getYearTable,
} from "./build-analysis-sheets.js";
import { getCsvTable, getOrderTable, getRefundTable } from "./build-order-sheets.js";
import { getOverview } from "./build-overview.js";
import { getYears } from "./calculate-spending.js";
import { getSelection } from "./select-purchases.js";

const EMPTY_TEXT = "Keine Einträge in diesem Zeitraum";

const FILE_TYPES = {
	xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
	csv: "text/csv;charset=utf-8",
};

const TABLES = {
	overview: getOverview,
	orders: getOrderTable,
	refunds: getRefundTable,
	months: getMonthTable,
	quarters: getQuarterTable,
	weeks: getWeekTable,
	years: getYearTable,
	categories: getCategoryTable,
	weekdays: getWeekdayTable,
	times: getTimeTable,
	rankings: getRankingTable,
};

/**
 * @typedef {import("./select-purchases.js").Filter} Filter
 * @typedef {import("./select-purchases.js").Selection} Selection
 */

/**
 * Names the period in the file name.
 * @param {object[]} purchases - All purchases.
 * @param {Filter} filter - Period and currency.
 * @returns {string} Text such as "2019-2026", "2025" or "zeitraum", empty without purchases.
 */
function getPeriodSlug(purchases, { period, currency }) {
	if (period !== ALL_YEARS) {
		return period === CUSTOM_RANGE ? "zeitraum" : period;
	}
	const years = getYears(purchases.filter((purchase) => purchase.currency === currency));
	return [...new Set([years.at(-1), years[0]])].filter(Boolean).join("-");
}

/**
 * Builds the file name. The currency is only part of it if the export contains several.
 * @param {object[]} purchases - All purchases.
 * @param {Filter} filter - Period and currency.
 * @param {string} format - File extension.
 * @returns {string} Name such as "amazon-ausgaben-2019-2026.xlsx".
 */
export function getExportFileName(purchases, filter, format) {
	const hasCurrencies = purchases.some(({ currency }) => currency !== filter.currency);
	const currency = hasCurrencies ? filter.currency.toLowerCase().replace(/[^a-z]/g, "") : "";
	const parts = [EXPORT_FILE_PREFIX, getPeriodSlug(purchases, filter), currency];
	return `${parts.filter(Boolean).join("-")}.${format}`;
}

/**
 * Calculates a sheet.
 * @param {string} id - Id from EXPORT_SHEETS.
 * @param {Selection} selection - Selected purchases.
 * @returns {object} Sheet. An empty table contains a note.
 */
function getSheet(id, selection) {
	const table = TABLES[id](selection);
	const isEmpty = table.rows.length === 0;
	return isEmpty ? { ...table, rows: [[{ value: EMPTY_TEXT, type: "text" }]] } : table;
}

/**
 * Creates the parts of a CSV file and lets the browser respond in between.
 * @param {Selection} selection - Selected purchases.
 * @returns {Promise<string[]>} Parts.
 */
async function createCsvParts(selection) {
	const { columns, rows } = getCsvTable(selection);
	const pause = getPauseHandler();
	const parts = [];
	for (const part of renderCsv(columns, rows)) {
		parts.push(part);
		await pause();
	}
	return parts;
}

/**
 * Creates the parts of the export file.
 * @param {Selection} selection - Selected purchases.
 * @param {string} format - "xlsx" or "csv".
 * @param {string[]} sheetIds - Selected sheets of an Excel file.
 * @returns {Promise<BlobPart[]>} Parts.
 */
async function createParts(selection, format, sheetIds) {
	if (format === "csv") {
		return createCsvParts(selection);
	}
	const sheets = EXPORT_SHEETS.filter(({ id }) => sheetIds.includes(id));
	return createXlsxParts(
		sheets.map(({ id, title }) => ({ name: title, getSheet: () => getSheet(id, selection) })),
		selection.filter.currency,
	);
}

/**
 * Creates the export file in memory. It uses the same selection as the dashboard.
 * @param {object[]} purchases - All purchases in chronological order.
 * @param {Filter} filter - Period and currency with at least one purchase.
 * @param {{format: string, sheetIds: string[]}} options - File format and selected sheets.
 * @returns {Promise<File>} File with a speaking name.
 */
export async function createExportFile(purchases, filter, { format, sheetIds }) {
	const parts = await createParts(getSelection(purchases, filter), format, sheetIds);
	const name = getExportFileName(purchases, filter, format);
	return new File(parts, name, { type: FILE_TYPES[format] });
}
