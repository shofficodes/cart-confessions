import { PROCESS_STEPS } from "../config.js";
import { renderProcessSteps } from "../templates/render-process-steps.js";
import { formatImportSummary } from "../utils/format-import-summary.js";

const TITLE = document.querySelector(".js_process_title");
const FILE_NAME = document.querySelector(".js_process_file");
const PERCENT = document.querySelector(".js_process_percent");
const BAR = document.querySelector(".js_process_bar");
const STEPS = document.querySelector(".js_process_steps");
const NOTE = document.querySelector(".js_process_note");
const CANCEL = document.querySelector(".js_process_cancel");

const TITLES = { active: "Deine Daten werden eingelesen", done: "Deine Daten sind eingelesen" };
const CANCEL_LABELS = { active: "Abbrechen", done: "Andere Datei wählen" };
const READ_STEP = 1;
const MAX_PERCENT = 100;

let activeStep = -1;

/**
 * Marks all steps before the given one as done.
 * @param {number} step - Index of the step in progress.
 * @param {"active"|"waiting"} [state] - State of the step itself.
 */
function updateSteps(step, state = "active") {
	activeStep = step;
	const getState = (index) => (index < step ? "done" : index === step ? state : "waiting");
	STEPS.innerHTML = renderProcessSteps(
		PROCESS_STEPS.map((label, index) => ({ label, state: getState(index) })),
	);
}

/**
 * Switches the texts between running and finished.
 * @param {"active"|"done"} state - State of the import.
 */
function updateTexts(state) {
	TITLE.textContent = TITLES[state];
	CANCEL.textContent = CANCEL_LABELS[state];
}

/**
 * Prepares the view for a new file. The progress is unknown until the first update.
 * @param {string} fileName - Name of the chosen file.
 */
export function initProcessView(fileName) {
	FILE_NAME.textContent = fileName;
	PERCENT.textContent = "";
	NOTE.textContent = "Bestellhistorie wird gesucht";
	BAR.removeAttribute("value");
	updateTexts("active");
	updateSteps(0);
}

/**
 * Shows how much of the relevant files has been read.
 * @param {number} ratio - Share from 0 to 1.
 */
export function updateProgress(ratio) {
	const percent = Math.floor(ratio * MAX_PERCENT);
	if (activeStep !== READ_STEP) {
		updateSteps(READ_STEP);
		NOTE.textContent = "Bestellungen werden gelesen";
	}
	BAR.value = percent;
	PERCENT.textContent = `${percent} %`;
}

/**
 * Shows the result of the import.
 * @param {{currency: string, totals: object}[]} spending - Totals per currency.
 * @param {number} skippedRows - Rows that could not be read.
 */
export function showImportSummary(spending, skippedRows) {
	updateTexts("done");
	updateSteps(PROCESS_STEPS.length - 1, "waiting");
	NOTE.textContent = formatImportSummary({ spending, skippedRows });
}
