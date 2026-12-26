import {
	ALL_YEARS,
	EXPORT_COLUMNS,
	EXPORT_FILE_PREFIX,
	EXPORT_FORMATS,
	EXPORT_SHEETS,
} from "../config.js";
import { getSession } from "../data/session.js";
import {
	renderColumnPreview,
	renderExportSummary,
	renderFormatOptions,
	renderRangeOptions,
	renderSheetOptions,
} from "../templates/render-export-options.js";

const VIEW = document.getElementById("view-export");
const FORM = VIEW.querySelector(".js_export_form");
const SHEETS = VIEW.querySelector(".js_export_sheets");
const CUSTOM_RANGE = "custom";
const RECENT_YEARS = 2;
const RANGE_SLUGS = { [ALL_YEARS]: "", [CUSTOM_RANGE]: "-zeitraum" };
const READY_NOTE = "Wird lokal erstellt · kein Upload";
const EMPTY_NOTE = "Noch keine Daten geladen. Wähle zuerst deinen Amazon-Export aus.";

/**
 * Returns the selectable ranges, the most recent years first.
 * @returns {{id: string, label: string}[]} Ranges.
 */
function getRanges() {
	const years = getSession().years.slice(0, RECENT_YEARS);
	return [
		{ id: ALL_YEARS, label: "Alle Jahre" },
		...years.map((year) => ({ id: year, label: year })),
		{ id: CUSTOM_RANGE, label: "Eigener Zeitraum" },
	];
}

/**
 * Returns the first and last year of the imported data.
 * @param {string} separator - Text between both years.
 * @returns {string} Year span or an empty string without data.
 */
function getYearSpan(separator) {
	const { years } = getSession();
	return years.length > 0 ? `${years.at(-1)}${separator}${years[0]}` : "";
}

/**
 * Builds the file name from the selection.
 * @param {string} range - Selected range id.
 * @param {string} format - File extension.
 * @returns {string} File name.
 */
function getFileName(range, format) {
	const span = getYearSpan("-");
	const allYears = span ? `-${span}` : "";
	const slug = range === ALL_YEARS ? allYears : (RANGE_SLUGS[range] ?? `-${range}`);
	return `${EXPORT_FILE_PREFIX}${slug}.${format}`;
}

/**
 * Describes the content of the export file.
 * @param {string} format - Selected format.
 * @returns {string} Short description.
 */
function getContentLabel(format) {
	if (format === "csv") {
		return "1 Datei mit allen Bestellungen";
	}
	const count = SHEETS.querySelectorAll(":checked").length;
	return count === 1 ? "1 Tabellenblatt" : `${count} Tabellenblätter`;
}

/**
 * Shows only the fields that matter for the selection.
 * @param {string} range - Selected range id.
 * @param {boolean} isCsv - True for the CSV format.
 */
function updateVisibleFields(range, isCsv) {
	VIEW.querySelector(".js_export_dates").hidden = range !== CUSTOM_RANGE;
	VIEW.querySelector(".js_export_csv_hint").hidden = !isCsv;
	SHEETS.hidden = isCsv;
}

/** Updates summary, button and visible fields after each change. */
function updateSummary() {
	const { format, range } = Object.fromEntries(new FormData(FORM));
	const { label } = getRanges().find(({ id }) => id === range);
	const span = range === ALL_YEARS ? getYearSpan(" bis ") : "";
	updateVisibleFields(range, format === "csv");
	VIEW.querySelector(".js_export_summary").innerHTML = renderExportSummary([
		{ term: "Name", value: getFileName(range, format) },
		{ term: "Zeitraum", value: span || label },
		{ term: "Inhalt", value: getContentLabel(format) },
	]);
	const { action } = EXPORT_FORMATS.find(({ id }) => id === format);
	VIEW.querySelector(".js_export_label").textContent = action;
}

/** Renders the ranges and enables the download once data is loaded. */
export function updateExportView() {
	const hasData = getSession().dashboard !== null;
	VIEW.querySelector(".js_export_ranges").innerHTML = renderRangeOptions(getRanges(), ALL_YEARS);
	VIEW.querySelector(".js_export_submit").disabled = !hasData;
	VIEW.querySelector(".js_export_note").textContent = hasData ? READY_NOTE : EMPTY_NOTE;
	updateSummary();
}

/** Renders the export options and connects the form. */
export function initExportView() {
	VIEW.querySelector(".js_export_formats").innerHTML = renderFormatOptions(
		EXPORT_FORMATS,
		EXPORT_FORMATS[0].id,
	);
	SHEETS.innerHTML = renderSheetOptions(EXPORT_SHEETS);
	VIEW.querySelector(".js_export_columns").innerHTML = renderColumnPreview(EXPORT_COLUMNS);
	FORM.addEventListener("change", updateSummary);
	FORM.addEventListener("submit", (event) => event.preventDefault());
	updateExportView();
}
