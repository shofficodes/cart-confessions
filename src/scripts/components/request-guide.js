import { DEVICES, getRequestGuide, isComputerDevice, WAYS } from "../data/request-guide.js";
import { renderChoiceButtons } from "../templates/render-choice-buttons.js";
import { renderRequestSteps } from "../templates/render-request-guide.js";
import { getDevice } from "../utils/detect-device.js";
import { initDialog } from "./dialog.js";

const DIALOG = document.querySelector(".js_request_dialog");
const [DEVICE_BUTTONS, WAY_BUTTONS, WAY_GROUP, NOTE, STEPS] = [
	...["devices", "ways", "way_group", "note", "steps"],
].map((name) => DIALOG.querySelector(`.js_request_${name}`));

const DEVICE_CLASS = "request_guide__device";
const WAY_CLASS = "segmented_control__option";

const choice = { device: getDevice(navigator), way: "browser" };

/** Shows the instructions for the current choice. */
function showGuide() {
	const { device, way } = choice;
	const { note, steps } = getRequestGuide(device, way);
	DEVICE_BUTTONS.innerHTML = renderChoiceButtons(DEVICES, device, DEVICE_CLASS);
	WAY_BUTTONS.innerHTML = renderChoiceButtons(WAYS, way, WAY_CLASS);
	WAY_GROUP.hidden = isComputerDevice(device);
	NOTE.textContent = note;
	STEPS.innerHTML = renderRequestSteps(steps);
}

/**
 * Connects a group of buttons with one part of the choice and keeps the focus.
 * @param {HTMLElement} buttons - Group of buttons.
 * @param {"device"|"way"} name - Part of the choice.
 */
function initChoice(buttons, name) {
	buttons.addEventListener("click", ({ target }) => {
		const id = target.closest("[data-choice]")?.dataset.choice;
		if (id) {
			choice[name] = id;
			showGuide();
			buttons.querySelector(`[data-choice="${id}"]`).focus();
		}
	});
}

/** Connects the help button of the first step with the instructions. */
export function initRequestGuide() {
	document.querySelector(".js_request_open").addEventListener("click", () => {
		showGuide();
		DIALOG.showModal();
	});
	initChoice(DEVICE_BUTTONS, "device");
	initChoice(WAY_BUTTONS, "way");
	initDialog(DIALOG);
}
