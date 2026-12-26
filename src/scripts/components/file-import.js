import { IMPORT_ERRORS } from "../config.js";
import { getPurchases } from "../data/build-purchases.js";
import { getSpendingByCurrency } from "../data/calculate-spending.js";
import { importFile } from "../data/import-file.js";
import { deleteSession, updateSession } from "../data/session.js";
import { isAcceptedFileName } from "../utils/file-type.js";
import { showImportError } from "./error-view.js";
import { initProcessView, showImportSummary, updateProgress } from "./process-view.js";
import { showRoute } from "./router.js";

const FILE_INPUT = document.querySelector(".js_file_input");
const DROP_ZONE = document.querySelector(".js_drop_zone");
const CANCEL = document.querySelector(".js_process_cancel");

let importController = new AbortController();

/** Stops a running import and drops all imported data. */
function deleteImport() {
	importController.abort();
	importController = new AbortController();
	deleteSession();
}

/**
 * Reads the file and shows the result or an error message. Aborted imports end silently.
 * @param {File} file - File with an accepted extension.
 * @param {AbortSignal} signal - Stops the import.
 */
async function loadExport(file, signal) {
	try {
		const result = await importFile(file, { signal, onProgress: updateProgress });
		const purchases = getPurchases(result);
		updateSession({ purchases });
		showImportSummary(getSpendingByCurrency(purchases), result.skippedRows);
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

/** Reads the file input and clears it, so the same file can be chosen again. */
function handleFileChange() {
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

/** Connects file input, drag-and-drop and the cancel link. */
export function initFileImport() {
	FILE_INPUT.addEventListener("change", handleFileChange);
	CANCEL.addEventListener("click", deleteImport);
	window.addEventListener("dragover", handleDragOver);
	window.addEventListener("drop", handleDrop);
}
