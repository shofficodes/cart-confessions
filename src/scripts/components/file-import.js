import { ALL_YEARS, IMPORT_ERRORS } from "../config.js";
import { loadPurchases } from "../data/build-purchases.js";
import { getCurrencies, getYears } from "../data/calculate-spending.js";
import { importFile } from "../data/import-file.js";
import { deleteSession, getSession, updateSession } from "../data/session.js";
import { isAcceptedFileName } from "../utils/file-type.js";
import { showImportError } from "./error-view.js";
import { initProcessView, showCalculation, showDrawing, updateProgress } from "./process-view.js";
import { replaceRoute, showRoute } from "./router.js";

const FILE_INPUT = document.querySelector(".js_file_input");
const DROP_ZONE = document.querySelector(".js_drop_zone");
const CANCEL = document.querySelector(".js_process_cancel");
const START_STATUS = document.querySelector(".js_start_status");
const DASHBOARD_LINK = document.querySelector(".js_dashboard_link");

const RESET = document.querySelector(".js_reset");
const RESET_TEXT = "Alle Daten wurden aus dem Arbeitsspeicher gelöscht.";

let startMessage = "";
let importController = new AbortController();

/** Stops a running import and drops all imported data. */
function deleteImport() {
	importController.abort();
	importController = new AbortController();
	deleteSession();
}

/**
 * Stores the result of an import. The first view shows all years in the main currency.
 * @param {object[]} purchases - All purchases.
 * @param {number} skippedRows - Rows that could not be read.
 */
function saveImport(purchases, skippedRows) {
	const currencies = getCurrencies(purchases);
	updateSession({
		...{ purchases, skippedRows, currencies },
		years: getYears(purchases).map(String),
		filter: { period: ALL_YEARS, from: "", to: "", currency: currencies[0] },
	});
}

/**
 * Reads the file and opens the dashboard or an error message. Aborted imports end silently.
 * @param {File} file - File with an accepted extension.
 * @param {AbortSignal} signal - Stops the import.
 */
async function loadExport(file, signal) {
	try {
		const result = await importFile(file, { signal, onProgress: updateProgress });
		showCalculation();
		saveImport(await loadPurchases(result, signal), result.skippedRows);
		showDrawing();
		replaceRoute("dashboard");
	} catch (error) {
		if (!signal.aborted) {
			deleteSession();
			showImportError(IMPORT_ERRORS[error.code] ?? IMPORT_ERRORS.unreadable, file.name);
		}
	}
}

/**
 * Starts a new session with the chosen file.
 * @param {File|undefined} file - Chosen or dropped file.
 */
function loadFile(file) {
	if (!file) {
		return;
	}
	deleteImport();
	if (!isAcceptedFileName(file.name)) {
		showImportError(IMPORT_ERRORS.wrongType, file.name);
		return;
	}
	updateSession({ fileName: file.name });
	initProcessView(file.name);
	showRoute("process");
	loadExport(file, importController.signal);
}

/**
 * Reads the file input and clears it, so the same file can be chosen again. Also called at the
 * start, because a file can be chosen while the scripts are still loading.
 */
export function handleFileChange() {
	const [file] = FILE_INPUT.files;
	FILE_INPUT.value = "";
	loadFile(file);
}

/**
 * Highlights the drop zone and stops the browser from opening dragged files.
 * @param {DragEvent} event - Drag event anywhere on the page.
 */
function handleDragOver(event) {
	event.preventDefault();
	DROP_ZONE.classList.toggle("is_dragging", DROP_ZONE.contains(event.target));
}

/**
 * Accepts files dropped on the zone.
 * @param {DragEvent} event - Drop event anywhere on the page.
 */
function handleDrop(event) {
	event.preventDefault();
	DROP_ZONE.classList.remove("is_dragging");
	if (DROP_ZONE.contains(event.target)) {
		loadFile(event.dataTransfer.files[0]);
	}
}

/**
 * Checks whether a file is being read.
 * @returns {boolean} True between the choice of a file and its result.
 */
export function isImporting() {
	const { fileName, purchases } = getSession();
	return fileName !== "" && purchases.length === 0;
}

/**
 * Checks whether imported data is loaded. It is gone after a reload.
 * @returns {boolean} True with at least one purchase.
 */
export function hasPurchases() {
	return getSession().purchases.length > 0;
}

/** Offers the way back to the dashboard while data is loaded. */
export function updateStartView() {
	START_STATUS.textContent = startMessage;
	startMessage = "";
	DASHBOARD_LINK.hidden = !hasPurchases();
}

/** Removes all imported data from memory and page and returns to the start view. */
function handleReset() {
	deleteImport();
	startMessage = RESET_TEXT;
	showRoute("start");
}

/** Connects file input, drag-and-drop and the buttons that cancel or delete an import. */
export function initFileImport() {
	FILE_INPUT.addEventListener("change", handleFileChange);
	CANCEL.addEventListener("click", deleteImport);
	RESET.addEventListener("click", handleReset);
	window.addEventListener("dragover", handleDragOver);
	window.addEventListener("drop", handleDrop);
}
