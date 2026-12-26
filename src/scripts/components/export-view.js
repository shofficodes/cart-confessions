import {
	ALL_YEARS,
	CUSTOM_RANGE,
	EXPORT_FORMATS,
	EXPORT_SHEETS,
	NO_MATCH_TEXT,
	RANGE_ERROR,
} from "../config.js";
import { CSV_COLUMNS, ORDER_COLUMNS } from "../data/build-order-sheets.js";
import { createExportFile, getExportFileName } from "../data/create-export.js";
import { getDateFields, getRangeName, getSelection } from "../data/select-purchases.js";
import { getSession } from "../data/session.js";
import {
	renderColumnPreview,
	renderExportSummary,
	renderFormatOptions,
	renderRadioPills,
	renderSheetOptions,
} from "../templates/render-export-options.js";
import { downloadFile } from "./download.js";

const VIEW = document.getElementById("view-export");
const FORM = VIEW.querySelector(".js_export_form");
const SHEETS = VIEW.querySelector(".js_export_sheets");
const NOTE = VIEW.querySelector(".js_export_note");
const RECENT_YEARS = 2;

const NOTES = {
	ready: "Wird lokal erstellt · kein Upload",
	noData: "Noch keine Daten geladen. Wähle zuerst deinen Amazon-Export aus.",
	invalidRange: "Bitte prüfe den Zeitraum.",
	noMatch: NO_MATCH_TEXT,
	creating: "Datei wird erstellt …",
	failed: "Die Datei konnte nicht erstellt werden. Versuche einen kürzeren Zeitraum.",
};

const PREVIEWS = {
	xlsx: { title: "Spalten im Blatt „Bestellungen“", columns: ORDER_COLUMNS },
	csv: { title: "Spalten der CSV-Datei", columns: CSV_COLUMNS },
};

let shownFilter;
let shownFormat = "";
let isCreating = false;

/**
 * Returns the selectable ranges, the most recent years first. A year that is selected in the
 * dashboard is always part of the list.
 * @param {string} period - Period of the dashboard.
 * @returns {{id: string, label: string}[]} Ranges.
 */
function getRanges(period) {
	const years = getSession().years.filter((year, index) => index < RECENT_YEARS || year === period);
	return [
		{ id: ALL_YEARS, label: "Alle Jahre" },
		...years.map((year) => ({ id: year, label: year })),
		{ id: CUSTOM_RANGE, label: "Eigener Zeitraum" },
	];
}

/**
 * Reads the selection of the form.
 * @returns {{format: string, sheetIds: string[], filter: object}} Format, sheets and filter.
 */
function getChoices() {
	const { format, period, currency = "" } = Object.fromEntries(new FormData(FORM));
	const [from, to] = [FORM.elements.from.value, FORM.elements.to.value];
	const sheetIds = [...SHEETS.querySelectorAll(":checked")].map(({ value }) => value);
	return { format, sheetIds, filter: { period, from, to, currency } };
}

/**
 * Checks whether the selection can be exported.
 * @param {import("../data/select-purchases.js").Filter} filter - Selected period and currency.
 * @returns {string} Key of NOTES, "ready" if a file can be created.
 */
function getState(filter) {
	const { purchases } = getSession();
	const { period, from, to } = filter;
	if (purchases.length === 0) {
		return "noData";
	}
	if (period === CUSTOM_RANGE && from && to && from > to) {
		return "invalidRange";
	}
	return getSelection(purchases, filter).items.length > 0 ? "ready" : "noMatch";
}

/**
 * Names the selected period.
 * @param {import("../data/select-purchases.js").Filter} filter - Selected period and currency.
 * @returns {string} Text such as "2019 bis 2026".
 */
function getPeriodLabel(filter) {
	const { purchases, currencies } = getSession();
	const { covered, ...selection } = getSelection(purchases, filter);
	const hasAll = filter.period === ALL_YEARS;
	const years = [covered.from, covered.to].map((time) => new Date(time).getFullYear());
	const span = purchases.length > 0 ? [...new Set(years)].join(" bis ") : "Alle Jahre";
	const name = hasAll ? span : getRangeName(selection) || "Alle Jahre";
	return currencies.length > 1 ? `${name}, nur ${filter.currency}` : name;
}

/**
 * Describes the content of the export file.
 * @param {string} format - Selected format.
 * @param {number} sheetCount - Number of selected sheets.
 * @returns {string} Short description.
 */
function getContentLabel(format, sheetCount) {
	return format === "csv" ? "1 Datei mit allen Bestellungen" : `${sheetCount} Tabellenblätter`;
}

/**
 * Shows what depends on the format.
 * @param {string} format - Selected format.
 */
function updateFormat(format) {
	if (format === shownFormat) {
		return;
	}
	shownFormat = format;
	const { title, columns } = PREVIEWS[format];
	const { action } = EXPORT_FORMATS.find(({ id }) => id === format);
	SHEETS.hidden = format === "csv";
	VIEW.querySelector(".js_export_csv_hint").hidden = format !== "csv";
	VIEW.querySelector(".js_export_label").textContent = action;
	VIEW.querySelector(".js_export_preview_title").textContent = title;
	VIEW.querySelector(".js_export_columns").innerHTML = renderColumnPreview(columns);
}

/**
 * Shows the date fields and their error message.
 * @param {string} period - Selected period.
 * @param {string} state - Key of NOTES.
 */
function updateRangeFields(period, state) {
	const error = state === "invalidRange" ? RANGE_ERROR : "";
	VIEW.querySelector(".js_export_dates").hidden = period !== CUSTOM_RANGE;
	VIEW.querySelector(".js_export_range_error").textContent = error;
}

/** Updates summary, button and visible fields. */
function updateSummary() {
	const { format, sheetIds, filter } = getChoices();
	const state = getState(filter);
	updateFormat(format);
	updateRangeFields(filter.period, state);
	VIEW.querySelector(".js_export_summary").innerHTML = renderExportSummary([
		{ term: "Name", value: getExportFileName(getSession().purchases, filter, format) },
		{ term: "Zeitraum", value: getPeriodLabel(filter) },
		{ term: "Inhalt", value: getContentLabel(format, sheetIds.length) },
	]);
	VIEW.querySelector(".js_export_submit").disabled = state !== "ready";
	NOTE.textContent = isCreating ? NOTES.creating : NOTES[state];
}

/**
 * Applies the period and currency of the dashboard to the form.
 * @param {import("../data/select-purchases.js").Filter|null} filter - Filter, null without data.
 */
function showFilter(filter) {
	const { period = ALL_YEARS, from = "", to = "", currency } = filter ?? {};
	const currencies = getSession().currencies.map((code) => ({ id: code, label: code }));
	const slot = VIEW.querySelector(".js_export_currencies");
	VIEW.querySelector(".js_export_ranges").innerHTML = renderRadioPills(
		...["period", getRanges(period), period],
	);
	slot.innerHTML = renderRadioPills("currency", currencies, currency);
	slot.hidden = currencies.length < 2;
	FORM.elements.from.value = from;
	FORM.elements.to.value = to;
}

/** Updates the form. The choices stay until the filter of the dashboard changes. */
export function updateExportView() {
	const { filter } = getSession();
	if (filter !== shownFilter) {
		shownFilter = filter;
		showFilter(filter);
	}
	updateSummary();
}

/**
 * Updates the summary. A new custom range starts with the complete order history.
 * @param {Event} event - Change event of the form.
 */
function handleChange({ target }) {
	const { purchases } = getSession();
	const { from, to } = FORM.elements;
	const isNewRange = target.value === CUSTOM_RANGE && !from.value && !to.value;
	if (isNewRange && purchases.length > 0) {
		const fields = getDateFields(purchases, { period: ALL_YEARS });
		from.value = fields.from;
		to.value = fields.to;
	}
	updateSummary();
}

/**
 * Creates the file and starts the download. The file is dropped if its data was removed meanwhile.
 * @returns {Promise<string>} Message for the user, empty without a download.
 */
async function saveExport() {
	const { filter, ...options } = getChoices();
	const { purchases } = getSession();
	try {
		const file = await createExportFile(purchases, filter, options);
		if (getSession().purchases !== purchases) {
			return "";
		}
		downloadFile(file);
		return `Fertig: ${file.name}`;
	} catch {
		return NOTES.failed;
	}
}

/**
 * Handles the download button. Further clicks are ignored while a file is being created.
 * @param {SubmitEvent} event - Submit event of the form.
 */
async function handleSubmit(event) {
	event.preventDefault();
	if (isCreating || getState(getChoices().filter) !== "ready") {
		return;
	}
	isCreating = true;
	NOTE.textContent = NOTES.creating;
	const message = await saveExport();
	isCreating = false;
	updateSummary();
	NOTE.textContent = message || NOTE.textContent;
}

/** Renders the export options and connects the form. */
export function initExportView() {
	VIEW.querySelector(".js_export_formats").innerHTML = renderFormatOptions(
		EXPORT_FORMATS,
		EXPORT_FORMATS[0].id,
	);
	SHEETS.innerHTML = renderSheetOptions(EXPORT_SHEETS);
	FORM.addEventListener("change", handleChange);
	FORM.addEventListener("submit", handleSubmit);
	updateExportView();
}
