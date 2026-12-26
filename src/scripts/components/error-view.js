import { escapeHtml } from "../utils/escape-html.js";
import { showRoute } from "./router.js";

const TITLE = document.querySelector(".js_error_title");
const TEXT = document.querySelector(".js_error_text");
const REASONS = document.querySelector(".js_error_reasons");

/**
 * Opens the error view.
 * @param {{title: string, text: string, reasons: string[]}} error - Message from the config.
 * @param {string} fileName - Name of the rejected file.
 */
export function showImportError({ title, text, reasons }, fileName) {
	TITLE.textContent = title;
	TEXT.textContent = `„${fileName}“ ${text}`;
	REASONS.innerHTML = reasons.map((reason) => `<li>${escapeHtml(reason)}</li>`).join("");
	showRoute("error");
}

/** Removes the message, because it contains the name of the file. */
export function clearImportError() {
	[TITLE, TEXT, REASONS].forEach((element) => element.replaceChildren());
}

/**
 * Checks whether an error message is set.
 * @returns {boolean} True if the error view has content.
 */
export function hasImportError() {
	return TEXT.textContent !== "";
}
