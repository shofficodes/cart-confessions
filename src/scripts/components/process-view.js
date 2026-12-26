import { PROCESS_STEPS } from "../config.js";
import { renderProcessSteps } from "../templates/render-process-steps.js";

const FILE_NAME = document.querySelector(".js_process_file");
const STEPS = document.querySelector(".js_process_steps");
const NOTE = document.querySelector(".js_process_note");

const PENDING_NOTE =
	"Diese Vorschau liest deine Datei noch nicht ein. Der Import folgt im nächsten Entwicklungsschritt.";

/**
 * Prepares the process view for a new file.
 * @param {string} fileName - Name of the chosen file.
 */
export function initProcessView(fileName) {
	FILE_NAME.textContent = fileName;
	STEPS.innerHTML = renderProcessSteps(PROCESS_STEPS.map((label) => ({ label, state: "waiting" })));
	NOTE.textContent = PENDING_NOTE;
}
