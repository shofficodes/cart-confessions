import { IMPORT_ERRORS } from "../config.js";
import { deleteSession, updateSession } from "../data/session.js";
import { isAcceptedFileName } from "../utils/file-type.js";
import { showImportError } from "./error-view.js";
import { initProcessView } from "./process-view.js";
import { showRoute } from "./router.js";

const FILE_INPUT = document.querySelector(".js_file_input");
const DROP_ZONE = document.querySelector(".js_drop_zone");

/**
 * Starts a new session with the chosen file.
 * @param {File|undefined} file - Chosen or dropped file.
 */
function loadFile(file) {
	if (!file) {
		return;
	}
	deleteSession();
	if (!isAcceptedFileName(file.name)) {
		showImportError(IMPORT_ERRORS.wrongType, file.name);
		return;
	}
	updateSession({ fileName: file.name });
	initProcessView(file.name);
	showRoute("process");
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

/** Connects file input and drag-and-drop. */
export function initFileImport() {
	FILE_INPUT.addEventListener("change", handleFileChange);
	window.addEventListener("dragover", handleDragOver);
	window.addEventListener("drop", handleDrop);
}
