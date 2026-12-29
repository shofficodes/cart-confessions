import { ALL_YEARS, IMPORT_ERRORS } from "../config.js";
import { loadPurchases } from "../data/build-purchases.js";
import { getCurrencies, getYears } from "../data/calculate-spending.js";
import { getFolderFiles, loadDroppedFiles } from "../data/folder-reader.js";
import { importFiles } from "../data/import-file.js";
import { deleteSession, getSession, updateSession } from "../data/session.js";
import { isAcceptedFileName } from "../utils/file-type.js";
import { showImportError } from "./error-view.js";
import { initProcessView, showCalculation, showDrawing, updateProgress } from "./process-view.js";
import { replaceRoute, showRoute } from "./router.js";

const FILE_INPUT = document.querySelector(".js_file_input");
const FOLDER_INPUT = document.querySelector(".js_folder_input");
const DROP_ZONE = document.querySelector(".js_drop_zone");
const CANCEL = document.querySelector(".js_process_cancel");
const START_STATUS = document.querySelector(".js_start_status");
const DASHBOARD_LINK = document.querySelector(".js_dashboard_link");

const RESET = document.querySelector(".js_reset");
const RESET_TEXT = "Alle Daten wurden aus dem Arbeitsspeicher gelöscht.";

/**
 * @typedef {(signal: AbortSignal) => Promise<import("../data/folder-reader.js").ExportFile[]>}
 * FileLoader
 */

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
 * Reads the files and opens the dashboard.
 * @param {FileLoader} loadFiles - Finds the files to read.
 * @param {AbortSignal} signal - Stops the import.
 */
async function loadAnalysis(loadFiles, signal) {
	const files = await loadFiles(signal);
	const result = await importFiles(files, { signal, onProgress: updateProgress });
	showCalculation();
	saveImport(await loadPurchases(result, signal), result.skippedRows);
	showDrawing();
	replaceRoute("dashboard");
}

/**
 * Runs an import and opens an error message if it fails. Aborted imports end silently.
 * @param {string} name - Name of the file or folder.
 * @param {FileLoader} loadFiles - Finds the files to read.
 * @param {AbortSignal} signal - Stops the import.
 */
async function loadExport(name, loadFiles, signal) {
	try {
		await loadAnalysis(loadFiles, signal);
	} catch (error) {
		if (!signal.aborted) {
			deleteSession();
			showImportError(IMPORT_ERRORS[error.code] ?? IMPORT_ERRORS.unreadable, name);
		}
	}
}

/**
 * Starts a new session.
 * @param {string} name - Name of the file or folder.
 * @param {FileLoader} loadFiles - Finds the files to read.
 */
function startImport(name, loadFiles) {
	deleteImport();
	updateSession({ fileName: name });
	initProcessView(name);
	showRoute("process");
	loadExport(name, loadFiles, importController.signal);
}

/**
 * Imports a single file if its extension is accepted.
 * @param {File|undefined} file - Chosen or dropped file.
 */
function loadFile(file) {
	if (!file) {
		return;
	}
	if (!isAcceptedFileName(file.name)) {
		deleteImport();
		showImportError(IMPORT_ERRORS.wrongType, file.name);
		return;
	}
	startImport(file.name, async () => [{ path: file.name, file }]);
}

/**
 * Imports a chosen folder. An empty one contains no files and is ignored.
 * @param {File[]} files - All files of the folder.
 */
function loadFolder(files) {
	if (files.length > 0) {
		const [name] = files[0].webkitRelativePath.split("/");
		startImport(name, async () => getFolderFiles(files));
	}
}

/**
 * Reads both inputs and clears them, so the same file can be chosen again. Also called at the
 * start, because a file can be chosen while the scripts are still loading.
 */
export function handleFileChange() {
	const [file] = FILE_INPUT.files;
	const folderFiles = [...FOLDER_INPUT.files];
	FILE_INPUT.value = "";
	FOLDER_INPUT.value = "";
	loadFile(file);
	loadFolder(folderFiles);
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
 * Imports dropped files and folders. The browser only lists them during the event.
 * @param {DataTransfer} dataTransfer - Dropped content.
 */
function loadDrop({ items, files }) {
	const entries = [...items].map((item) => item.webkitGetAsEntry()).filter(Boolean);
	if (entries.length <= 1 && !entries[0]?.isDirectory) {
		loadFile(files[0]);
		return;
	}
	const name = entries.length === 1 ? entries[0].name : `${entries.length} Dateien und Ordner`;
	startImport(name, (signal) => loadDroppedFiles(entries, signal));
}

/**
 * Accepts files and folders dropped on the zone.
 * @param {DragEvent} event - Drop event anywhere on the page.
 */
function handleDrop(event) {
	event.preventDefault();
	DROP_ZONE.classList.remove("is_dragging");
	if (DROP_ZONE.contains(event.target)) {
		loadDrop(event.dataTransfer);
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
	FOLDER_INPUT.addEventListener("change", handleFileChange);
	CANCEL.addEventListener("click", deleteImport);
	RESET.addEventListener("click", handleReset);
	window.addEventListener("dragover", handleDragOver);
	window.addEventListener("drop", handleDrop);
}
