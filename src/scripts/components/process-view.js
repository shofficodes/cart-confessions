import { PROCESS_STEPS } from "../config.js";
import { renderProcessSteps } from "../templates/render-process-steps.js";

const FILE_NAME = document.querySelector(".js_process_file");
const PERCENT = document.querySelector(".js_process_percent");
const BAR = document.querySelector(".js_process_bar");
const STEPS = document.querySelector(".js_process_steps");
const NOTE = document.querySelector(".js_process_note");

const READ_STEP = 1;
const MAX_PERCENT = 100;

let activeStep = -1;

/**
 * Marks all steps before the given one as done.
 * @param {number} step - Index of the step in progress.
 */
function updateSteps(step) {
	activeStep = step;
	const getState = (index) => (index < step ? "done" : index === step ? "active" : "waiting");
	STEPS.innerHTML = renderProcessSteps(
		PROCESS_STEPS.map((label, index) => ({ label, state: getState(index) })),
	);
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
